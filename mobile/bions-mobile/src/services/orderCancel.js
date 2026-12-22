/**
 * Prosedur batal sisa order (guide §12.1, §12.3, §13.2). Sama dengan kirim order:
 * - Satu Idempotency-Key per niat batal (order + versi yang dilihat pengguna), disimpan sebelum dikirim.
 * - Hasil belum pasti: key dipertahankan, hasilnya dicek lewat GET /requests/{key}?operation=CANCEL_ORDER.
 * - Tidak ada kirim ulang otomatis.
 *
 * Key disimpan di memori selama app berjalan. Batal tidak membuat order atau menahan dana baru,
 * jadi niat batal tidak perlu bertahan setelah app ditutup: layar memuat ulang status order dari server.
 */
import * as Crypto from 'expo-crypto';
import { ApiError } from './apiClient';
import { cancelOrder, getRequestOutcome } from './orderService';
import { classifySendError, storedRejection } from './orderSubmission';

/** @type {Map<string, string>} niat batal → Idempotency-Key */
const keys = new Map();

const intentKey = (orderId, version) => `${orderId}:${version ?? '-'}`;

/** Lepas key setelah server menjawab pasti. */
function release(orderId, version) {
  keys.delete(intentKey(orderId, version));
}

/**
 * Kirim batal untuk sisa order.
 *
 * @param {{ orderId: number, version: number|null }} order Order sesuai yang dilihat pengguna.
 * @returns {Promise<
 *   | { kind: 'accepted', order: any }
 *   | { kind: 'rejected', error: ApiError }
 *   | { kind: 'retryable', error: ApiError }
 *   | { kind: 'uncertain', idempotencyKey: string }>}
 */
export async function submitCancel({ orderId, version }) {
  const intent = intentKey(orderId, version);
  let key = keys.get(intent);
  if (!key) {
    key = Crypto.randomUUID();
    keys.set(intent, key);
  }

  try {
    const order = await cancelOrder(orderId, version, key);
    release(orderId, version);
    return { kind: 'accepted', order };
  } catch (error) {
    const kind = classifySendError(error);
    if (kind === 'uncertain') return { kind, idempotencyKey: key };
    if (kind === 'rejected') release(orderId, version);
    return { kind, error };
  }
}

/**
 * Pastikan hasil batal yang belum pasti.
 *
 * @param {{ orderId: number, version: number|null, idempotencyKey: string }} pending
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ kind: 'accepted', order: any } | { kind: 'rejected', error: ApiError } | { kind: 'pending' }>}
 */
export async function confirmCancel({ orderId, version, idempotencyKey }, signal) {
  try {
    const outcome = await getRequestOutcome(idempotencyKey, 'CANCEL_ORDER', signal);
    release(orderId, version);
    if (outcome.outcome === 'COMPLETED') return { kind: 'accepted', order: outcome.response };
    return { kind: 'rejected', error: storedRejection(outcome) };
  } catch (error) {
    if (error instanceof ApiError && error.code === 'REQUEST_NOT_FOUND') return { kind: 'pending' };
    return { kind: 'pending' };
  }
}
