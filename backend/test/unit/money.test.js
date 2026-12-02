import { minorToMoney, moneyToMinor, normalizeDecimal } from '../../src/shared/money.js';

describe('moneyToMinor / minorToMoney', () => {
  test('round-trips canonical values exactly', () => {
    for (const value of ['0.00', '0.01', '5000.00', '5007500.00', '-484250.75', '9999999999999.99']) {
      expect(minorToMoney(moneyToMinor(value))).toBe(value);
    }
  });

  test('keeps exact sums where floating point would not', () => {
    expect(minorToMoney(moneyToMinor('0.10') + moneyToMinor('0.20'))).toBe('0.30');
  });

  test.each(['5000', '5000.0', '5000.000', '1e3', ' 5000.00', '05000.00', '', null, 5000])('rejects %p', (value) => {
    expect(() => moneyToMinor(value)).toThrow('INVALID_MONEY_FORMAT');
  });

  test('minorToMoney only accepts BigInt', () => {
    expect(() => minorToMoney(500)).toThrow('EXPECTED_BIGINT');
  });
});

describe('normalizeDecimal (Oracle NUMBER strings)', () => {
  test.each([
    ['.3', '0.30'],
    ['5300', '5300.00'],
    ['-1.5', '-1.50'],
    ['0', '0.00'],
    ['007.10', '7.10'],
    ['12.500', '12.50'],
    ['-0', '0.00'],
  ])('%p -> %p', (input, expected) => {
    expect(normalizeDecimal(input)).toBe(expected);
  });

  test('null stays null', () => {
    expect(normalizeDecimal(null)).toBeNull();
  });

  test('refuses to drop significant digits', () => {
    expect(() => normalizeDecimal('1.005')).toThrow('DECIMAL_TOO_PRECISE');
  });

  test('refuses non-numbers', () => {
    expect(() => normalizeDecimal('abc')).toThrow('INVALID_DECIMAL');
    expect(() => normalizeDecimal('.')).toThrow('INVALID_DECIMAL');
  });
});
