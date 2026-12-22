import { loadPendingTransfer } from '../services/transferSubmission';
import * as transferService from '../services/transferService';
import { useRequest } from './useRequest';

/** Jumlah baris riwayat di bawah form dana virtual. */
export const TRANSFER_HISTORY_SIZE = 5;

/**
 * Riwayat tambah/tarik dana terbaru di run aktif.
 * @param {number|null} accountId
 * @param {number} reloadKey
 */
export function useTransfers(accountId, reloadKey) {
  return useRequest(
    (signal) => transferService.listTransfers({ accountId, pageSize: TRANSFER_HISTORY_SIZE }, signal),
    `transfers:${accountId}`,
    { enabled: accountId != null, reloadKey },
  );
}

/**
 * Niat transfer yang hasilnya belum pasti (disimpan di perangkat), atau null.
 * @param {number|null} userId
 * @param {number} reloadKey
 */
export function usePendingTransfer(userId, reloadKey) {
  return useRequest(() => loadPendingTransfer(userId), `pendingTransfer:${userId}`, {
    enabled: userId != null,
    reloadKey,
  });
}
