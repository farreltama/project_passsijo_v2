import { useAccountStore } from '../store/useAccountStore';
import { formatTimeWib } from '../utils/datetime';
import { barForDate, jakartaDate, sessionState, tradingRulesRows, visibleDailyChange } from '../utils/market';
import { texts } from '../utils/texts';
import { useBars, useInstrument, usePosition, useQuote, useTodaySession } from './useStockData';

/**
 * Data dan turunan untuk Detail saham: instrumen, harga, bar, sesi hari ini, posisi, lalu status
 * (offline, basi, disuspensi, dihentikan), perubahan harian yang boleh tampil, dan baris aturan.
 *
 * Perubahan harian: setelah sesi selesai, harga terakhir dianggap penutupan dan tetap tampil
 * (keputusan pemilik 22 Des 2026, lihat visibleDailyChange).
 *
 * @param {number} instrumentId
 * @param {string} period Kunci CHART_PERIODS.
 * @param {number} reloadKey
 */
export function useStockDetail(instrumentId, period, reloadKey) {
  const accountId = useAccountStore((s) => s.activeAccountId);
  const instrument = useInstrument(instrumentId);
  const quote = useQuote(instrumentId, reloadKey);
  const bars = useBars(instrumentId, period, reloadKey);
  const session = useTodaySession();
  const holding = usePosition(accountId, instrumentId, reloadKey);

  const stock = instrument.data;
  const lastQuote = quote.data;
  const todayBar = barForDate(bars.data, jakartaDate());
  const isOffline = Boolean(quote.error) && Boolean(lastQuote);
  const marketSession = sessionState(session.data);
  const change = visibleDailyChange({
    lastPrice: lastQuote?.lastPrice,
    isStale: lastQuote?.isStale,
    previousClose: todayBar?.previousClose,
    sessionKind: marketSession.kind,
    isOffline,
  });

  return {
    instrument,
    quote,
    bars,
    holding,
    stock,
    lastQuote,
    todayBar,
    isOffline,
    isQuoteOld: isOffline || Boolean(lastQuote?.isStale),
    marketSession,
    change,
    isSuspended: stock?.status === 'SUSPENDED' || lastQuote?.tradingStatus === 'SUSPENDED',
    isHalted: lastQuote?.tradingStatus === 'HALTED',
    rulesRows: tradingRulesRows({
      instrument: stock,
      lastPrice: lastQuote?.lastPrice ?? null,
      todayBar,
      session: session.data,
      texts,
      formatTime: formatTimeWib,
    }),
  };
}
