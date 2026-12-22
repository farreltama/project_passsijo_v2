import * as accountService from '../services/accountService';
import { getUnreadCount } from '../services/notificationService';
import { listOrders } from '../services/orderService';
import { getWatchlists } from '../services/watchlistService';
import { ORDER_GROUPS } from '../utils/orders';
import { useRequest } from './useRequest';

/** Beranda menampilkan beberapa order terbuka terbaru; sisanya di tab Order. */
const HOME_ORDER_COUNT = 5;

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
 * Order terbuka terbaru di run aktif (disaring server, jadi order lama yang masih terbuka ikut terambil).
 *
 * @param {number|null} accountId
 * @param {number|null} paperRunId
 * @param {number} reloadKey
 */
export function useOpenOrders(accountId, paperRunId, reloadKey) {
  return useRequest(
    async (signal) => {
      const query = { accountId, paperRunId, group: ORDER_GROUPS.open, pageSize: HOME_ORDER_COUNT };
      return (await listOrders(query, signal)).data;
    },
    `openOrders:${accountId}:${paperRunId}`,
    { enabled: accountId != null && paperRunId != null, reloadKey },
  );
}

/** @param {number} reloadKey */
export function useUnreadCount(reloadKey) {
  return useRequest((signal) => getUnreadCount(signal), 'unread', { reloadKey });
}
