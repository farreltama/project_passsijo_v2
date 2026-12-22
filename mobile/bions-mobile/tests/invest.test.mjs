import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.EXPO_PUBLIC_API_BASE_URL = 'http://api.test';
const { useAuthStore } = await import('../src/store/useAuthStore.js');
const orders = await import('../src/utils/orders.js');
const dt = await import('../src/utils/datetime.js');
const { submitCancel, confirmCancel } = await import('../src/services/orderCancel.js');
const { errorMessage } = await import('../src/utils/errors.js');
const { texts } = await import('../src/utils/texts.js');

const realFetch = globalThis.fetch;
const respond = (status, body) => new Response(JSON.stringify(body), { status });
let calls;
beforeEach(() => {
  calls = [];
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok', user: { userId: 1 } });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});
function fakeFetch(handler) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init.method, key: init.headers['Idempotency-Key'], body: init.body });
    return handler(String(url), init, calls.length);
  };
}

test('fillProgress: lots, remaining, percent (frame I13: 2 dari 8, 25%)', () => {
  assert.deepEqual(orders.fillProgress(800, 200, 100), { filledLots: 2, totalLots: 8, remainingLots: 6, percent: 25 });
  assert.deepEqual(orders.fillProgress(300, 0, 100), { filledLots: 0, totalLots: 3, remainingLots: 3, percent: 0 });
  assert.equal(orders.fillProgress(300, 100, 100).percent, 33);
  assert.equal(orders.fillProgress(0, 0).percent, 0);
  assert.equal(orders.fillProgress(100, 500, 100).filledLots, 1, 'filled never above quantity');
});

test('averageFillPrice: BigInt, rounded to the cent, null without fills', () => {
  assert.equal(orders.averageFillPrice('1100000.00', 200), '5500.00');
  assert.equal(orders.averageFillPrice('1000.00', 3), '333.33');
  assert.equal(orders.averageFillPrice('2000.00', 3), '666.67');
  assert.equal(orders.averageFillPrice('0.00', 0), null);
  assert.equal(orders.averageFillPrice(undefined, 100), null);
});

test('canCancel: open statuses only, never UNKNOWN or finished', () => {
  for (const s of ['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED'])
    assert.equal(orders.canCancel({ status: s }), true, s);
  for (const s of ['UNKNOWN', 'FILLED', 'CANCELED', 'REJECTED', 'EXPIRED'])
    assert.equal(orders.canCancel({ status: s }), false, s);
  assert.equal(orders.canCancel(null), false);
});

test('filterOrders: Semua / Terbuka / Selesai', () => {
  const list = ['QUEUED', 'FILLED', 'PARTIALLY_FILLED', 'REJECTED', 'UNKNOWN'].map((status, orderId) => ({
    orderId,
    status,
  }));
  assert.equal(orders.filterOrders(list, 'all').length, 5);
  assert.deepEqual(
    orders.filterOrders(list, 'open').map((o) => o.status),
    ['QUEUED', 'PARTIALLY_FILLED', 'UNKNOWN'],
  );
  assert.deepEqual(
    orders.filterOrders(list, 'done').map((o) => o.status),
    ['FILLED', 'REJECTED'],
  );
  assert.deepEqual(orders.filterOrders(undefined, 'open'), []);
});

test('orderTimeline: fills replace FILL events, newest first, unknown types kept', () => {
  const items = orders.orderTimeline({
    events: [
      { sequenceNo: 1, eventType: 'SUBMITTED', occurredAt: '2026-12-10T07:06:02Z', reasonCode: null },
      { sequenceNo: 2, eventType: 'ACK', occurredAt: '2026-12-10T07:06:03Z', reasonCode: null },
      { sequenceNo: 3, eventType: 'FILL', occurredAt: '2026-12-10T07:07:40Z', reasonCode: null },
      { sequenceNo: 4, eventType: 'SOMETHING_NEW', occurredAt: '2026-12-10T07:08:00Z', reasonCode: null },
    ],
    fills: [{ fillId: 9, quantity: 200, price: '5500.00', executedAt: '2026-12-10T07:07:40Z' }],
  });
  assert.deepEqual(
    items.map((i) => i.kind),
    ['other', 'fill', 'ack', 'submitted'],
  );
  assert.equal(items[1].quantity, 200);
  assert.equal(orders.orderTimeline(null).length, 0);
});

test('fillSettlementState', () => {
  assert.equal(orders.fillSettlementState({ settlement: { status: 'SETTLED' } }), 'settled');
  assert.equal(orders.fillSettlementState({ settlement: { status: 'PENDING' } }), 'pending');
  assert.equal(orders.fillSettlementState({ settlement: null }), 'unknown');
});

test('datetime: formatDateWib and formatWhenWib (today vs other day, WIB)', () => {
  assert.equal(dt.formatDateWib('2026-12-03T01:00:00Z'), '3 Des 2026');
  assert.equal(dt.formatDateWib('2026-12-02T18:00:00Z'), '3 Des 2026', '01.00 WIB is already the next day');
  const now = Date.parse('2026-12-17T08:00:00Z');
  assert.equal(dt.formatWhenWib('2026-12-17T07:06:00Z', texts.todayAt, now), 'Hari ini, 14.06 WIB');
  assert.equal(dt.formatWhenWib('2026-12-01T02:15:00Z', texts.todayAt, now), '1 Des 2026, 09.15 WIB');
  assert.equal(dt.formatWhenWib('bad', texts.todayAt, now), '');
});

