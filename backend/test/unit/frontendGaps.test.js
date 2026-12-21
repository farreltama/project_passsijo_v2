/**
 * Rules added for the data the web app shows (frontend docs/backend-dependencies.md section 9):
 * index levels, fill totals, the simple return, order tabs and deleted posts.
 */
import { authorCanEdit, canView, PROFILE_COVERS } from '../../src/modules/community/community.rules.js';
import { planDecision } from '../../src/modules/moderation/moderation.rules.js';
import { simpleReturnPercent } from '../../src/modules/portfolio/valuation.rules.js';
import { indexLevels } from '../../src/modules/simulator/indexLevels.rules.js';
import { ORDER_GROUPS, summarizeFills } from '../../src/modules/trading/trading.rules.js';
import { moneyToMinor } from '../../src/shared/money.js';

describe('index levels (value-weighted, chained from the previous close)', () => {
  const member = (indexShares, previousClose, open, close) => ({ indexShares, previousClose, open, close });

  test('the level moves with the weighted value of its members', () => {
    // before: 100*10 + 200*5 = 2000; now: 110*10 + 200*5 = 2100 -> +5%
    const levels = indexLevels({ baseLevel: 1000, members: [member(10, '100.00', '100.00', '110.00'), member(5, '200.00', '200.00', '200.00')] });
    expect(levels).toEqual({ open: 1000, close: 1050 });
  });

  test('a member without a price that day counts as unchanged', () => {
    const levels = indexLevels({ baseLevel: 500, members: [member(10, '100.00', null, null), member(10, '100.00', '90.00', '120.00')] });
    expect(levels).toEqual({ open: 475, close: 550 });
  });

  test('levels keep four decimals', () => {
    const levels = indexLevels({ baseLevel: 1234.5678, members: [member(3, '300.00', '301.00', '299.00')] });
    expect(levels.open).toBe(1238.6830);
    expect(levels.close).toBe(1230.4526);
  });

  test('null when no member has anything to compare with', () => {
    expect(indexLevels({ baseLevel: 1000, members: [] })).toBeNull();
    expect(indexLevels({ baseLevel: 1000, members: [member(10, null, null, null)] })).toBeNull();
  });
});

describe('fill totals of an order', () => {
  const fills = [
    { quantity: 100, value: '505000.00', fees: '757.50' },
    { quantity: 200, value: '1012000.00', fees: '1518.00' },
  ];

  test('BUY: average price, value, fees and what the fills cost', () => {
    expect(summarizeFills('BUY', fills)).toEqual({
      filledQuantity: 300,
      averagePrice: '5056.67',
      filledValue: '1517000.00',
      fees: '2275.50',
      netAmount: '1519275.50',
    });
  });

  test('SELL: what the fills paid out after fees', () => {
    expect(summarizeFills('SELL', fills).netAmount).toBe('1514724.50');
  });

  test('no fills yet', () => {
    expect(summarizeFills('BUY', [])).toEqual({ filledQuantity: 0, averagePrice: null, filledValue: '0.00', fees: '0.00', netAmount: '0.00' });
  });
});

describe('simple return (RET-SIMPLE-1)', () => {
  const r = (pl, contributions) => simpleReturnPercent(pl === null ? null : moneyToMinor(pl), moneyToMinor(contributions));

  test.each([
    ['5000000.00', '100000000.00', '5.00'],
    ['-1100000.00', '100000000.00', '-1.10'],
    ['333.33', '100000.00', '0.33'],
    ['-333.33', '100000.00', '-0.33'],
    ['0.00', '100000000.00', '0.00'],
    ['12345.00', '99960.00', '12.35'],
  ])('%s on %s = %s%%', (pl, contributions, expected) => {
    expect(r(pl, contributions)).toBe(expected);
  });

  test('null while the valuation is incomplete or nothing was paid in', () => {
    expect(r(null, '100000000.00')).toBeNull();
    expect(r('10.00', '0.00')).toBeNull();
  });
});

describe('order tabs', () => {
  test('OPEN holds UNKNOWN (an order whose outcome is not known yet is not finished)', () => {
    expect(ORDER_GROUPS.OPEN).toEqual(expect.arrayContaining(['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'UNKNOWN']));
    expect(ORDER_GROUPS.FINISHED).toEqual(['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED']);
    expect(ORDER_GROUPS.OPEN.filter((status) => ORDER_GROUPS.FINISHED.includes(status))).toEqual([]);
  });
});

describe('deleted posts', () => {
  test('nobody sees a deleted post, the author included, and it cannot be edited', () => {
    expect(canView({ status: 'DELETED', authorProfileId: 7 }, 7)).toBe(false);
    expect(canView({ status: 'DELETED', authorProfileId: 7 }, 8)).toBe(false);
    expect(canView({ status: 'HIDDEN', authorProfileId: 7 }, 7)).toBe(true);
    expect(authorCanEdit('DELETED')).toBe(false);
  });

  test('moderation leaves the status of a deleted post alone, but warnings and restrictions still apply', () => {
    const plan = (action) => planDecision({ action, postStatus: 'DELETED', isCurrentRevision: true });
    expect(plan('KEEP')).toEqual({ problem: null, newStatus: null, reportStatus: 'DISMISSED', outcome: null });
    expect(plan('HIDE')).toEqual({ problem: null, newStatus: null, reportStatus: 'RESOLVED', outcome: null });
    expect(plan('REMOVE')).toEqual({ problem: null, newStatus: null, reportStatus: 'RESOLVED', outcome: null });
    expect(plan('WARN').outcome).toBe('WARNED');
    expect(plan('RESTRICT').outcome).toBe('RESTRICTED');
  });

  test('the profile covers match the app illustrations', () => {
    expect(PROFILE_COVERS).toEqual(['portofolio', 'beranda', 'pasar', 'order']);
  });
});
