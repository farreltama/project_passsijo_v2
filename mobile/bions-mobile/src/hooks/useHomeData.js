import * as accountService from '../services/accountService';
import { getUnreadCount } from '../services/notificationService';
import { listOrders } from '../services/orderService';
import { getWatchlists } from '../services/watchlistService';
import { pickOpenOrders } from '../utils/orders';
import { useRequest } from './useRequest';

/**
 * Saldo: kas (daya beli) + kinerja (ekuitas, nilai saham, laba bersih) dalam satu state,
 * karena kartu saldo butuh keduanya.
 *
 * @param {number|null} accountId
 * @param {number} reloadKey
 */
export function useBalance(accountId, reloadKey) {
  return useRequest(
    async (signal) => {
      const [cash, performance] = await Promise.all([
        accountService.getCash(accountId, signal),
        accountService.getPerformance(accountId, signal),
      ]);
      return { cash, performance };
    },
    `balance:${accountId}`,
    { enabled: accountId != null, reloadKey },
  );
}

/**
 * Pantauan pertama milik pengguna. Null bila pengguna belum punya daftar pantauan.
 * @param {number} reloadKey
 */
export function useWatchlist(reloadKey) {
  return useRequest(
    async (signal) => {
      const lists = await getWatchlists(signal);
      return lists[0] ?? null;
    },
    'watchlist',
    { reloadKey },
  );
}

/**
 * Order terbuka di run aktif. Mengambil satu halaman order terbaru, lalu disaring di app
 * karena filter `status` API hanya menerima satu status.
 *
 * @param {number|null} accountId
 * @param {number|null} paperRunId
 * @param {number} reloadKey
 */
export function useOpenOrders(accountId, paperRunId, reloadKey) {
  return useRequest(
    async (signal) => {
      const page = await listOrders({ accountId, paperRunId, pageSize: 50 }, signal);
      return pickOpenOrders(page.data);
    },
    `openOrders:${accountId}:${paperRunId}`,
    { enabled: accountId != null && paperRunId != null, reloadKey },
  );
}

/** @param {number} reloadKey */
export function useUnreadCount(reloadKey) {
  return useRequest((signal) => getUnreadCount(signal), 'unread', { reloadKey });
}
