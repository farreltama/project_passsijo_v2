/**
 * Prosedur kirim tambah/tarik dana virtual. Aturannya sama dengan order (services/orderSubmission, guide §12.1):
 * satu key per niat, disimpan SEBELUM request dikirim; hasil belum pasti dicek lewat
 * GET /requests/{key}?operation=TOP_UP|WITHDRAW, bukan dikirim ulang sebagai niat baru; tanpa retry otomatis.
 */
import * as Crypto from 'expo-crypto';
import { ApiError } from './apiClient';
import { getRequestOutcome } from './orderService';
import { classifySendError, readStoredOutcome, requireReply } from './orderSubmission';
import { createPendingStorage } from './pendingIntentStorage';
import { createTransfer } from './transferService';

/** Terpisah dari niat order: keduanya boleh terbuka bersamaan. */
const storage = createPendingStorage({
  prefix: 'bions.pendingTransfer.v2',
  legacyKey: 'bions.pendingTransfer.v1',
  isValid: (value) => Boolean(value.transfer),
});
const TRANSFER_FIELDS = ['accountId', 'paperRunId', 'direction', 'amount'];

/**
 * @typedef {{ idempotencyKey: string, userId: number, transfer: import('./transferService').TransferRequest,
 *   savedAt: string, sentAt: string }} PendingTransfer
 */

/**
 * Niat transfer yang hasilnya belum pasti, milik pengguna ini saja.
 * @type {(userId: number|null|undefined) => Promise<PendingTransfer|null>}
 */
export const loadPendingTransfer = storage.load;

/** Jawaban sukses yang benar-benar berisi transfer. */
function isTransferReply(value) {
  return Number.isInteger(value?.transferId) && typeof value.status === 'string';
}

/** Dua permintaan transfer sama persis (niat yang sama). */
export function sameTransfer(a, b) {
  return Boolean(a && b) && TRANSFER_FIELDS.every((field) => a[field] === b[field]);
}

/**
 * Pastikan hasil niat yang tersimpan.
 *
 * @param {PendingTransfer} pending
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ kind: 'accepted', transfer: any } | { kind: 'rejected', error: ApiError } | { kind: 'pending', error?: any }>}
 */
export async function confirmTransfer(pending, signal) {
  try {
    const outcome = await getRequestOutcome(pending.idempotencyKey, pending.transfer.direction, signal);
    const stored = readStoredOutcome(outcome, isTransferReply);
    if (!stored) return { kind: 'pending', error: new ApiError({ code: 'INVALID_RESPONSE' }) };
    await storage.clear(pending);
    return stored.kind === 'accepted' ? { kind: 'accepted', transfer: stored.response } : stored;
  } catch (error) {
    if (error instanceof ApiError && error.code === 'REQUEST_NOT_FOUND') return { kind: 'pending' };
    return { kind: 'pending', error };
  }
}

/**
 * Kirim satu niat transfer.
 *
 * @param {{ transfer: import('./transferService').TransferRequest, userId: number }} input
 * @returns {Promise<
 *   | { kind: 'accepted', transfer: any }
 *   | { kind: 'rejected', error: ApiError }
 *   | { kind: 'retryable', error: ApiError }
 *   | { kind: 'uncertain', pending: PendingTransfer }
 *   | { kind: 'blocked', pending: PendingTransfer }>}
 *   `blocked`: transfer lain belum pasti; pastikan dulu, jangan kirim yang baru.
 */
export async function submitTransfer({ transfer, userId }) {
  let pending = await loadPendingTransfer(userId);

  if (pending && !sameTransfer(pending.transfer, transfer)) {
    const earlier = await confirmTransfer(pending);
    if (earlier.kind === 'pending') return { kind: 'blocked', pending };
    pending = null;
  }

  const now = new Date().toISOString();
  pending = pending
    ? { ...pending, sentAt: now }
    : { idempotencyKey: Crypto.randomUUID(), userId, transfer, savedAt: now, sentAt: now };
  await storage.save(pending);

  try {
    const done = requireReply(await createTransfer(transfer, pending.idempotencyKey), isTransferReply);
    await storage.clear(pending);
    return { kind: 'accepted', transfer: done };
  } catch (error) {
    const kind = classifySendError(error);
    if (kind === 'uncertain') return { kind, pending };
    if (kind === 'rejected') await storage.clear(pending);
    return { kind, error };
  }
}
