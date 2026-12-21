import test from 'node:test';
import assert from 'node:assert/strict';
import { priceChange, toCents, fromCents, formatPrice, formatInteger } from '../src/utils/money.js';
import { periodRange, jakartaDate, barForDate, chartPoints, priceRange, tickForPrice } from '../src/utils/market.js';
import { formatShortDate } from '../src/utils/datetime.js';

test('priceChange follows (last − prevClose) ÷ prevClose × 100 with BigInt', () => {
  assert.deepEqual(priceChange('5500.00', '5350.00'), { sign: 1, absolute: '+150,00', percent: '+2,80%' });
  assert.deepEqual(priceChange('5425.00', '5475.00'), { sign: -1, absolute: '−50,00', percent: '−0,91%' });
  assert.deepEqual(priceChange('900.00', '900.00'), { sign: 0, absolute: '0,00', percent: '0,00%' });
  assert.equal(priceChange(null, '5000.00'), null);
  assert.equal(priceChange('5000.00', null), null);
  assert.equal(priceChange('5000.00', '0.00'), null);
});

test('cents round-trip and price formatting without cents', () => {
  assert.equal(toCents('5425.50'), 542550n);
  assert.equal(toCents('-0.05'), -5n);
  assert.equal(fromCents(542550n), '5425.50');
  assert.equal(fromCents(-5n), '-0.05');
  assert.equal(formatPrice('4320.00', { cents: false }), '4.320');
  assert.equal(formatPrice('4320.50', { cents: false }), '4.320,50');
  assert.equal(formatInteger(12480), '12.480');
});

test('period ranges use the Jakarta calendar and stay within 366 days', () => {
  const now = Date.parse('2026-12-16T18:00:00Z'); // 01.00 WIB on 17 Dec
  assert.equal(jakartaDate(now), '2026-12-17');
  assert.deepEqual(periodRange('1M', now), { from: '2026-11-18', to: '2026-12-17' });
  const year = periodRange('1Y', now);
  assert.equal(year.from, '2025-12-18');
  const days = (Date.parse(year.to) - Date.parse(year.from)) / 86400000 + 1;
  assert.ok(days <= 366, String(days));
});

const bars = [
  { sessionDate: '2026-12-07', open: null, high: null, low: null, close: null, previousClose: '5400.00' },
  {
    sessionDate: '2026-12-08',
    open: '5400.00',
    high: '5550.00',
    low: '5325.00',
    close: '5475.00',
    previousClose: '5400.00',
  },
  {
    sessionDate: '2026-12-16',
    open: '5525.00',
    high: '5575.00',
    low: '5075.00',
    close: '5425.00',
    previousClose: '5475.00',
  },
];

test('chart skips days without prices; range and today bar from real-shaped bars', () => {
  assert.deepEqual(
    chartPoints(bars).map((p) => p.date),
    ['2026-12-08', '2026-12-16'],
  );
  assert.equal(priceRange(bars), '5.075–5.575');
  assert.equal(priceRange([bars[0]]), null);
  assert.equal(barForDate(bars, '2026-12-16').previousClose, '5475.00');
  assert.equal(barForDate(bars, '2026-12-17'), null);
  assert.equal(formatShortDate('2026-12-08'), '8 Des');
});

test('tick comes from server bands, compared in cents', () => {
  const rules = {
    bands: [
      { below: 200, tick: 1 },
      { below: 500, tick: 2 },
      { below: 2000, tick: 5 },
      { below: 5000, tick: 10 },
      { tick: 25 },
    ],
  };
  assert.equal(tickForPrice(rules, '199.00'), 1);
  assert.equal(tickForPrice(rules, '200.00'), 2);
  assert.equal(tickForPrice(rules, '4999.99'), 10);
  assert.equal(tickForPrice(rules, '5425.00'), 25);
  assert.equal(tickForPrice(undefined, '5425.00'), null);
});
