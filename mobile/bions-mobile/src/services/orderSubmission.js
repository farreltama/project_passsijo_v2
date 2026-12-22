/**
 * Prosedur kirim order (guide §12.1, §12.3). Mutasi ini fungsi biasa, bukan hook baca;
 * layar memanggilnya dari handler dan mengatur `isSubmitting` sendiri.
 *
 * Aturan key:
 * - Satu key per niat. Key disimpan sebelum request dikirim.
 * - Hasil belum pasti (timeout, jaringan putus, 5xx selain 503, 503 OUTCOME_UNCONFIRMED, atau jawaban sukses
 *   yang isinya tidak lengkap): key dan niat dipertahankan, lalu hasilnya dicek lewat GET /requests/{key}.
 *   Kirim ulang niat yang sama memakai key yang sama.
 * - Server sudah menjawab pasti (diterima dengan data order, atau ditolak 4xx): key dilepas. Percobaan
 *   berikutnya niat baru.
 * - 503 lain, 429, 403, dan SESSION_REFRESHED tidak diproses server: key dipertahankan, pengguna boleh
 *   menekan lagi.
 */
import * as Crypto from 'expo-crypto';
import { ApiError } from './apiClient';
import { getRequestOutcome, placeOrder } from './orderService';
import { clearPendingOrder, loadPendingOrder, savePendingOrder } from './pendingOrderStorage';

const ORDER_FIELDS = ['accountId', 'paperRunId', 'instrumentId', 'side', 'orderType', 'quantity', 'limitPrice', 'timeInForce'];
const UNCERTAIN_CODES = [
  'TIMEOUT',
  'NETWORK_ERROR',
  'INVALID_RESPONSE',
  'REQUEST_IN_PROGRESS',
  'OUTCOME_UNCONFIRMED',
];
const RETRYABLE_STATUSES = [403, 429, 503];

/** Dua body order sama persis (niat yang sama). */
export function sameIntent(a, b) {
  return Boolean(a && b) && ORDER_FIELDS.every((field) => a[field] === b[field]);
}

/**
 * Golongkan error dari POST /orders.
 * @param {any} error
 * @returns {'uncertain'|'retryable'|'rejected'}
 */
export function classifySendError(error) {
  if (!(error instanceof ApiError)) return 'uncertain'; // mis. abort: request mungkin sudah sampai server
  if (UNCERTAIN_CODES.includes(error.code)) return 'uncertain';
  if (error.code === 'SESSION_REFRESHED' || RETRYABLE_STATUSES.includes(error.status)) return 'retryable';
  if (error.status >= 500 || error.status === 0) return 'uncertain';
  return 'rejected';
}

/** Jawaban sukses yang benar-benar berisi order (bukan body kosong atau terpotong). */
export function isOrderReply(value) {
  return Number.isInteger(value?.orderId) && typeof value.status === 'string';
}

/**
 * Pastikan jawaban sukses berisi data yang diharapkan. Bila tidak, hasilnya belum pasti: server mungkin
 * sudah memprosesnya, jadi key tidak boleh dilepas.
 *
 * @template T
 * @param {T} value
 * @param {(value: any) => boolean} isExpected
 * @returns {T}
 */
export function requireReply(value, isExpected) {
  if (!isExpected(value)) throw new ApiError({ code: 'INVALID_RESPONSE' });
  return value;
}

/**
 * Baca jawaban tersimpan GET /requests/{key}. Hanya COMPLETED dengan data lengkap dan REJECTED dengan kode
 * error yang dianggap pasti; selain itu null (belum pasti), bukan dianggap ditolak.
 *
 * @param {any} outcome
 * @param {(value: any) => boolean} isExpected Pemeriksaan isi untuk COMPLETED.
 * @returns {{ kind: 'accepted', response: any } | { kind: 'rejected', error: ApiError } | null}
 */
export function readStoredOutcome(outcome, isExpected) {
  if (outcome?.outcome === 'COMPLETED' && isExpected(outcome.response)) {
    return { kind: 'accepted', response: outcome.response };
  }
  const refusal = outcome?.response?.error;
  if (outcome?.outcome === 'REJECTED' && refusal?.code) {
    const { code, message, details } = refusal;
    return { kind: 'rejected', error: new ApiError({ status: outcome.httpStatus, code, message, details }) };
  }
  return null;
}

/**
 * Pastikan hasil niat yang tersimpan (GET /requests/{key}?operation=PLACE_ORDER).
 *
 * @param {import('./pendingOrderStorage').PendingOrder} pending
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ kind: 'accepted', order: any } | { kind: 'rejected', error: ApiError } | { kind: 'pending', error?: any }>}
 */
export async function confirmOutcome(pending, signal) {
  try {
    const outcome = await getRequestOutcome(pending.idempotencyKey, 'PLACE_ORDER', signal);
    const stored = readStoredOutcome(outcome, isOrderReply);
    if (!stored) return { kind: 'pending', error: new ApiError({ code: 'INVALID_RESPONSE' }) };
    await clearPendingOrder(pending);
    return stored.kind === 'accepted' ? { kind: 'accepted', order: stored.response } : stored;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'REQUEST_NOT_FOUND') return { kind: 'pending' };
    return { kind: 'pending', error };
  }
}

/**
 * Kirim satu niat order.
 *
 * @param {object} input
 * @param {import('./orderService').PlaceOrderRequest} input.order
 * @param {number} input.userId
 * @param {string} input.symbol
 * @param {string|null} input.name
 * @param {number} input.lotSize
 * @returns {Promise<
 *   | { kind: 'accepted', order: any }
 *   | { kind: 'rejected', error: ApiError }
 *   | { kind: 'retryable', error: ApiError }
 *   | { kind: 'uncertain', pending: import('./pendingOrderStorage').PendingOrder }
 *   | { kind: 'blocked', pending: import('./pendingOrderStorage').PendingOrder }>}
 *   `blocked`: masih ada niat lain yang hasilnya belum pasti; pastikan dulu, jangan kirim order baru.
 */
export async function submitOrder({ order, userId, symbol, name, lotSize }) {
  let pending = await loadPendingOrder(userId);

  if (pending && !sameIntent(pending.order, order)) {
    const earlier = await confirmOutcome(pending);
    if (earlier.kind === 'pending') return { kind: 'blocked', pending };
    pending = null;
  }

  const now = new Date().toISOString();
  pending = pending
    ? { ...pending, sentAt: now }
    : { idempotencyKey: Crypto.randomUUID(), userId, order, symbol, name, lotSize, savedAt: now, sentAt: now };
  await savePendingOrder(pending);

  try {
    const placed = requireReply(await placeOrder(order, pending.idempotencyKey), isOrderReply);
    await clearPendingOrder(pending);
    return { kind: 'accepted', order: placed };
  } catch (error) {
    const kind = classifySendError(error);
    if (kind === 'uncertain') return { kind, pending };
    if (kind === 'rejected') await clearPendingOrder(pending);
    return { kind, error };
  }
}
