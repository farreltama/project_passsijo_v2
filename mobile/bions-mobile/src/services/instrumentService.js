/** Endpoint saham dan pasar sesuai backend/docs/openapi.yaml (0.11.0). */
import { request } from './apiClient';

/**
 * @typedef {{ instrumentId: number, symbol: string, name: string, status: string, assetType: string,
 *   lotSize: number, priceStepRules?: { bands: Array<{ below?: number, tick: number }> } }} Instrument
 * @typedef {{ lastPrice: string|null, bidPrice: string|null, askPrice: string|null, observedAt: string|null,
 *   tradingStatus: 'TRADING'|'HALTED'|'SUSPENDED'|'CLOSED', isStale: boolean, maxQuoteAgeSeconds: number }} Quote
 * @typedef {{ sessionDate: string, open: string|null, high: string|null, low: string|null, close: string|null,
 *   previousClose: string|null, lowerLimit: string|null, upperLimit: string|null, volume: number, isFinal: boolean }} Bar
 * @typedef {{ sessionDate: string, isTradingDay: boolean, opensAt: string|null, closesAt: string|null }} MarketSession
 */

/**
 * Daftar saham sintetis per halaman (GET /instruments). Tanpa harga dan tanpa pencarian di backend
 * (guide §2.1): harga diambil per baris lewat /quote, saringan dilakukan di app.
 *
 * @param {{ page?: number, pageSize?: number }} params
 * @param {AbortSignal} [signal]
 * @returns {Promise<{ data: Instrument[], page: number, pageSize: number, total: number }>}
 */
export async function listInstruments({ page = 1, pageSize = 20 } = {}, signal) {
  const query = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  const body = await request(`/instruments?${query.toString()}`, { signal });
  return { data: body?.data ?? [], page: body?.page ?? page, pageSize: body?.pageSize ?? pageSize, total: body?.total ?? 0 };
}

/** @returns {Promise<Instrument>} Saham beserta aturan perdagangan yang berlaku. */
export function getInstrument(instrumentId, signal) {
  return request(`/instruments/${instrumentId}`, { signal });
}

/** @returns {Promise<Quote>} Quote sintetis terbaru. 404 QUOTE_NOT_FOUND bila belum ada. */
export function getQuote(instrumentId, signal) {
  return request(`/instruments/${instrumentId}/quote`, { signal });
}

/**
 * Bar harian, tanggal kalender Jakarta (inklusif), maksimal 366 hari.
 * @returns {Promise<Bar[]>}
 */
export async function getBars(instrumentId, { from, to }, signal) {
  const query = new URLSearchParams({ from, to });
  const body = await request(`/instruments/${instrumentId}/bars?${query.toString()}`, { signal });
  return body?.data ?? [];
}

/** @returns {Promise<MarketSession>} Jam bursa hari ini (jangan di-hardcode, guide §13.5). */
export function getTodaySession(signal) {
  return request('/market/sessions/today', { signal });
}
