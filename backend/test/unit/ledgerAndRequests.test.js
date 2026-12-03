import { assertBalanced, cashInLines, cashOutLines, computeCashView, reversalLines } from '../../src/modules/ledger/ledger.rules.js';
import { isDatabaseUnavailable, isPoolBusy } from '../../src/db/oracleErrors.js';
import { hashRequest, stableStringify } from '../../src/modules/requests/requestHash.js';
import { dbToMinor, minorToBind, positiveMoneyToMinor } from '../../src/shared/money.js';
import { jakartaDayRange } from '../../src/shared/time.js';

describe('journals', () => {
  test('cash in / cash out lines balance', () => {
    expect(() => assertBalanced(cashInLines(500n))).not.toThrow();
    expect(() => assertBalanced(cashOutLines(500n))).not.toThrow();
  });

  test('unbalanced, one-line, zero and bad-side journals are refused', () => {
    expect(() => assertBalanced([{ code: 'SETTLED_CASH', side: 'DEBIT', amountMinor: 5n }, { code: 'SEED_OFFSET', side: 'CREDIT', amountMinor: 4n }])).toThrow('JOURNAL_NOT_BALANCED');
    expect(() => assertBalanced([{ code: 'SETTLED_CASH', side: 'DEBIT', amountMinor: 5n }])).toThrow('JOURNAL_NEEDS_TWO_LINES');
    expect(() => assertBalanced(cashInLines(0n))).toThrow('JOURNAL_LINE_NOT_POSITIVE');
    expect(() => assertBalanced([{ code: 'A', side: 'LEFT', amountMinor: 1n }, { code: 'B', side: 'CREDIT', amountMinor: 1n }])).toThrow('JOURNAL_LINE_BAD_SIDE');
  });

  test('a reversal swaps debit and credit and still balances (LEDGER-02)', () => {
    const reversed = reversalLines(cashInLines(500n));
    expect(reversed).toEqual(cashOutLines(500n).slice().reverse());
    expect(() => assertBalanced(reversed)).not.toThrow();
    expect(() => reversalLines([{ code: 'SETTLED_CASH', side: 'DEBIT', amountMinor: 5n }])).toThrow('JOURNAL_NEEDS_TWO_LINES');
  });
});

describe('database errors', () => {
  test('a full connection pool is "busy", not "down" (OPS-01)', () => {
    expect(isPoolBusy({ code: 'NJS-040' })).toBe(true);
    expect(isPoolBusy({ code: 'NJS-076' })).toBe(true);
    expect(isPoolBusy({ code: 'NJS-503' })).toBe(false);
    expect(isDatabaseUnavailable({ code: 'NJS-503' })).toBe(true);
  });
});

describe('cash view (developer guide 9.1 and 9.3)', () => {
  test('buying power subtracts holds, unpaid buys and pending withdrawals, but not receivables', () => {
    const view = computeCashView({
      settledCashNet: 10_000_000_00n,
      payableNet: -500_000_00n, // an unpaid buy
      receivableNet: 300_000_00n, // a sale not settled yet
      reservedForBuys: 200_000_00n,
      pendingWithdrawals: 100_000_00n,
    });
    expect(view).toEqual({
      settledCash: 10_000_000_00n,
      reservedForBuyOrders: 200_000_00n,
      unsettledBuyPayables: 500_000_00n,
      unsettledSellReceivables: 300_000_00n,
      pendingWithdrawals: 100_000_00n,
      buyingPower: 9_200_000_00n,
      withdrawableCash: 9_200_000_00n,
    });
  });

  test('guide example after the buy filled: buying power 4,992,500.00', () => {
    const view = computeCashView({ settledCashNet: 10_000_000_00n, payableNet: -5_007_500_00n, receivableNet: 0n, reservedForBuys: 0n, pendingWithdrawals: 0n });
    expect(view.buyingPower).toBe(4_992_500_00n);
  });
});

describe('request fingerprint', () => {
  test('key order does not matter; values do', () => {
    expect(stableStringify({ b: 1, a: { d: 2, c: [3, 1] } })).toBe('{"a":{"c":[3,1],"d":2},"b":1}');
    const one = hashRequest({ operation: 'PLACE_ORDER', body: { quantity: 100, limitPrice: '5400.00' } });
    const sameDifferentOrder = hashRequest({ body: { limitPrice: '5400.00', quantity: 100 }, operation: 'PLACE_ORDER' });
    const changed = hashRequest({ operation: 'PLACE_ORDER', body: { quantity: 200, limitPrice: '5400.00' } });
    expect(one).toBe(sameDifferentOrder);
    expect(one).not.toBe(changed);
    expect(one).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('money helpers for SQL', () => {
  test('Oracle sums to sen and sen to binds', () => {
    expect(dbToMinor('540810')).toBe(54081000n);
    expect(dbToMinor(null)).toBe(0n);
    expect(dbToMinor('-.5')).toBe(-50n);
    expect(minorToBind(54081000n)).toBe(54081000);
    expect(() => minorToBind(10n ** 16n)).toThrow('AMOUNT_TOO_LARGE');
    expect(() => positiveMoneyToMinor('0.00')).toThrow('INVALID_MONEY_FORMAT');
  });

  test('a Jakarta business day in UTC', () => {
    const { start, end } = jakartaDayRange(new Date('2026-12-02T18:00:00Z')); // already 3 Dec in Jakarta
    expect([start.toISOString(), end.toISOString()]).toEqual(['2026-12-02T17:00:00.000Z', '2026-12-03T17:00:00.000Z']);
  });
});
