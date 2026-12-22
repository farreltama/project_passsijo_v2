/** Identitas sesi (guide §7.2). Access token hanya di memori, tanpa persist. */
import { create } from 'zustand';
import { ApiError, configureSession } from '../services/apiClient';
import * as authService from '../services/authService';
import {
  deleteRefreshToken,
  getOrCreateDeviceKey,
  getRefreshToken,
  saveRefreshToken,
} from '../services/secureStorage';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/** Refresh yang sedang berjalan: hanya boleh satu. */
let refreshInFlight = null;
/** Naik tiap sesi mulai atau berakhir, supaya jawaban lama tidak menghidupkan sesi lagi. */
let generation = 0;

const signedOut = { status: 'signedOut', user: null, accessToken: null, restoreError: null };

export const useAuthStore = create((set, get) => {
  async function endSession(notice = texts.sessionExpired) {
    generation += 1;
    set({ ...signedOut, notice });
    await deleteRefreshToken();
  }

  async function startSession(tokens) {
    generation += 1;
    await saveRefreshToken(tokens.refreshToken);
    set({ status: 'signedIn', user: tokens.user, accessToken: tokens.accessToken, notice: null, restoreError: null });
  }

  async function runRefresh() {
    const startedAt = generation;
    const refreshToken = await getRefreshToken();
    if (!refreshToken) {
      await endSession();
      throw new ApiError({ status: 401, code: 'SESSION_EXPIRED' });
    }

    let tokens;
    try {
      tokens = await authService.refresh(refreshToken);
    } catch (error) {
      // Ditolak server: sesi selesai. Jaringan/503: token disimpan untuk dicoba lagi.
      if ([400, 401, 403].includes(error.status) && startedAt === generation) await endSession();
      throw error;
    }
    if (startedAt !== generation) throw new ApiError({ status: 401, code: 'SESSION_EXPIRED' });

    // Token baru disimpan dulu: yang lama sudah tidak boleh dipakai.
    await saveRefreshToken(tokens.refreshToken);
    set({ accessToken: tokens.accessToken });

    try {
      const user = await authService.getMe(tokens.accessToken);
      if (startedAt === generation) set({ user });
    } catch {
      // Profil lama tetap dipakai; restore() akan mencoba lagi bila masih kosong.
    }
    return tokens.accessToken;
  }

  function refreshOnce() {
    refreshInFlight ??= runRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  configureSession({
    getAccessToken: () => get().accessToken,
    getEpoch: () => generation,
    // Bila request lain sudah mendapat token baru, pakai itu tanpa refresh lagi.
    refreshAccessToken: async (usedToken) => {
      const current = get().accessToken;
      return current && current !== usedToken ? current : refreshOnce();
    },
    endSession: () => endSession(),
  });

  return {
    /** @type {'checking'|'signedIn'|'signedOut'|'restoreFailed'} */
    status: 'checking',
    user: null,
    accessToken: null,
    notice: null,
    restoreError: null,

    /** Saat app dibuka (guide §9.1): refresh token → refresh → GET /me. */
    async restore() {
      set({ status: 'checking', restoreError: null });
      try {
        if (!(await getRefreshToken())) {
          set(signedOut);
          return;
        }
        await refreshOnce();
        const user = get().user ?? (await authService.getMe());
        set({ status: 'signedIn', user });
      } catch (error) {
        if (get().status === 'signedOut') return;
        set({ status: 'restoreFailed', restoreError: errorMessage(error) });
      }
    },

    /**
     * @returns {Promise<import('../services/authService').CodeRequired | null>}
     * Objek challenge bila perlu kode; null bila sudah masuk.
     */
    async login({ username, password, deviceLabel }, signal) {
      set({ notice: null });
      const deviceKey = await getOrCreateDeviceKey();
      const result = await authService.login({ username, password, deviceKey, deviceLabel }, signal);
      if (result.status === 'CODE_REQUIRED') return result;
      await startSession(result);
      return null;
    },

    async verifyCode({ challengeId, code }, signal) {
      const deviceKey = await getOrCreateDeviceKey();
      await startSession(await authService.verifyCode({ challengeId, code, deviceKey }, signal));
    },

    async logout() {
      await refreshInFlight?.catch(() => {});
      let notice = null;
      try {
        if (get().accessToken) await authService.logout();
      } catch (error) {
        if (error.status !== 401) notice = texts.logoutUnconfirmed;
      }
      await endSession(notice);
    },
  };
});
