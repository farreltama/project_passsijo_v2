/**
 * Jam WIB (UTC+7) dari waktu UTC server, mis. "09.30 WIB".
 * Dihitung manual karena dukungan Intl di Hermes belum diverifikasi (MB-D05).
 *
 * @param {string} isoUtc Waktu ISO 8601 dari server.
 * @returns {string} Kosong bila waktunya tidak terbaca.
 */
export function formatTimeWib(isoUtc) {
  const millis = Date.parse(isoUtc);
  if (Number.isNaN(millis)) return '';
  const wib = new Date(millis + 7 * 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(wib.getUTCHours())}.${pad(wib.getUTCMinutes())} WIB`;
}

/**
 * Sisa waktu dalam format "m:ss", mis. "9:05". Nol atau negatif menjadi "0:00".
 *
 * @param {number} millis Sisa waktu dalam milidetik.
 * @returns {string}
 */
export function formatCountdown(millis) {
  const totalSeconds = Math.max(0, Math.ceil(millis / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

const MONTHS_LONG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

/**
 * Tanggal dan jam WIB, mis. "16 Des 2026, 15.54 WIB" (guide §11.2, format jam mengikuti file v2).
 *
 * @param {string} isoUtc Waktu ISO 8601 dari server.
 * @returns {string} Kosong bila waktunya tidak terbaca.
 */
export function formatDateTimeWib(isoUtc) {
  const millis = Date.parse(isoUtc);
  if (Number.isNaN(millis)) return '';
  const wib = new Date(millis + 7 * 60 * 60 * 1000);
  const pad = (value) => String(value).padStart(2, '0');
  return `${wib.getUTCDate()} ${MONTHS[wib.getUTCMonth()]} ${wib.getUTCFullYear()}, ${pad(wib.getUTCHours())}.${pad(wib.getUTCMinutes())} WIB`;
}

/**
 * Tanggal kalender pendek, mis. "2026-12-08" → "8 Des". Untuk tanggal sesi (sudah tanggal Jakarta).
 *
 * @param {string} isoDate YYYY-MM-DD
 * @returns {string}
 */
export function formatShortDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? '');
  if (!match) return '';
  return `${Number(match[3])} ${MONTHS[Number(match[2]) - 1]}`;
}

/** Tanggal Jakarta (YYYY-MM-DD) dari waktu UTC. Kosong bila tidak terbaca. */
function jakartaDay(isoUtc) {
  const millis = Date.parse(isoUtc);
  if (Number.isNaN(millis)) return '';
  return new Date(millis + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Waktu harga: "14.05 WIB" untuk hari ini, selain itu dengan tanggal: "10 Des, 14.05 WIB".
 *
 * @param {string} isoUtc
 * @param {number} [now=Date.now()]
 * @returns {string} Kosong bila waktunya tidak terbaca.
 */
export function formatPriceTimeWib(isoUtc, now = Date.now()) {
  const day = jakartaDay(isoUtc);
  const time = formatTimeWib(isoUtc);
  if (!day || day === jakartaDay(new Date(now).toISOString())) return time;
  return `${formatShortDate(day)}, ${time}`;
}

/**
 * Tanggal WIB lengkap, mis. "3 Des 2026" (tanggal settle, frame I14).
 *
 * @param {string} isoUtc
 * @returns {string} Kosong bila waktunya tidak terbaca.
 */
export function formatDateWib(isoUtc) {
  const day = jakartaDay(isoUtc);
  if (!day) return '';
  return `${formatShortDate(day)} ${day.slice(0, 4)}`;
}

/**
 * Waktu baris daftar (frame I14): "Hari ini, 14.06 WIB" untuk hari ini, selain itu "1 Des 2026, 09.15 WIB".
 *
 * @param {string} isoUtc
 * @param {number} [now=Date.now()]
 * @param {(time: string) => string} todayLabel Penyusun teks "Hari ini, <jam>".
 * @returns {string}
 */
export function formatWhenWib(isoUtc, todayLabel, now = Date.now()) {
  const day = jakartaDay(isoUtc);
  if (!day) return '';
  if (day === jakartaDay(new Date(now).toISOString())) return todayLabel(formatTimeWib(isoUtc));
  return formatDateTimeWib(isoUtc);
}

/**
 * Tanggal Jakarta (YYYY-MM-DD) dari waktu UTC, untuk mengelompokkan baris per hari. Kosong bila tidak terbaca.
 *
 * @param {string} isoUtc
 * @returns {string}
 */
export function jakartaDayKey(isoUtc) {
  return jakartaDay(isoUtc);
}

/**
 * Judul kelompok tanggal, mis. "17 Desember 2026"; hari ini memakai `todayLabel` (mis. "Hari ini").
 *
 * @param {string} dayKey YYYY-MM-DD (tanggal Jakarta)
 * @param {string} todayLabel
 * @param {number} [now=Date.now()]
 * @returns {string}
 */
export function formatDayHeading(dayKey, todayLabel, now = Date.now()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey ?? '');
  if (!match) return '';
  if (dayKey === jakartaDay(new Date(now).toISOString())) return todayLabel;
  return `${Number(match[3])} ${MONTHS_LONG[Number(match[2]) - 1]} ${match[1]}`;
}
