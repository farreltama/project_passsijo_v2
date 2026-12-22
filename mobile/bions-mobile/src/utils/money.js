/**
 * Uang dari server adalah string desimal, mis. "15293822.00" atau "-134822.00" (guide §11.1).
 * Semua fungsi di sini bekerja pada string; tidak ada parseFloat/Number untuk uang.
 */

const MONEY_PATTERN = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

/**
 * Pecah string uang menjadi bagian tanda, rupiah, dan sen.
 *
 * @param {unknown} value Nilai dari server.
 * @returns {{ negative: boolean, whole: string, cents: string } | null} Null bila bukan string uang yang sah.
 */
export function parseMoney(value) {
  if (typeof value !== 'string') return null;
  const match = MONEY_PATTERN.exec(value.trim());
  if (!match) return null;
  const whole = match[2].replace(/^0+(?=\d)/, '');
  const cents = (match[3] ?? '').padEnd(2, '0');
  const isZero = /^0+$/.test(whole) && cents === '00';
  return { negative: Boolean(match[1]) && !isZero, whole, cents };
}

/**
 * Tanda nilai uang: 1, -1, atau 0. Null bila tidak sah.
 *
 * @param {unknown} value
 * @returns {1 | -1 | 0 | null}
 */
export function moneySign(value) {
  const parts = parseMoney(value);
  if (!parts) return null;
  if (parts.negative) return -1;
  return parts.whole === '0' && parts.cents === '00' ? 0 : 1;
}

