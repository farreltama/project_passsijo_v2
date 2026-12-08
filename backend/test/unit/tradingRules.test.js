import {
  buyReservation,
  chooseTargetSession,
  feeBreakdown,
  isOnPriceStep,
  maxBuyQuantity,
  priceLimits,
  tickFor,
  toFraction,
} from '../../src/modules/trading/trading.rules.js';
import { minorToMoney, moneyToMinor } from '../../src/shared/money.js';

// Same JSON as the seeded instrument rules.
const STEPS = { bands: [{ below: 200, tick: 1 }, { below: 500, tick: 2 }, { below: 2000, tick: 5 }, { below: 5000, tick: 10 }, { tick: 25 }] };
const LIMITS = { bands: [{ below: 200, pct: 35 }, { below: 5000, pct: 25 }, { pct: 20 }] };
const BUY_FEES = { BROKER: 0.0012, EXCHANGE: 0.0003 };
const SELL_FEES = { BROKER: 0.0012, EXCHANGE: 0.0003, TAX: 0.001 };
const m = moneyToMinor;

describe('price steps', () => {
  test.each([
    ['150.00', '1.00'],
    ['499.00', '2.00'],
    ['1385.00', '5.00'],
    ['4990.00', '10.00'],
    ['5000.00', '25.00'],
    ['5400.00', '25.00'],
  ])('tick at %s is %s', (price, tick) => {
    expect(minorToMoney(tickFor(m(price), STEPS))).toBe(tick);
  });

  test('valid and invalid prices', () => {
    expect(isOnPriceStep(m('5400.00'), STEPS)).toBe(true);
    expect(isOnPriceStep(m('5410.00'), STEPS)).toBe(false);
    expect(isOnPriceStep(m('1385.00'), STEPS)).toBe(true);
    expect(isOnPriceStep(m('1385.50'), STEPS)).toBe(false); // cents are never a valid step
  });
});

describe('daily price limits', () => {
  test('reference 5,400 -> 20% band, rounded inward to valid steps', () => {
    const { lowerMinor, upperMinor } = priceLimits({ referenceMinor: m('5400.00'), method: 'TABLE_BY_PRICE_BAND', parameters: LIMITS, stepRules: STEPS });
    expect(minorToMoney(lowerMinor)).toBe('4320.00');
    expect(minorToMoney(upperMinor)).toBe('6475.00'); // 6,480 rounded down to a 25 step
  });

  test('reference 1,385 -> 25% band', () => {
    const { lowerMinor, upperMinor } = priceLimits({ referenceMinor: m('1385.00'), method: 'TABLE_BY_PRICE_BAND', parameters: LIMITS, stepRules: STEPS });
    expect(minorToMoney(lowerMinor)).toBe('1040.00'); // 1,038.75 rounded up to a 5 step
    expect(minorToMoney(upperMinor)).toBe('1730.00'); // 1,731.25 rounded down
  });

  test('PERCENT_OF_REFERENCE with one fixed percentage', () => {
    const { lowerMinor, upperMinor } = priceLimits({ referenceMinor: m('1000.00'), method: 'PERCENT_OF_REFERENCE', parameters: { pct: 7.5 }, stepRules: STEPS });
    expect([minorToMoney(lowerMinor), minorToMoney(upperMinor)]).toEqual(['925.00', '1075.00']);
  });
});

describe('fees and reservations', () => {
  test('buy 100 x 5,400: 648.00 broker + 162.00 exchange = 540,810.00 reserved', () => {
    const value = buyReservation({ quantity: 100, limitPriceMinor: m('5400.00'), buyRates: BUY_FEES });
    expect(value.fees.map((f) => [f.code, minorToMoney(f.amountMinor)])).toEqual([['BROKER', '648.00'], ['EXCHANGE', '162.00']]);
    expect(minorToMoney(value.reservedMinor)).toBe('540810.00');
  });

  test('the guide example: buy 1,000 x 5,000 at 0.15% reserves 5,007,500.00', () => {
    expect(minorToMoney(buyReservation({ quantity: 1000, limitPriceMinor: m('5000.00'), buyRates: BUY_FEES }).reservedMinor)).toBe('5007500.00');
  });

  test('sell fees include the 0.1% tax and round half up to the sen', () => {
    const fees = feeBreakdown(m('1234.50'), SELL_FEES).map((f) => minorToMoney(f.amountMinor));
    expect(fees).toEqual(['1.48', '0.37', '1.23']); // 1.4814, 0.37035, 1.2345
  });

  test('a fee minimum and cap apply to each fill and say which one applied (TRADE-12)', () => {
    const rates = { BROKER: { rate: 0.0012, min: 10000 }, EXCHANGE: { rate: '0.0003', max: '100.50' } };
    // 540,000.00: broker 648.00 is below the 10,000 minimum; exchange 162.00 is above the 100.50 cap.
    expect(feeBreakdown(m('540000.00'), rates).map((f) => [f.code, minorToMoney(f.amountMinor), f.rate, f.limit])).toEqual([
      ['BROKER', '10000.00', '0.0012', 'MIN'],
      ['EXCHANGE', '100.50', '0.0003', 'MAX'],
    ]);
    // 100,000,000.00: broker 120,000.00 is above the minimum, so the plain rate applies.
    expect(feeBreakdown(m('100000000.00'), rates)[0]).toMatchObject({ amountMinor: m('120000.00'), limit: null });
  });

  test('two partial fills each pay the minimum, more than one fill of the same total', () => {
    const rates = { BROKER: { rate: 0.0012, min: 10000 } };
    const sumOf = (fees) => fees.reduce((total, f) => total + f.amountMinor, 0n);
    const oneFill = sumOf(feeBreakdown(m('540000.00'), rates));
    const twoFills = sumOf(feeBreakdown(m('270000.00'), rates)) + sumOf(feeBreakdown(m('270000.00'), rates));
    expect(minorToMoney(oneFill)).toBe('10000.00');
    expect(minorToMoney(twoFills)).toBe('20000.00'); // this is why every fill re-checks the cash
  });

  test('bad fee rules are refused', () => {
    expect(() => feeBreakdown(m('100.00'), { BROKER: { rate: 0.001, min: 500, max: 100 } })).toThrow('MIN_ABOVE_MAX');
    expect(() => feeBreakdown(m('100.00'), { BROKER: { rate: 0.001, min: '0.001' } })).toThrow('BAD_RULE_AMOUNT');
  });

  test('a plain-rate schedule still gives the same numbers as before', () => {
    expect(feeBreakdown(m('540000.00'), BUY_FEES).map((f) => [f.code, minorToMoney(f.amountMinor), f.limit])).toEqual([
      ['BROKER', '648.00', null],
      ['EXCHANGE', '162.00', null],
    ]);
  });

  test('rates must be plain decimals', () => {
    expect(toFraction('0.0012')).toEqual({ numerator: 12n, denominator: 10000n });
    expect(() => toFraction(1e-7)).toThrow('BAD_RULE_NUMBER');
  });
});

