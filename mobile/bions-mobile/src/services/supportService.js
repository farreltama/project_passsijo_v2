/**
 * Bantuan (Tahap 19, frame A8) sesuai backend/docs/openapi.yaml (0.12.0, tag Support).
 * POST kasus dan pesan tidak memakai Idempotency-Key: tidak pernah dikirim ulang otomatis.
 */
import { request } from './apiClient';

/**
 * @typedef {{ messageId: number, authorType: 'CUSTOMER'|'STAFF', body: string, createdAt: string }} SupportMessage
 * @typedef {{ caseId: number, caseNumber: string, subject: string, category: string,
 *   status: 'OPEN'|'ASSIGNED'|'RESOLVED'|'CLOSED', openedAt: string, firstRespondedAt: string|null,
 *   resolvedAt: string|null, orderId: number|null, messages?: SupportMessage[] }} SupportCase
 */

/** @returns {Promise<{ data: SupportCase[], page: number, pageSize: number, total: number }>} Tanpa pesan. */
export function listCases({ page = 1, pageSize = 20 }, signal) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  return request(`/support/cases?${params}`, { signal });
}

/** @returns {Promise<SupportCase>} Dengan pesan, terlama dulu. */
export function getCase(caseId, signal) {
  return request(`/support/cases/${caseId}`, { signal });
}

/**
 * @param {{ subject: string, category: string, message: string, orderId?: number }} input
 * @returns {Promise<SupportCase>}
 */
export function createCase(input, signal) {
  return request('/support/cases', { method: 'POST', body: input, signal });
}

/** @returns {Promise<SupportCase>} Kasus dengan semua pesannya. 409 CASE_CLOSED bila sudah ditutup. */
export function addMessage(caseId, body, signal) {
  return request(`/support/cases/${caseId}/messages`, { method: 'POST', body: { body }, signal });
}
