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

/** 204. Perangkat tetap tepercaya. */
export function logout() {
  return request('/auth/logout', { method: 'POST' });
}

/**
 * @param {string} [token] Bila diisi, dipakai langsung tanpa memicu refresh.
 * @returns {Promise<User>}
 */
export function getMe(token) {
  return request('/me', token ? { auth: false, token } : undefined);
}
