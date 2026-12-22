import * as accountService from '../services/accountService';
import * as instrumentService from '../services/instrumentService';
import * as orderService from '../services/orderService';
import { jakartaDate } from '../utils/market';
import { ORDER_GROUPS } from '../utils/orders';
import { useRequest } from './useRequest';

/** Ukuran halaman daftar saham (frame I1: tombol Sebelumnya/Berikutnya). */
export const INSTRUMENT_PAGE_SIZE = 20;
/** Ukuran halaman daftar order. */
export const ORDER_PAGE_SIZE = 50;

/**
 * Satu order lengkap (GET /orders/{orderId}).
 * @param {number} orderId
 * @param {number} reloadKey
 */
export function useOrderDetail(orderId, reloadKey) {
  return useRequest((signal) => orderService.getOrder(orderId, signal), `order:${orderId}`, { reloadKey });
}

/**
 * Satu halaman order run aktif untuk satu saringan, terbaru dulu. `filter` dan `paperRunId` ikut di hasil,
 * supaya layar tahu data yang masih tampil milik saringan atau run sebelumnya.
 *
 * @param {number|null} accountId
 * @param {number|null} paperRunId
 * @param {'all'|'open'|'done'} filter
 * @param {number} page
 * @param {number} reloadKey
 */
export function useOrderList(accountId, paperRunId, filter, page, reloadKey) {
  return useRequest(
    async (signal) => {
      const query = { accountId, paperRunId, group: ORDER_GROUPS[filter], page, pageSize: ORDER_PAGE_SIZE };
      return { ...(await orderService.listOrders(query, signal)), filter, paperRunId };
    },
    `orders:${accountId}:${paperRunId}:${filter}:${page}`,
    { enabled: accountId != null && paperRunId != null, reloadKey },
  );
}

/**
 * Satu halaman saham beserta quote per baris (guide §2.1: /instruments tanpa harga).
 * Quote yang gagal dimuat tidak menggagalkan daftar; barisnya menampilkan "Harga belum tersedia".
 *
 * @param {number} page
 * @param {number} reloadKey
 * @param {boolean} [enabled=true] false saat daftar lain yang tampil (tidak memuat quote tanpa perlu).
 */
export function useInstrumentPage(page, reloadKey, enabled = true) {
  return useRequest(
    async (signal) => {
      const result = await instrumentService.listInstruments({ page, pageSize: INSTRUMENT_PAGE_SIZE }, signal);
      const quotes = await Promise.allSettled(
        result.data.map((item) => instrumentService.getQuote(item.instrumentId, signal)),
      );
      const items = result.data.map((item, index) => ({
        instrumentId: item.instrumentId,
        symbol: item.symbol,
        name: item.name,
        status: item.status,
        quote: quotes[index].status === 'fulfilled' ? quotes[index].value : null,
      }));
      return { items, page: result.page, pageSize: result.pageSize, total: result.total };
    },
    `instruments:${page}`,
    { reloadKey, enabled },
  );
}

/**
 * Posisi di run aktif (GET /accounts/{id}/positions).
 * @param {number|null} accountId
 * @param {number} reloadKey
 */
export function usePositions(accountId, reloadKey) {
  return useRequest((signal) => accountService.getPositions(accountId, signal), `positions:${accountId}`, {
    enabled: accountId != null,
    reloadKey,
  });
}

/**
 * Ekuitas, laba/rugi, dan nilai per saham (GET /accounts/{id}/performance).
 * @param {number|null} accountId
 * @param {number} reloadKey
 */
export function usePerformance(accountId, reloadKey) {
  return useRequest((signal) => accountService.getPerformance(accountId, signal), `performance:${accountId}`, {
    enabled: accountId != null,
    reloadKey,
  });
}

/**
 * Tutup kemarin per saham dari bar hari ini (GET /bars from=to=hari ini), untuk persen harian di Pasar.
 * Sama dengan Detail saham: tanpa bar hari ini (pasar belum buka, libur) persen tidak ditampilkan.
 *
 * @param {number[]} instrumentIds
 * @param {number} reloadKey
 * @returns {{ data: Record<number, string|null>|null }}
 */
export function useDailyPreviousClose(instrumentIds, reloadKey) {
  const today = jakartaDate();
  const ids = instrumentIds.join(',');
  return useRequest(
    async (signal) => {
      const results = await Promise.allSettled(
        instrumentIds.map((id) => instrumentService.getBars(id, { from: today, to: today }, signal)),
      );
      const map = {};
      instrumentIds.forEach((id, index) => {
        const bars = results[index].status === 'fulfilled' ? results[index].value : [];
        map[id] = bars.find((bar) => bar.sessionDate === today)?.previousClose ?? null;
      });
      return map;
    },
    `dailyPrevClose:${ids}:${today}`,
    { reloadKey, enabled: instrumentIds.length > 0 },
  );
}
