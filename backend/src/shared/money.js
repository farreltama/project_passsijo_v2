/**
 * Exact money helpers.
 *
 * Money is never stored in a JavaScript `Number`, because floating point cannot hold every decimal
 * exactly (0.1 + 0.2 !== 0.3). Instead:
 * - On the API, money is a string with exactly two decimals, for example "5000.00".
 * - For arithmetic, money is converted to whole sen (minor units) in a BigInt: "5000.00" -> 500000n.
 * - Oracle returns NUMBER values as strings (see db/oracle.js), which `normalizeDecimal` cleans up.
 */

const CANONICAL_MONEY = /^-?(0|[1-9]\d*)\.\d{2}$/;

/** "5000.25" -> 500025n. Only accepts the canonical API format. */
export function moneyToMinor(value) {
  if (typeof value !== 'string' || !CANONICAL_MONEY.test(value)) {
    throw new Error('INVALID_MONEY_FORMAT');
  }
  const negative = value.startsWith('-');
  const [whole, fraction] = (negative ? value.slice(1) : value).split('.');
  const units = BigInt(whole) * 100n + BigInt(fraction);
  return negative ? -units : units;
}

/** 500025n -> "5000.25". */
export function minorToMoney(units) {
  if (typeof units !== 'bigint') throw new Error('EXPECTED_BIGINT');
  const negative = units < 0n;
  const magnitude = negative ? -units : units;
  return `${negative ? '-' : ''}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, '0')}`;
}

const ORACLE_DECIMAL = /^(-)?(\d*)(?:\.(\d*))?$/;

/**
 * Turns an Oracle decimal string into a fixed number of decimals, without floating point.
 * Examples: ".3" -> "0.30", "5300" -> "5300.00", "-1.5" -> "-1.50".
 * Returns null for null. Throws if the value would lose digits.
 */
export function normalizeDecimal(value, decimals = 2) {
  if (value === null || value === undefined) return null;
  const match = ORACLE_DECIMAL.exec(String(value).trim());
  if (!match || (match[2] === '' && (match[3] ?? '') === '')) throw new Error(`INVALID_DECIMAL: ${value}`);
  const [, sign = '', wholeText, fractionText = ''] = match;
  if (fractionText.length > decimals && /[1-9]/.test(fractionText.slice(decimals))) {
    throw new Error(`DECIMAL_TOO_PRECISE: ${value}`);
  }
  const whole = (wholeText.replace(/^0+(?=\d)/, '') || '0');
  const fraction = fractionText.slice(0, decimals).padEnd(decimals, '0');
  const isZero = /^0+$/.test(whole + fraction);
  return `${sign && !isZero ? '-' : ''}${whole}${decimals > 0 ? `.${fraction}` : ''}`;
}
