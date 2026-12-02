/**
 * Id helpers.
 *
 * Oracle returns NUMBER columns as strings (see db/oracle.js). The API sends ids as JSON numbers,
 * so every id must fit in a JavaScript safe integer (up to 9007199254740991). We check that here
 * instead of silently losing digits.
 */

/** "1001" -> 1001. Returns null for null. Throws if the value is not a safe positive integer. */
export function toId(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number <= 0) throw new Error(`ID_OUT_OF_RANGE: ${value}`);
  return number;
}

/** Like toId, but for counts and quantities that may be zero. */
export function toCount(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) throw new Error(`COUNT_OUT_OF_RANGE: ${value}`);
  return number;
}

/** Oracle NUMBER(1) flags arrive as "0" or "1". */
export const toBoolean = (value) => String(value) === '1';
