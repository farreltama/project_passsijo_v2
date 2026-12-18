// Shared implementation from BIONS web guide, section 11.2.
export function moneyToMinor(value) {
  if (typeof value !== 'string' || !/^-?(0|[1-9]\d*)\.\d{2}$/.test(value)) {
    throw new Error('INVALID_MONEY');
  }
  const negative = value.startsWith('-');
  const [whole, fraction] = (negative ? value.slice(1) : value).split('.');
  if (whole === undefined || fraction === undefined) throw new Error('INVALID_MONEY');
  const units = BigInt(whole) * 100n + BigInt(fraction);
  return negative ? -units : units;
}

export function minorToMoney(value) {
  if (typeof value !== 'bigint') throw new Error('EXPECTED_BIGINT');
  const negative = value < 0n;
  const magnitude = negative ? -value : value;
  return `${negative ? '-' : ''}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, '0')}`;
}

export function formatIDR(value) {
  const units = moneyToMinor(value);
  const negative = units < 0n;
  const magnitude = negative ? -units : units;
  const whole = (magnitude / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const fraction = String(magnitude % 100n).padStart(2, '0');
  return `${negative ? '-' : ''}Rp ${whole},${fraction}`;
}
