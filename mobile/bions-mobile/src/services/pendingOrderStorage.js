/**
 * Niat order yang sedang dikirim, disimpan SEBELUM request dikirim (guide §12.1), supaya key yang sama
 * dipakai lagi setelah timeout, aplikasi ditutup, atau HP mati. Satu niat terbuka per pengguna.
 */
import { createPendingStorage } from './pendingIntentStorage';

/**
 * @typedef {{ idempotencyKey: string, userId: number, order: import('./orderService').PlaceOrderRequest,
 *   symbol: string, name: string|null, lotSize: number, savedAt: string, sentAt: string|null }} PendingOrder
 */

const storage = createPendingStorage({
  prefix: 'bions.pendingOrder.v2',
  legacyKey: 'bions.pendingOrder.v1',
  isValid: (value) => Boolean(value.order),
});

/** @type {(userId: number|null|undefined) => Promise<PendingOrder|null>} */
export const loadPendingOrder = storage.load;
/** @type {(pending: PendingOrder) => Promise<void>} */
export const savePendingOrder = storage.save;
/** @type {(pending: PendingOrder) => Promise<void>} */
export const clearPendingOrder = storage.clear;
