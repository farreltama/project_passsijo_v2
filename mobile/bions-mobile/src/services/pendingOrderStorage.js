/**
 * Niat order yang sedang dikirim, disimpan SEBELUM request dikirim (guide §12.1), supaya key yang sama
 * dipakai lagi setelah timeout, aplikasi ditutup, atau HP mati. Satu niat terbuka sekaligus.
 * Disimpan di SecureStore (bukan AsyncStorage: tidak ada dependensi baru). Isinya bukan rahasia.
 */
import * as SecureStore from 'expo-secure-store';

const PENDING_ORDER = 'bions.pendingOrder.v1';

/**
 * @typedef {{ idempotencyKey: string, userId: number, order: import('./orderService').PlaceOrderRequest,
 *   symbol: string, name: string|null, lotSize: number, savedAt: string, sentAt: string|null }} PendingOrder
 */

/** @returns {Promise<PendingOrder|null>} */
export async function loadPendingOrder() {
  const text = await SecureStore.getItemAsync(PENDING_ORDER);
  if (!text) return null;
  try {
    const value = JSON.parse(text);
    return value?.idempotencyKey && value?.order ? value : null;
  } catch {
    return null;
  }
}

/** @param {PendingOrder} pending */
export function savePendingOrder(pending) {
  return SecureStore.setItemAsync(PENDING_ORDER, JSON.stringify(pending));
}

export function clearPendingOrder() {
  return SecureStore.deleteItemAsync(PENDING_ORDER);
}