test('errors: cancel codes have calm Indonesian messages', () => {
  assert.match(errorMessage({ code: 'VERSION_CONFLICT' }), /berubah/);
  assert.match(errorMessage({ code: 'ORDER_NOT_CANCELABLE' }), /tidak bisa dibatalkan/);
});

test('cancel accepted: one POST with key + expectedVersion', async () => {
  fakeFetch(async () => respond(200, { orderId: 7, status: 'CANCELED', version: 3 }));
  const result = await submitCancel({ orderId: 7, version: 2 });
  assert.equal(result.kind, 'accepted');
  assert.equal(calls.length, 1);
  assert.match(calls[0].url, /\/orders\/7\/cancel$/);
  assert.deepEqual(JSON.parse(calls[0].body), { expectedVersion: 2 });
  assert.match(calls[0].key, /^[0-9a-f-]{36}$/);
});

test('cancel timeout: uncertain, key kept and reused for the same intent; no auto retry', async () => {
  fakeFetch(async () => {
    throw new TypeError('Network request failed');
  });
  const first = await submitCancel({ orderId: 8, version: 1 });
  assert.equal(first.kind, 'uncertain');
  assert.equal(calls.length, 1, 'no automatic resend');
  fakeFetch(async () => respond(200, { orderId: 8, status: 'CANCELED' }));
  await submitCancel({ orderId: 8, version: 1 });
  assert.equal(calls[1].key, calls[0].key, 'same key for the same intent');
  assert.equal(first.idempotencyKey, calls[0].key);
});

test('cancel rejected (409) releases the key; a changed version is a new intent', async () => {
  fakeFetch(async () => respond(409, { error: { code: 'VERSION_CONFLICT' } }));
  const first = await submitCancel({ orderId: 9, version: 1 });
  assert.equal(first.kind, 'rejected');
  assert.equal(first.error.code, 'VERSION_CONFLICT');
  fakeFetch(async () => respond(200, { orderId: 9, status: 'CANCELED' }));
  await submitCancel({ orderId: 9, version: 1 });
  assert.notEqual(calls[1].key, calls[0].key, 'released key not reused');
});

test('cancel 503: retryable, key kept', async () => {
  fakeFetch(async () => respond(503, { error: { code: 'DATABASE_BUSY' } }));
  const first = await submitCancel({ orderId: 10, version: 0 });
  assert.equal(first.kind, 'retryable');
  fakeFetch(async () => respond(200, { orderId: 10, status: 'CANCELED' }));
  await submitCancel({ orderId: 10, version: 0 });
  assert.equal(calls[1].key, calls[0].key);
});

test('confirmCancel: CANCEL_ORDER operation; COMPLETED / REJECTED / 404 pending', async () => {
  fakeFetch(async () =>
    respond(200, { outcome: 'COMPLETED', httpStatus: 200, response: { orderId: 11, status: 'CANCELED' } }),
  );
  const done = await confirmCancel({ orderId: 11, version: 0, idempotencyKey: 'k1' });
  assert.equal(done.kind, 'accepted');
  assert.match(calls[0].url, /\/requests\/k1\?operation=CANCEL_ORDER$/);
  fakeFetch(async () =>
    respond(200, { outcome: 'REJECTED', httpStatus: 409, response: { error: { code: 'ORDER_NOT_CANCELABLE' } } }),
  );
  const rejected = await confirmCancel({ orderId: 11, version: 0, idempotencyKey: 'k2' });
  assert.equal(rejected.kind, 'rejected');
  assert.equal(rejected.error.code, 'ORDER_NOT_CANCELABLE');
  fakeFetch(async () => respond(404, { error: { code: 'REQUEST_NOT_FOUND' } }));
  assert.equal((await confirmCancel({ orderId: 11, version: 0, idempotencyKey: 'k3' })).kind, 'pending');
});

test('orderValue, orderCounts, groupOrdersByDay', () => {
  assert.equal(orders.orderValue('6150.00', 100), '615000.00');
  assert.equal(orders.orderValue(null, 100), null);
  assert.deepEqual(orders.orderCounts([{ status: 'QUEUED' }, { status: 'FILLED' }, { status: 'PARTIALLY_FILLED' }]), {
    all: 3,
    open: 2,
    done: 1,
  });
  const rows = orders.groupOrdersByDay([
    { orderId: 3, submittedAt: '2026-12-22T01:21:00Z' },
    { orderId: 2, submittedAt: '2026-12-21T13:31:00Z' },
    { orderId: 1, submittedAt: '2026-12-21T13:20:00Z' },
  ]);
  assert.deepEqual(
    rows.map((row) => (row.type === 'day' ? row.day : row.order.orderId)),
    ['2026-12-22', 3, '2026-12-21', 2, 1],
  );
});
