/**
 * Pengaturan, perangkat, dan persetujuan milik pengguna (Tahap 19–20) sesuai backend/docs/openapi.yaml (0.12.0).
 */
import { request } from './apiClient';

/**
 * @typedef {{ languageCode: string, hideBalances: boolean, textScale: number, theme: string }} Preferences
 * @typedef {{ category: string, channel: 'IN_APP'|'PUSH'|'EMAIL', enabled: boolean, locked: boolean,
 *   requiresConsent: string|null, consentGiven: boolean|null, deliveryAvailable: boolean }} NotificationPreference
 * @typedef {{ deviceId: number, label: string|null, clientType: string|null, status: 'PENDING'|'TRUSTED',
 *   current: boolean, createdAt: string, lastSeenAt: string|null, trustedAt: string|null }} Device
 * @typedef {{ purposeCode: string, policyKind: 'CONSENT'|'TERMS'|'NOTICE', version: number, publishedAt: string,
 *   allowedActions: string[], status: string, permitted: boolean,
 *   lastDecision: { action: string, version: number, decidedAt: string } | null }} Consent
 */

/** @returns {Promise<Preferences>} Nilai bawaan bila belum pernah disimpan. */
export function getPreferences(signal) {
  return request('/me/preferences', { signal });
}

/** @param {Partial<Preferences>} changes @returns {Promise<Preferences>} PUT: aman diulang. */
export function updatePreferences(changes, signal) {
  return request('/me/preferences', { method: 'PUT', body: changes, signal });
}

/** @returns {Promise<NotificationPreference[]>} */
export async function getNotificationPreferences(signal) {
  return (await request('/me/notification-preferences', { signal }))?.data ?? [];
}

/**
 * Simpan beberapa saklar sekaligus (semua atau tidak sama sekali).
 * @param {Array<{ category: string, channel: string, enabled: boolean }>} preferences
 * @returns {Promise<NotificationPreference[]>} Daftar lengkap setelah disimpan.
 */
export async function updateNotificationPreferences(preferences, signal) {
  return (await request('/me/notification-preferences', { method: 'PUT', body: { preferences }, signal }))?.data ?? [];
}

/** @returns {Promise<Device[]>} Yang terakhir dipakai dulu. */
export async function getDevices(signal) {
  return (await request('/me/devices', { signal }))?.data ?? [];
}

/**
 * Hapus perangkat ("bukan perangkat saya"). Sesi perangkat itu berakhir; bila perangkat ini, sesi ini juga.
 * @returns {Promise<{ deviceId: number, status: 'REVOKED', sessionsEnded: number, currentSessionEnded: boolean }>}
 */
export function revokeDevice(deviceId, signal) {
  return request(`/me/devices/${deviceId}/revoke`, { method: 'POST', body: {}, signal });
}

/** @returns {Promise<Consent[]>} */
export async function getConsents(signal) {
  return (await request('/me/consents', { signal }))?.data ?? [];
}

/**
 * Catat keputusan atas versi kebijakan yang ditampilkan. Mengirim keputusan yang sama lagi tidak menambah apa pun.
 * @param {{ purposeCode: string, version: number, action: 'GRANT'|'REVOKE'|'ACCEPT'|'DECLINE' }} decision
 * @returns {Promise<Consent>}
 */
export function decideConsent(decision, signal) {
  return request('/me/consents', { method: 'POST', body: decision, signal });
}
