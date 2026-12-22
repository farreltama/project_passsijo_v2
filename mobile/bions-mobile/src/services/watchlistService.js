/** Endpoint pantauan sesuai backend/docs/openapi.yaml (0.11.0). */
import { request } from './apiClient';

/**
 * @typedef {{ lastPrice: string|null, observedAt: string|null, tradingStatus: string, isStale: boolean }} WatchQuote
 * @typedef {{ instrumentId: number, symbol: string, name: string, status: string, quote: WatchQuote|null }} WatchlistItem
 * @typedef {{ watchlistId: number, name: string, items: WatchlistItem[] }} Watchlist
 */

/** @returns {Promise<Watchlist[]>} Daftar pantauan, sudah berisi harga terakhir per saham. */
export async function getWatchlists(signal) {
  const body = await request('/watchlists', { signal });
  return body?.data ?? [];
}

/** Buat daftar pantauan baru. @returns {Promise<Watchlist>} */
export function createWatchlist(name, signal) {
  return request('/watchlists', { method: 'POST', body: { name }, signal });
}

/** Tambah saham ke daftar pantauan. */
export function addWatchlistItem(watchlistId, instrumentId, signal) {
  return request(`/watchlists/${watchlistId}/items`, { method: 'POST', body: { instrumentId }, signal });
}

/** Hapus saham dari daftar pantauan. */
export function removeWatchlistItem(watchlistId, instrumentId, signal) {
  return request(`/watchlists/${watchlistId}/items/${instrumentId}`, { method: 'DELETE', signal });
}
