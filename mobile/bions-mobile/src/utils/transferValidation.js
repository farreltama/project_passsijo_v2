/**
 * Validasi isian dana virtual (frame I17). Hanya UX: server yang menentukan (batas harian tambah dana
 * tidak ada di API, jadi hanya terlihat dari penolakan TOP_UP_LIMIT_REACHED). Semua uang BigInt sen.
 */
import { fromCents, toCents } from './money';

/** Maksimal 12 digit rupiah (di bawah Rp1 triliun). */
export const AMOUNT_MAX_DIGITS = 12;

/** Pilihan cepat (frame I17): Rp1 juta, Rp5 juta, Rp10 juta, sebagai digit rupiah. */
export const QUICK_AMOUNTS = ['1000000', '5000000', '10000000'];

/**
 * Periksa jumlah transfer.
 *
 * @param {{ direction: 'TOP_UP'|'WITHDRAW', amountDigits: string, withdrawableCash?: string|null }} input
 *   amountDigits: rupiah tanpa sen, hanya angka. withdrawableCash dari GET /cash; null = belum dimuat (dicek server).
 * @returns {{ amount: string|null, issue: { code: string, available?: string } | null, isValid: boolean }}
 *   amount: string uang server, mis. "1000000.00".
 */
export function checkTransfer({ direction, amountDigits, withdrawableCash = null }) {
  if (!amountDigits) return { amount: null, issue: { code: 'AMOUNT_REQUIRED' }, isValid: false };
  const cents = BigInt(amountDigits) * 100n;
  if (cents <= 0n) return { amount: null, issue: { code: 'AMOUNT_ZERO' }, isValid: false };
  const amount = fromCents(cents);
  if (direction === 'WITHDRAW') {
    const available = toCents(withdrawableCash);
    if (available !== null && cents > available) {
      return { amount, issue: { code: 'INSUFFICIENT_FUNDS', available: withdrawableCash }, isValid: false };
    }
  }
  return { amount, issue: null, isValid: true };
}

/**
 * Kas sesudah transfer, untuk tampilan "Setelah tambah/tarik dana". Null bila data tidak lengkap.
 *
 * @param {string|null|undefined} settledCash
 * @param {string|null} amount
 * @param {'TOP_UP'|'WITHDRAW'} direction
 * @returns {string|null}
 */
export function cashAfter(settledCash, amount, direction) {
  const before = toCents(settledCash);
  const change = toCents(amount);
  if (before === null || change === null) return null;
  return fromCents(direction === 'TOP_UP' ? before + change : before - change);
}
