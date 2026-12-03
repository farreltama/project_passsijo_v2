/**
 * Portfolio valuation (developer guide 9.3 and 9.9, acceptance case VALUE-01).
 * The ledger numbers below are the balances the journals of the guide's worked example produce.
 */
import { computeValuation } from '../../src/modules/portfolio/valuation.rules.js';
import { minorToMoney, moneyToMinor } from '../../src/shared/money.js';

const m = moneyToMinor;
const money = (value) => (value === null ? null : minorToMoney(value));

/** Ledger balances as debits minus credits, written in rupiah for readability. */
function ledger({ settled = '0.00', receivable = '0.00', payable = '0.00', cost = '0.00', realized = '0.00', funding = '0.00' }) {
  return {
    settledCashNet: m(settled),
    receivableNet: m(receivable),
    payableNet: -m(payable), // a debt is a credit balance
    investmentCostNet: m(cost),
    realizedPnlNet: -m(realized), // a profit is a credit balance
    seedOffsetNet: -m(funding), // money paid in is a credit balance
  };
}

const bnsa = (quantity, cost, price, extra = {}) => ({
  instrumentId: 1,
  totalQuantity: quantity,
  costBasisMinor: m(cost),
  priceMinor: price === null ? null : m(price),
  ...extra,
});

function summary(result) {
  return {
    equity: money(result.totalEquity),
    contributions: money(result.netContributions),
    netPnl: money(result.netProfitLoss),
    realized: money(result.realizedProfitLoss),
    unrealized: money(result.unrealizedProfitLoss),
  };
}

describe("the guide's worked example (buy 1,000 at 5,000, sell at 5,500, 0.15% fees)", () => {
  test('seed: everything is paid-in money, no profit', () => {
    const result = computeValuation({ ledger: ledger({ settled: '10000000.00', funding: '10000000.00' }), holdings: [] });
    expect(summary(result)).toEqual({ equity: '10000000.00', contributions: '10000000.00', netPnl: '0.00', realized: '0.00', unrealized: '0.00' });
  });

  test('buy filled, not settled: the payable is subtracted once and the fee shows as unrealized loss', () => {
    const result = computeValuation({
      ledger: ledger({ settled: '10000000.00', payable: '5007500.00', cost: '5007500.00', funding: '10000000.00' }),
      holdings: [bnsa(1000, '5007500.00', '5000.00')],
    });
    expect(summary(result)).toEqual({ equity: '9992500.00', contributions: '10000000.00', netPnl: '-7500.00', realized: '0.00', unrealized: '-7500.00' });
    expect(money(result.holdings[0].marketValueMinor)).toBe('5000000.00');
  });

  test('buy settled: same equity, the cash simply paid the payable', () => {
    const result = computeValuation({
      ledger: ledger({ settled: '4992500.00', cost: '5007500.00', funding: '10000000.00' }),
      holdings: [bnsa(1000, '5007500.00', '5000.00')],
    });
    expect(summary(result).equity).toBe('9992500.00');
  });

  test('sell filled, not settled: the receivable counts once and the shares are gone', () => {
    const result = computeValuation({
      ledger: ledger({ settled: '4992500.00', receivable: '5491750.00', realized: '484250.00', funding: '10000000.00' }),
      holdings: [bnsa(0, '0.00', '5500.00')],
    });
    expect(summary(result)).toEqual({ equity: '10484250.00', contributions: '10000000.00', netPnl: '484250.00', realized: '484250.00', unrealized: '0.00' });
    expect(result.holdings).toHaveLength(0); // a sold-out position is not a holding
  });

  test('sell settled: 10,484,250.00 equity and 484,250.00 net profit, as in the guide', () => {
    const result = computeValuation({ ledger: ledger({ settled: '10484250.00', realized: '484250.00', funding: '10000000.00' }), holdings: [] });
    expect(summary(result)).toEqual({ equity: '10484250.00', contributions: '10000000.00', netPnl: '484250.00', realized: '484250.00', unrealized: '0.00' });
  });
});

describe('VALUE-01 rules', () => {
  test('a loss: sell at 4,500 gives -514,250.00 realized', () => {
    // proceeds 4,500,000 - 6,750 fee = 4,493,250; cost 5,007,500
    const result = computeValuation({ ledger: ledger({ settled: '4992500.00', receivable: '4493250.00', realized: '-514250.00', funding: '10000000.00' }), holdings: [] });
    expect(summary(result)).toEqual({ equity: '9485750.00', contributions: '10000000.00', netPnl: '-514250.00', realized: '-514250.00', unrealized: '0.00' });
  });

  test('a top-up and a withdrawal are not profit', () => {
    // +5,000,000 top-up, -2,000,000 withdrawal on top of the seed: equity and contributions move together.
    const result = computeValuation({ ledger: ledger({ settled: '13000000.00', funding: '13000000.00' }), holdings: [] });
    expect(summary(result)).toMatchObject({ equity: '13000000.00', contributions: '13000000.00', netPnl: '0.00' });
  });

  test('a missing price makes the valuation incomplete instead of a made-up loss', () => {
    const result = computeValuation({
      ledger: ledger({ settled: '4992500.00', cost: '5007500.00', funding: '10000000.00' }),
      holdings: [bnsa(1000, '5007500.00', null)],
    });
    expect(result).toMatchObject({ valuationComplete: false, missingPriceInstrumentIds: [1], marketValue: null, totalEquity: null, netProfitLoss: null, unrealizedProfitLoss: null });
    expect(money(result.realizedProfitLoss)).toBe('0.00'); // what is already realized stays known
  });

  test('an old price is still used, but the valuation says it is stale', () => {
    const result = computeValuation({
      ledger: ledger({ settled: '4992500.00', cost: '5007500.00', funding: '10000000.00' }),
      holdings: [bnsa(1000, '5007500.00', '5100.00', { isStale: true })],
    });
    expect(result).toMatchObject({ valuationComplete: true, valuationStale: true });
    expect(summary(result).unrealized).toBe('92500.00');
  });

  test('realized + unrealized always equals net profit/loss (two stocks, partly sold)', () => {
    // Books after: seed 10,000,000; bought BNSA for 5,007,500 (settled) and PNGN for 1,001,500 (unsettled);
    // sold half of BNSA (cost 2,503,750) for 2,745,875 net, not settled yet.
    const books = ledger({
      settled: '4992500.00',
      receivable: '2745875.00',
      payable: '1001500.00',
      cost: '3505250.00', // 2,503,750 BNSA left + 1,001,500 PNGN
      realized: '242125.00',
      funding: '10000000.00',
    });
    const result = computeValuation({
      ledger: books,
      holdings: [bnsa(500, '2503750.00', '5450.00'), { instrumentId: 2, totalQuantity: 1000, costBasisMinor: m('1001500.00'), priceMinor: m('990.00') }],
    });
    expect(result.netProfitLoss).toBe(result.realizedProfitLoss + result.unrealizedProfitLoss);
    // market value 500 x 5,450 + 1,000 x 990 = 3,715,000; unrealized 3,715,000 - 3,505,250 = 209,750
    expect(summary(result)).toEqual({ equity: '10451875.00', contributions: '10000000.00', netPnl: '451875.00', realized: '242125.00', unrealized: '209750.00' });
  });
});
