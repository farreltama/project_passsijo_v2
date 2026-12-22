/** Endpoint notifikasi sesuai backend/docs/openapi.yaml (0.12.0). */
import { request } from './apiClient';

/**
 * @typedef {object} AppNotification
 * @property {number} notificationId
 * @property {string} type Mis. ORDER_FILLED, ORDER_EXPIRED, SETTLEMENT_COMPLETED.
 * @property {'ACCOUNT'|'ORDER'|'CASH'|'COMMUNITY'|'RESEARCH'|'SECURITY'|'SUPPORT'|'MARKETING'} category
 * @property {string} title Dalam bahasa pengguna saat notifikasi dibuat.
 * @property {string} body
 * @property {string|null} deepLink Mis. "/orders/1234". Dibuka hanya bila ada di daftar rute app.
 * @property {string|null} readAt
 * @property {string} createdAt
 */

/** @returns {Promise<number>} Jumlah semua notifikasi belum dibaca. */
export async function getUnreadCount(signal) {
  const body = await request('/notifications?unreadOnly=true&pageSize=1', { signal });
  return body?.unreadCount ?? 0;
}

/**
 * GET /notifications: terbaru dulu, berpaginasi.
 * @param {{ page?: number, pageSize?: number }} params
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ data: AppNotification[], page: number, pageSize: number, total: number, unreadCount: number }>}
 */
export async function listNotifications({ page = 1, pageSize = 20 } = {}, signal) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  const body = await request(`/notifications?${query.toString()}`, { signal });
  return {
    data: body?.data ?? [],
    page: body?.page ?? page,
    pageSize: body?.pageSize ?? pageSize,
    total: body?.total ?? 0,
    unreadCount: body?.unreadCount ?? 0,
  };
}

/**
 * POST /notifications/{id}/read. Aman diulang di server (waktu baca pertama dipertahankan),
 * tetapi app tetap tidak mengulang otomatis.
 * @param {number} notificationId
 * @returns {Promise<AppNotification>}
 */
export function markNotificationRead(notificationId) {
  return request(`/notifications/${notificationId}/read`, { method: 'POST' });
}

/**
 * POST /notifications/read-all.
 * @returns {Promise<{ updated: number }>}
 */
export function markAllNotificationsRead() {
  return request('/notifications/read-all', { method: 'POST' });
}
