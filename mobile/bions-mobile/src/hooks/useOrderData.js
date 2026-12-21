import * as accountService from '../services/accountService';
import * as instrumentService from '../services/instrumentService';
import * as orderService from '../services/orderService';
import { loadPendingOrder } from '../services/pendingOrderStorage';
import { jakartaDate } from '../utils/market';
import { useRequest } from './useRequest';

/**
 * Kas dan daya beli akun aktif (GET /accounts/{id}/cash).
 * @param {number|null} accountId
 * @param {number} reloadKey
 */
export function useCash(accountId, reloadKey) {
  return useRequest((signal) => accountService.getCash(accountId, signal), `cash:${accountId}`, {
    enabled: accountId != null,
    reloadKey,
  });
}

/**
 * Bar hari ini saja (untuk batas harga lowerLimit/upperLimit). Null bila belum ada bar hari ini.
 * @param {number} instrumentId
 * @param {number} reloadKey
 */
export function useTodayBar(instrumentId, reloadKey) {
  const today = jakartaDate();
  return useRequest(
    async (signal) => {
      const bars = await instrumentService.getBars(instrumentId, { from: today, to: today }, signal);
      return bars.find((bar) => bar.sessionDate === today) ?? null;
    },
    `todayBar:${instrumentId}:${today}`,
    { reloadKey },
  );
}

/**
 * Estimasi order dari server (GET /orders/estimate). Dimuat ulang saat niat atau run berubah.
 * @param {import('../services/orderService').PlaceOrderRequest|null} order Null: tunggu konteks akun.
 * @param {number} reloadKey
 */
export function useOrderEstimate(order, reloadKey) {
  const key = order
    ? `estimate:${order.accountId}:${order.paperRunId}:${order.instrumentId}:${order.side}:${order.quantity}:${order.limitPrice}`
    : 'estimate:none';
  return useRequest((signal) => orderService.estimateOrder(order, signal), key, { enabled: order != null, reloadKey });
}

/**
 * Niat order tersimpan yang hasilnya belum pasti, milik pengguna ini. Null bila tidak ada.
 * @param {number|null} userId
 * @param {number} reloadKey
 */
export function usePendingOrder(userId, reloadKey) {
  return useRequest(
    async () => {
      const pending = await loadPendingOrder();
      return pending && pending.userId === userId ? pending : null;
    },
    `pendingOrder:${userId}`,
    { enabled: userId != null, reloadKey },
  );
}
