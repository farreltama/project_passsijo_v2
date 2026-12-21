import { create } from 'zustand';
import * as meService from '../services/meService';
import { useAuthStore } from './useAuthStore';

/**
 * Preferensi tampilan dari server (GET/PUT /me/preferences). Untuk MVP hanya `hideBalances`:
 * "Sembunyikan saldo di Beranda" (frame A9). Disimpan di akun, jadi ikut ke perangkat lain.
 * Bila gagal dimuat, saldo tetap tampil (nilai bawaan server false) dan Pengaturan menampilkan error.
 *
 * status: 'idle' | 'loading' | 'ready' | 'error'
 */
const initial = { status: 'idle', hideBalances: false, error: null };

let controller = null;

export const usePreferencesStore = create((set) => ({
  ...initial,

  load: async () => {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    set({ status: 'loading', error: null });
    try {
      const preferences = await meService.getPreferences(current.signal);
      if (current !== controller) return;
      set({ status: 'ready', hideBalances: Boolean(preferences.hideBalances), error: null });
    } catch (failure) {
      if (failure.name === 'AbortError' || current !== controller) return;
      set({ status: 'error', error: failure });
    }
  },

  /**
   * Simpan ke server lalu pakai nilai dari jawaban server (bukan optimistic).
   * @param {boolean} hideBalances
   * @throws {import('../services/apiClient').ApiError}
   */
  saveHideBalances: async (hideBalances) => {
    const saved = await meService.updatePreferences({ hideBalances });
    set({ status: 'ready', hideBalances: Boolean(saved.hideBalances), error: null });
  },

  reset: () => {
    controller?.abort();
    controller = null;
    set(initial);
  },
}));

useAuthStore.subscribe((state, previous) => {
  if (previous.status === 'signedIn' && state.status !== 'signedIn') usePreferencesStore.getState().reset();
});