/** "1234567" → "1.234.567". */
function groupThousands(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/**
 * Format harga tanpa "Rp", mis. "5425.00" → "5.425,00".
 *
 * @param {unknown} value
 * @param {{ cents?: boolean }} [options] cents false: "5.425" bila sennya nol (sumbu grafik, rentang).
 * @returns {string | null} Null bila tidak sah.
 */
export function formatPrice(value, { cents = true } = {}) {
  const parts = parseMoney(value);
  if (!parts) return null;
  const sign = parts.negative ? '−' : '';
  if (!cents && parts.cents === '00') return `${sign}${groupThousands(parts.whole)}`;
  return `${sign}${groupThousands(parts.whole)},${parts.cents}`;
}

/** Bilangan bulat dengan titik ribuan, mis. 12480 → "12.480". Untuk jumlah (bukan uang). */
export function formatInteger(value) {
  if (!Number.isInteger(value)) return null;
  return `${value < 0 ? '−' : ''}${groupThousands(String(Math.abs(value)))}`;
}

/**
 * String uang → sen dalam BigInt, mis. "5425.50" → 542550n. Null bila tidak sah.
 * @param {unknown} value
 * @returns {bigint | null}
 */
export function toCents(value) {
  const parts = parseMoney(value);
  if (!parts) return null;
  const cents = BigInt(parts.whole) * 100n + BigInt(parts.cents);
  return parts.negative ? -cents : cents;
}

/**
 * Sen BigInt → string uang server, mis. 542550n → "5425.50".
 * @param {bigint} cents
 * @returns {string}
 */
export function fromCents(cents) {
  const negative = cents < 0n;
  const abs = negative ? -cents : cents;
  return `${negative ? '-' : ''}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

/**
 * Perubahan harian (keputusan 6C, guide §13.5): (last − previousClose) ÷ previousClose × 100.
 * Dihitung dengan BigInt; persen dibulatkan 2 desimal hanya untuk tampilan.
 *
 * @param {string|null} lastPrice
 * @param {string|null} previousClose
 * @returns {{ sign: 1|-1|0, absolute: string, percent: string } | null} Null bila data tidak lengkap.
 */
export function priceChange(lastPrice, previousClose) {
  const last = toCents(lastPrice);
  const previous = toCents(previousClose);
  if (last === null || previous === null || previous <= 0n) return null;
  const diff = last - previous;
  const sign = diff > 0n ? 1 : diff < 0n ? -1 : 0;
  const absDiff = diff < 0n ? -diff : diff;
  // Persen dalam seperseratus, dibulatkan setengah ke atas: |diff| × 10000 ÷ previous.
  const hundredths = (absDiff * 10000n * 2n + previous) / (previous * 2n);
  const percentText = `${hundredths / 100n},${String(hundredths % 100n).padStart(2, '0')}%`;
  const mark = sign === 1 ? '+' : sign === -1 ? '−' : '';
  return {
    sign,
    absolute: `${mark}${formatPrice(fromCents(absDiff))}`,
    percent: `${mark}${percentText}`,
  };
}

/**
 * Persen yang sudah dihitung server (string 2 desimal) untuk tampilan, mis. "-3.10" → "−3,10%".
 *
 * @param {string|null|undefined} value
 * @returns {{ sign: 1|-1|0, text: string } | null}
 */
export function signedPercent(value) {
  const hundredths = toCents(value);
  if (hundredths === null) return null;
  const sign = hundredths > 0n ? 1 : hundredths < 0n ? -1 : 0;
  const mark = sign === 1 ? '+' : sign === -1 ? '−' : '';
  return { sign, text: `${mark}${formatPrice(fromCents(sign === -1 ? -hundredths : hundredths))}%` };
}

/**
 * Persen bagian terhadap dasar, mis. laba/rugi belum terealisasi ÷ biaya perolehan × 100.
 * Dihitung dengan BigInt; dibulatkan 2 desimal (setengah ke atas) hanya untuk tampilan.
 *
 * @param {string|null} part
 * @param {string|null} base Harus positif.
 * @returns {{ sign: 1|-1|0, text: string } | null} Null bila data tidak lengkap. Contoh text: "+9,52%".
 */
export function percentOf(part, base) {
  const value = toCents(part);
  const whole = toCents(base);
  if (value === null || whole === null || whole <= 0n) return null;
  const sign = value > 0n ? 1 : value < 0n ? -1 : 0;
  const abs = value < 0n ? -value : value;
  const hundredths = (abs * 10000n * 2n + whole) / (whole * 2n);
  const mark = sign === 1 ? '+' : sign === -1 ? '−' : '';
  return { sign, text: `${mark}${hundredths / 100n},${String(hundredths % 100n).padStart(2, '0')}%` };
}

/**
 * Pembagian komposisi untuk bar: tiap nilai uang → bagian per seribu dari jumlah semuanya.
 * Nilai kosong atau negatif dihitung nol. Null bila jumlahnya nol.
 *
 * @param {Array<string|null>} values
 * @returns {number[] | null} Mis. ["1", "3"] → [250, 750].
 */
export function shareOf(values) {
  const cents = values.map((value) => {
    const c = toCents(value);
    return c !== null && c > 0n ? c : 0n;
  });
  const total = cents.reduce((sum, c) => sum + c, 0n);
  if (total === 0n) return null;
  return cents.map((c) => Number((c * 1000n * 2n + total) / (total * 2n)));
}

/**
 * Format Rupiah, mis. "15293822.00" → "Rp15.293.822,00".
 * Dengan `signed`, nilai positif diberi "+" dan negatif "−" (tanda minus, bukan tanda hubung),
 * supaya untung/rugi tidak hanya dibedakan warna (guide §5.3).
 *
 * @param {unknown} value
 * @param {{ signed?: boolean }} [options]
 * @returns {string | null} Null bila tidak sah; pemanggil menampilkan "Belum tersedia".
 */
export function formatRupiah(value, { signed = false } = {}) {
  const parts = parseMoney(value);
  if (!parts) return null;
  const isZero = parts.whole === '0' && parts.cents === '00';
  let sign = '';
  if (parts.negative) sign = '−';
  else if (signed && !isZero) sign = '+';
  return `${sign}Rp${groupThousands(parts.whole)},${parts.cents}`;
}

/** Pengganti angka saat saldo disembunyikan (guard privasi). */
export const HIDDEN_MONEY = 'Rp•••••••';
