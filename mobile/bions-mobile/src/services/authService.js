/** Endpoint auth sesuai backend/docs/openapi.yaml (0.11.0). */
import { request } from './apiClient';

/**
 * @typedef {{ userId: number, username: string, role: string, status: string, email: string|null }} User
 * @typedef {{ accessToken: string, refreshToken: string, accessTokenExpiresAt: string, user: User }} Tokens
 * @typedef {{ status: 'CODE_REQUIRED', challengeId: string, sentTo: string, expiresAt: string, attemptsLeft: number }} CodeRequired
 */

/** @returns {Promise<Tokens | CodeRequired>} */
export function login({ username, password, deviceKey, deviceLabel }, signal) {
  return request('/auth/login', {
    method: 'POST',
    auth: false,
    signal,
    body: { username, password, clientType: 'MOBILE', deviceKey, deviceLabel },
  });
}

/** @returns {Promise<Tokens>} */
export function verifyCode({ challengeId, code, deviceKey }, signal) {
  return request('/auth/login/verify', {
    method: 'POST',
    auth: false,
    signal,
    body: { challengeId, code, deviceKey },
  });
}

/** Refresh token sekali pakai: jangan dipanggil paralel. @returns {Promise<Tokens>} */
export function refresh(refreshToken) {
  return request('/auth/refresh', { method: 'POST', auth: false, body: { refreshToken } });
}

/** Batas tunggu saat mengakhiri sesi lama di server. HP sudah keluar lebih dulu, jadi tidak perlu lama. */
const REVOKE_TIMEOUT_MS = 8000;

/**
 * Akhiri satu sesi di server (204). Perangkat tetap tepercaya. Memakai token yang diberikan, bukan token di
 * store: saat ini dipanggil, HP sudah keluar dan mungkin sudah dipakai orang lain.
 *
 * @param {string} accessToken Token milik sesi yang diakhiri.
 */
export function logout(accessToken) {
  return request('/auth/logout', {
    method: 'POST',
    auth: false,
    token: accessToken,
    timeoutMs: REVOKE_TIMEOUT_MS,
  });
}

/**
 * @param {string} [token] Bila diisi, dipakai langsung tanpa memicu refresh.
 * @returns {Promise<User>}
 */
export function getMe(token) {
  return request('/me', token ? { auth: false, token } : undefined);
}