describe('choosing the session of a new order', () => {
  // 2026-12-02 (Wednesday) with the generated phases, times in UTC (WIB - 7).
  const today = { sessionId: 1, sessionDate: '2026-12-02', opensAt: '2026-12-02T02:00:00.000Z', closesAt: '2026-12-02T09:00:00.000Z' };
  const next = { sessionId: 2, sessionDate: '2026-12-03', opensAt: '2026-12-03T02:00:00.000Z', closesAt: '2026-12-03T09:00:00.000Z' };
  const phase = (code, start, end, acceptsOrders) => ({ phaseCode: code, startsAt: `2026-12-02T${start}:00.000Z`, endsAt: `2026-12-02T${end}:00.000Z`, acceptsOrders });
  const todayPhases = [
    phase('PRE_OPENING', '01:45', '02:00', true),
    phase('SESSION_1', '02:00', '05:00', true),
    phase('BREAK', '05:00', '06:30', true),
    phase('SESSION_2', '06:30', '08:50', true),
    phase('PRE_CLOSING', '08:50', '09:00', true),
    phase('POST_TRADING', '09:00', '09:15', false),
  ];
  const at = (time) => chooseTargetSession({ now: new Date(`2026-12-02T${time}:00.000Z`), today, todayPhases, next });

  test('during the session -> today, PENDING_ACK', () => {
    expect(at('03:00')).toEqual({ session: today, status: 'PENDING_ACK' });
    expect(at('05:30')).toEqual({ session: today, status: 'PENDING_ACK' }); // lunch break still accepts orders
  });

  test('before the open -> today, QUEUED', () => {
    expect(at('00:30')).toEqual({ session: today, status: 'QUEUED' });
  });

  test('after the close -> next trading day, QUEUED', () => {
    expect(at('09:05')).toEqual({ session: next, status: 'QUEUED' });
    expect(at('12:00')).toEqual({ session: next, status: 'QUEUED' });
  });

  test('a holiday -> next trading day; no calendar at all -> null', () => {
    const holiday = { ...today, opensAt: null, closesAt: null };
    expect(chooseTargetSession({ now: new Date('2026-12-02T03:00:00Z'), today: holiday, todayPhases: [], next })).toEqual({ session: next, status: 'QUEUED' });
    expect(chooseTargetSession({ now: new Date('2026-12-02T12:00:00Z'), today, todayPhases, next: null })).toBeNull();
  });
});

describe('largest affordable buy (order preview)', () => {
  const base = { limitPriceMinor: m('5000.00'), lotSize: 100, buyRates: BUY_FEES };

  test('the hold of the answer fits and one more lot does not', () => {
    // 100,000,000 / (5,000 x 100 x 1.0015) = 199.7 lots -> 199 lots
    const quantity = maxBuyQuantity({ ...base, buyingPowerMinor: m('100000000.00') });
    expect(quantity).toBe(19900);
    expect(buyReservation({ ...base, quantity }).reservedMinor <= m('100000000.00')).toBe(true);
    expect(buyReservation({ ...base, quantity: quantity + 100 }).reservedMinor > m('100000000.00')).toBe(true);
  });

  test('exact fit, not enough for one lot, and no buying power', () => {
    expect(maxBuyQuantity({ ...base, buyingPowerMinor: m('500750.00') })).toBe(100); // 500,000 + 750 fees
    expect(maxBuyQuantity({ ...base, buyingPowerMinor: m('500749.99') })).toBe(0);
    expect(maxBuyQuantity({ ...base, buyingPowerMinor: 0n })).toBe(0);
  });

  test('a fee minimum and the maximum order value are respected', () => {
    const rates = { BROKER: { rate: 0.0012, min: 10000 } };
    // one lot: 500,000 + 10,000 minimum fee = 510,000
    expect(maxBuyQuantity({ ...base, buyRates: rates, buyingPowerMinor: m('509999.99') })).toBe(0);
    expect(maxBuyQuantity({ ...base, buyRates: rates, buyingPowerMinor: m('510000.00') })).toBe(100);
    expect(maxBuyQuantity({ ...base, buyingPowerMinor: m('100000000.00'), maxOrderValueMinor: m('2000000.00') })).toBe(400);
  });
});
