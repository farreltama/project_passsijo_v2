/** Hasil yang belum pasti: key pemulihan hanya dilepas setelah server menjawab dengan jelas, dan milik satu pengguna. */
import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.EXPO_PUBLIC_API_BASE_URL = 'http://api.test';
const { useAuthStore } = await import('../src/store/useAuthStore.js');
const { request } = await import('../src/services/apiClient.js');
const { submitOrder, confirmOutcome } = await import('../src/services/orderSubmission.js');
const { submitTransfer, confirmTransfer, loadPendingTransfer } = await import('../src/services/transferSubmission.js');
const { submitCancel, confirmCancel } = await import('../src/services/orderCancel.js');
const { clearPendingOrder, loadPendingOrder, savePendingOrder } = await import('../src/services/pendingOrderStorage.js');
const { isUncertainSend } = await import('../src/utils/errors.js');
const { store } = await import('./support/stub-secure-store.mjs');

const realFetch = globalThis.fetch;
const order = {
  accountId: 1,
  paperRunId: 1,
  instrumentId: 1,
  side: 'BUY',
  orderType: 'LIMIT',
  quantity: 800,
  limitPrice: '5425.00',
  timeInForce: 'DAY',
};
const intent = { order, userId: 1, symbol: 'BNSA', name: 'PT Bank', lotSize: 100 };
const transfer = { accountId: 1, paperRunId: 1, direction: 'TOP_UP', amount: '1000000.00' };
const json = (status, body) => new Response(JSON.stringify(body), { status });
const raw = (status, text) => new Response(text, { status });
const offline = async () => {
  throw new TypeError('Network request failed');
};

/** Jawaban sukses yang tidak bisa dipercaya: bukan JSON, kosong, atau tanpa data yang diharapkan. */
const BROKEN_REPLIES = { html: () => raw(201, '<html>proxy</html>'), empty: () => raw(201, ''), partial: () => json(201, {}) };

beforeEach(() => {
  store.clear();
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok', user: { userId: 1 } });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

test('a success reply that is not JSON is an error, but a real 204 is still empty', async () => {
  globalThis.fetch = async () => raw(200, '<html>login wifi</html>');
  await assert.rejects(request('/accounts'), { code: 'INVALID_RESPONSE' });
  globalThis.fetch = async () => new Response(null, { status: 204 });
  assert.equal(await request('/watchlists/1/items/2', { method: 'DELETE' }), null);
  assert.equal(isUncertainSend({ code: 'INVALID_RESPONSE', status: 201 }), true, 'posts are not offered a blind resend');
});

for (const [name, reply] of Object.entries(BROKEN_REPLIES)) {
  test(`order, transfer and cancel stay uncertain after a ${name} success reply`, async () => {
    globalThis.fetch = async () => reply();
    const placed = await submitOrder(intent);
    assert.equal(placed.kind, 'uncertain');
    assert.equal((await loadPendingOrder(1)).idempotencyKey, placed.pending.idempotencyKey);

    const moved = await submitTransfer({ transfer, userId: 1 });
    assert.equal(moved.kind, 'uncertain');
    assert.equal((await loadPendingTransfer(1)).idempotencyKey, moved.pending.idempotencyKey);

    const target = { orderId: 500 + name.length, version: 1 };
    const canceled = await submitCancel(target);
    assert.equal(canceled.kind, 'uncertain');
    assert.equal((await submitCancel(target)).idempotencyKey, canceled.idempotencyKey, 'same key for the same cancel');
  });
}

test('an unclear receipt stays pending and keeps the key; a clear one releases it', async () => {
  globalThis.fetch = offline;
  const { pending } = await submitOrder(intent);
  const moved = (await submitTransfer({ transfer, userId: 1 })).pending;
  const unclear = [
    () => raw(200, 'oops'),
    () => raw(200, ''),
    () => json(200, { outcome: 'SOMETHING_NEW', httpStatus: 200, response: { orderId: 7, status: 'QUEUED' } }),
    () => json(200, { outcome: 'COMPLETED', httpStatus: 201, response: null }),
    () => json(200, { outcome: 'REJECTED', httpStatus: 409, response: {} }),
  ];
  for (const reply of unclear) {
    globalThis.fetch = async () => reply();
    assert.equal((await confirmOutcome(pending)).kind, 'pending');
    assert.equal((await confirmTransfer(moved)).kind, 'pending');
    assert.equal((await confirmCancel({ orderId: 7, version: 1, idempotencyKey: 'k' })).kind, 'pending');
  }
  assert.equal((await loadPendingOrder(1)).idempotencyKey, pending.idempotencyKey);
  assert.equal((await loadPendingTransfer(1)).idempotencyKey, moved.idempotencyKey);

  globalThis.fetch = async () =>
    json(200, { outcome: 'COMPLETED', httpStatus: 201, response: { orderId: 7, status: 'QUEUED' } });
  assert.equal((await confirmOutcome(pending)).kind, 'accepted');
  assert.equal(await loadPendingOrder(1), null);
  globalThis.fetch = async () =>
    json(200, { outcome: 'REJECTED', httpStatus: 409, response: { error: { code: 'TOP_UP_LIMIT_REACHED' } } });
  assert.equal((await confirmTransfer(moved)).error.code, 'TOP_UP_LIMIT_REACHED');
  assert.equal(await loadPendingTransfer(1), null);
});

test('two people on one phone: neither overwrites the other’s unresolved key', async () => {
  globalThis.fetch = offline;
  const first = (await submitOrder(intent)).pending;
  const firstTransfer = (await submitTransfer({ transfer, userId: 1 })).pending;

  globalThis.fetch = async (url) =>
    String(url).endsWith('/transfers')
      ? json(201, { transferId: 3, status: 'COMPLETED' })
      : json(201, { orderId: 2, status: 'QUEUED' });
  assert.equal((await submitOrder({ ...intent, userId: 2 })).kind, 'accepted');
  assert.equal((await submitTransfer({ transfer, userId: 2 })).kind, 'accepted');

  assert.equal(await loadPendingOrder(2), null);
  assert.equal((await loadPendingOrder(1)).idempotencyKey, first.idempotencyKey);
  assert.equal((await loadPendingTransfer(1)).idempotencyKey, firstTransfer.idempotencyKey);
});

test('a key saved by the previous app version is still found by its owner only', async () => {
  const old = { ...intent, idempotencyKey: 'old-key', savedAt: 'x', sentAt: 'x' };
  store.set('bions.pendingOrder.v1', JSON.stringify(old));
  assert.equal(await loadPendingOrder(2), null);

  let key = null;
  globalThis.fetch = async (_url, init) => {
    key = init.headers['Idempotency-Key'];
    return json(201, { orderId: 5, status: 'QUEUED' });
  };
  await submitOrder({ ...intent, userId: 2 });
  assert.ok(store.has('bions.pendingOrder.v1'), 'user 2 leaves it alone');
  await submitOrder(intent);
  assert.equal(key, 'old-key', 'the owner resends with the same key');
  assert.equal(await loadPendingOrder(1), null);
  assert.equal(store.has('bions.pendingOrder.v1'), false);
});

test('a late answer for an old intent does not delete a newer one', async () => {
  await savePendingOrder({ ...intent, idempotencyKey: 'newer' });
  await clearPendingOrder({ ...intent, idempotencyKey: 'older' });
  assert.equal((await loadPendingOrder(1)).idempotencyKey, 'newer');
});
