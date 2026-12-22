/**
 * Aturan pasar untuk tampilan Detail saham (guide §13.1, §13.5). Fungsi murni.
 */
import { formatShortDate } from './datetime';
import { formatPrice, priceChange, toCents } from './money';

/** Periode grafik (frame I3: 1 bln, 3 bln, 6 bln, 1 thn). API membatasi 366 hari per request. */
export const CHART_PERIODS = [
  { key: '1M', label: '1 bln', months: 1 },
  { key: '3M', label: '3 bln', months: 3 },
  { key: '6M', label: '6 bln', months: 6 },
  { key: '1Y', label: '1 thn', months: 12 },
];

/** Status perdagangan (quote.tradingStatus) dalam bahasa Indonesia. */
export const TRADING_STATUS_LABEL = {
  TRADING: 'Diperdagangkan',
  HALTED: 'Dihentikan sementara',
  SUSPENDED: 'Disuspensi',
  CLOSED: 'Pasar tutup',
};

/** Tanggal kalender Jakarta (YYYY-MM-DD) dari waktu milidetik. */
export function jakartaDate(millis = Date.now()) {
  return new Date(millis + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Rentang tanggal untuk GET /bars (kalender Jakarta, inklusif).
 * @param {string} periodKey '1M' | '3M' | '6M' | '1Y'
 * @param {number} [now]
 * @returns {{ from: string, to: string }}
 */
export function periodRange(periodKey, now = Date.now()) {
  const period = CHART_PERIODS.find((item) => item.key === periodKey) ?? CHART_PERIODS[0];
  const to = jakartaDate(now);
  const start = new Date(`${to}T00:00:00Z`);
  start.setUTCMonth(start.getUTCMonth() - period.months);
  start.setUTCDate(start.getUTCDate() + 1);
  return { from: start.toISOString().slice(0, 10), to };
}

/** Bar milik tanggal tertentu, atau null. */
export function barForDate(bars, date) {
  return (bars ?? []).find((bar) => bar.sessionDate === date) ?? null;
}

/**
 * Bar hari bursa terakhir yang sudah punya harga, atau null. Pada hari libur atau sebelum harga pertama
 * hari ini, itu bar hari bursa sebelumnya.
 */
export function latestPricedBar(bars) {
  let latest = null;
  for (const bar of bars ?? []) {
    if (bar.close != null && (!latest || bar.sessionDate > latest.sessionDate)) latest = bar;
  }
  return latest;
}

/** Tanggal Jakarta (YYYY-MM-DD) saat harga terakhir tercatat, atau null. */
export function quoteDate(quote) {
  const observed = Date.parse(quote?.observedAt ?? '');
  return Number.isNaN(observed) ? null : jakartaDate(observed);
}

/**
 * Harga terlambat: ditandai basi oleh server padahal order sedang dicocokkan. Di luar itu (istirahat,
 * tutup, libur) harga memang tidak bergerak, jadi `isStale` saja bukan tanda masalah.
 */
export function isPriceDelayed(quote, session, now = Date.now()) {
  return Boolean(quote?.isStale) && isMatchingNow(session, now);
}

/**
 * Perubahan harga pada hari bursa terakhir, dibanding penutupan sebelumnya. Null bila harga terlambat
 * (keputusan 6C), atau bila quote dan `day` bukan dari hari bursa yang sama.
 *
 * @param {{ lastPrice: string|null, observedAt: string|null, isStale: boolean } | null} quote
 * @param {{ sessionDate: string, previousClose: string|null } | null | undefined} day
 * @param {any} session Dari GET /market/sessions/today.
 * @param {number} [now]
 * @returns {{ sign: 1|-1|0, absolute: string, percent: string } | null}
 */
export function dayChange(quote, day, session, now = Date.now()) {
  if (!quote || !day || isPriceDelayed(quote, session, now)) return null;
  if (quoteDate(quote) !== day.sessionDate) return null;
  return priceChange(quote.lastPrice, day.previousClose);
}

/** Panjang kata cari yang diterima server (GET /instruments?q=). */
export const SEARCH_MAX_LENGTH = 50;

/** Buang karakter yang ditolak server (400): hanya huruf, angka, spasi, dan . & - ( ) yang boleh. */
export function cleanSearch(text) {
  return text.replace(/[^A-Za-z0-9 .&\-()]/g, '').slice(0, SEARCH_MAX_LENGTH);
}

/** Aturan cocok yang sama dengan server: kode berawalan kata cari, atau nama memuatnya. Untuk Pantauan. */
export function matchesSearch(item, term) {
  const needle = term.toUpperCase();
  return item.symbol.toUpperCase().startsWith(needle) || (item.name ?? '').toUpperCase().includes(needle);
}

/**
 * Titik grafik dari harga penutupan. Hari tanpa harga dilewati: kurva tidak dibuat dari data yang tidak ada.
 * high/low ikut dibawa (string, bisa null) untuk keterangan hari yang disentuh di grafik.
 * @returns {Array<{ date: string, cents: bigint, close: string, high: string|null, low: string|null }>}
 */
export function chartPoints(bars) {
  return (bars ?? [])
    .map((bar) => ({
      date: bar.sessionDate,
      close: bar.close,
      cents: toCents(bar.close),
      high: bar.high ?? null,
      low: bar.low ?? null,
    }))
    .filter((point) => point.cents !== null);
}

/**
 * Rentang harga terendah–tertinggi pada periode, mis. "4.960–5.525". Null bila tidak ada data.
 */
export function priceRange(bars) {
  let low = null;
  let high = null;
  for (const bar of bars ?? []) {
    const barLow = toCents(bar.low);
    const barHigh = toCents(bar.high);
    if (barLow !== null && (low === null || barLow < low.cents)) low = { cents: barLow, text: bar.low };
    if (barHigh !== null && (high === null || barHigh > high.cents)) high = { cents: barHigh, text: bar.high };
  }
  if (!low || !high) return null;
  return `${formatPrice(low.text, { cents: false })}–${formatPrice(high.text, { cents: false })}`;
}

/**
 * Fraksi harga yang berlaku untuk harga ini, dari `priceStepRules.bands` server (bukan tabel hardcode).
 * @param {{ bands?: Array<{ below?: number, tick: number }> } | undefined} rules
 * @param {string|null} price
 * @returns {number | null}
 */
export function tickForPrice(rules, price) {
  const cents = toCents(price);
  const bands = rules?.bands;
  if (cents === null || !Array.isArray(bands)) return null;
  const band = bands.find((item) => item.below == null || cents < BigInt(item.below) * 100n);
  return band?.tick ?? null;
}

/**
 * Baris "Aturan perdagangan" (frame I3c). Semua dari server; biaya tidak ditampilkan di sini
 * karena tarif tidak boleh di-hardcode (guide §13.4) dan baru ada saat Tinjau.
 *
 * @param {{ instrument: any, lastPrice: string|null, limits: { lower: string, upper: string, sessionDate: string }|null,
 *   session: any, texts: any, formatTime: (iso: string) => string, now?: number }} input `limits` dari activePriceLimits().
 * @returns {Array<{ label: string, value: string|null }>}
 */
export function tradingRulesRows({ instrument, lastPrice, limits, session, texts, formatTime, now = Date.now() }) {
  const tick = tickForPrice(instrument?.priceStepRules, lastPrice);
  let hours = null;
  if (session) {
    hours =
      session.isTradingDay && session.opensAt && session.closesAt
        ? `${formatTime(session.opensAt).replace(' WIB', '')}–${formatTime(session.closesAt)}`
        : texts.ruleNoTrading;
  }
  return [
    { label: texts.ruleInstrumentType, value: instrument ? texts.ruleSyntheticStock : null },
    { label: texts.ruleLot, value: instrument?.lotSize ? texts.ruleLotValue(instrument.lotSize) : null },
    { label: texts.ruleTick, value: tick == null ? null : String(tick) },
    {
      label:
        limits && limits.sessionDate !== jakartaDate(now)
          ? texts.rulePriceLimitOn(formatShortDate(limits.sessionDate))
          : texts.rulePriceLimit,
      value: limits
        ? `${formatPrice(limits.lower, { cents: false })}–${formatPrice(limits.upper, { cents: false })}`
        : null,
    },
    { label: texts.ruleOrderType, value: texts.ruleOrderTypeValue },
    { label: texts.ruleMarketHours, value: hours },
  ];
}

/** Fase bursa yang sedang berjalan menurut `phases` server, atau null. */
function currentPhase(session, now) {
  return (
    (session?.phases ?? []).find((phase) => Date.parse(phase.startsAt) <= now && now < Date.parse(phase.endsAt)) ?? null
  );
}

/**
 * Apakah order sedang dicocokkan (harga bergerak). Tanpa data sesi dianggap ya, supaya harga basi tidak
 * dianggap wajar hanya karena jam bursa gagal dimuat.
 */
export function isMatchingNow(session, now = Date.now()) {
  if (!session) return true;
  if (!session.isTradingDay) return false;
  if (session.phases?.length) return Boolean(currentPhase(session, now)?.allowsMatching);
  return Date.parse(session.opensAt) <= now && now < Date.parse(session.closesAt);
}

/**
 * Keadaan sesi bursa hari ini untuk papan sesi di Pasar. Jam dan fase dari GET /market/sessions/today (UTC),
 * tidak di-hardcode (guide §13.5). `progress` per seribu dari jam buka sampai tutup. Saat istirahat,
 * `resumesAt` = akhir istirahat dan `minutesLeft` dihitung sampai saat itu.
 *
 * @param {{ isTradingDay: boolean, opensAt: string|null, closesAt: string|null,
 *   phases?: import('../services/instrumentService').MarketPhase[] }|null} session
 * @param {number} [now=Date.now()]
 * @returns {{ kind: 'unknown'|'holiday'|'before'|'open'|'break'|'after', opensAt: string|null,
 *   closesAt: string|null, resumesAt?: string, progress: number, minutesLeft: number }}
 */
export function sessionState(session, now = Date.now()) {
  const base = { opensAt: session?.opensAt ?? null, closesAt: session?.closesAt ?? null, progress: 0, minutesLeft: 0 };
  if (!session) return { kind: 'unknown', ...base };
  if (!session.isTradingDay) return { kind: 'holiday', ...base };
  const opens = Date.parse(session.opensAt ?? '');
  const closes = Date.parse(session.closesAt ?? '');
  if (Number.isNaN(opens) || Number.isNaN(closes) || closes <= opens) return { kind: 'unknown', ...base };
  if (now < opens) return { kind: 'before', ...base, minutesLeft: Math.ceil((opens - now) / 60000) };
  if (now >= closes) return { kind: 'after', ...base, progress: 1000 };
  const progress = Math.floor(((now - opens) * 1000) / (closes - opens));
  const phase = currentPhase(session, now);
  if (phase?.phaseCode === 'BREAK') {
    const minutesLeft = Math.ceil((Date.parse(phase.endsAt) - now) / 60000);
    return { kind: 'break', ...base, resumesAt: phase.endsAt, progress, minutesLeft };
  }
  return { kind: 'open', ...base, progress, minutesLeft: Math.ceil((closes - now) / 60000) };
}

/**
 * Durasi singkat dalam bahasa Indonesia, mis. 130 → "2 jam 10 menit", 45 → "45 menit", 120 → "2 jam".
 * @param {number} minutes
 * @returns {string}
 */
export function formatDuration(minutes) {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} menit`;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}
