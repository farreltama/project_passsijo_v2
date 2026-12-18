import test from 'node:test'
import assert from 'node:assert/strict'
import { orderSummary, detailKey, parseRouteId, formatIDR, moneyToMinor, minorToMoney, light, dark } from '../src/index.js'
import { draft, scope, venue } from '../demo/fixture.js'

test('exact decimal string round trips above Number precision and in sen', () => {
  for (const s of ['9007199254740993.01', '0.00', '-0.02', '5000.00']) {
    assert.equal(minorToMoney(moneyToMinor(s)), s)
  }
  assert.equal(formatIDR('-5007500.02'), '-Rp 5.007.500,02')
  assert.equal(formatIDR('0.00'), 'Rp 0,00')
})
test('reject localized, missing and imprecise values', () => {
  for (const bad of [null, 12.3, '3', '1,50', '1.234', '01.23', '1e3']) assert.throws(() => formatIDR(bad))
})
test('route ids are positive safe integers', () => {
  assert.equal(parseRouteId('12'), 12)
  for (const bad of ['0', '-1', '1.0', '1x', '9007199254740993', 1]) assert.throws(() => parseRouteId(bad))
})
test('private query keys isolate each owner dimension', () => {
  for (const k of Object.keys(scope)) {
    assert.notDeepEqual(detailKey(scope, 8), detailKey({ ...scope, [k]: 88 }, 8))
  }
})
test('the reviewed snapshot is immutable and takes the run from context', () => {
  const d = { ...draft, paperRunId: 998, extra: 'discard' }
  const r = venue().client().review(d)
  d.quantity = 3
  assert.equal(r.body.quantity, 1000)
  assert.equal(r.body.paperRunId, 901)
  assert.equal('extra' in r.body, false)
  assert.throws(() => { r.body.quantity = 2 })
})
test('reject invalid orders before send', () => {
  const api = venue()
  for (const invalid of [{ side: 'x' }, { quantity: 0 }, { quantity: 1.1 },
    { orderType: 'MARKET' }, { limitPrice: '0.00' }, { timeInForce: 'GTC' }]) {
    assert.throws(() => api.client().review({ ...draft, ...invalid }))
  }
  assert.equal(api.posts(), 0)
})
test('fail closed on blocked submission and invalid key', async () => {
  const api = venue()
  await assert.rejects(api.client({ canSubmit: () => false }).review(draft).confirm(), /BLOCKED/)
  await assert.rejects(api.client({ canSubmit: () => undefined }).review(draft).confirm(), /BLOCKED/)
  await assert.rejects(api.client({ makeKey: () => 'x' }).review(draft).confirm(), /INVALID_KEY/)
  assert.equal(api.posts(), 0)
})
test('two confirms on one review make one request', async () => {
  const api = venue()
  const r = api.client().review(draft)
  const first = r.confirm()
  await assert.rejects(r.confirm(), /ALREADY/)
  assert.equal((await first).status, 'PENDING_ACK')
  assert.equal(api.posts(), 1)
})
test('lost response is recovered by read, then both clients see current state', async () => {
  const api = venue({ loseFirstReply: true })
  const r = api.client().review(draft)
  await assert.rejects(r.confirm(), /UNCONFIRMED/)
  await assert.rejects(r.confirm(), /ALREADY/)
  const receipt = await r.reconcile()
  api.advance(receipt.orderId)
  assert.equal(receipt.status, 'PENDING_ACK')
  for (const client of [api.client(), api.client()]) assert.equal((await client.detail(receipt.orderId)).status, 'WORKING')
  assert.equal(api.count(), 1)
  assert.equal(api.posts(), 1)
})
test('unknown receipt stays uncertain, never resubmits', async () => {
  const api = venue()
  const r = api.client({ send: async () => null }).review(draft)
  await assert.rejects(r.confirm(), /UNCONFIRMED/)
  assert.equal(await r.reconcile(), null)
  assert.equal(r.phase(), 'UNCERTAIN')
  await assert.rejects(r.confirm(), /ALREADY/)
})
test('switch run after review blocks order before network', async () => {
  let current = scope
  const api = venue()
  const r = api.client({ currentScope: () => current }).review(draft)
  current = { ...scope, paperRunId: 2 }
  await assert.rejects(r.confirm(), /STALE_SCOPE/)
  assert.equal(api.posts(), 0)
})
test('ignore successful reply after logout or workspace change', async () => {
  let current = scope
  const api = venue()
  const client = api.client({ currentScope: () => current })
  const pending = client.review(draft).confirm()
  current = null
  await assert.rejects(pending, /STALE_SCOPE/)
  assert.equal(api.count(), 1)
  current = scope
  const read = client.detail(1001)
  current = { ...scope, workspace: 2 }
  await assert.rejects(read, /STALE_SCOPE/)
})
test('reject a wrong resource or run in detail', async () => {
  for (const data of [{ orderId: 3, paperRunId: 901 }, { orderId: 1, paperRunId: 902 }]) {
    const client = venue().client({ send: async () => ({ ...data, status: 'WORKING' }) })
    await assert.rejects(client.detail(1), /INVALID_DETAIL/)
  }
})
test('fixture isolates receipts, replays same body and rejects edited duplicate', async () => {
  const api = venue()
  const key = '3f2c8a3e-6a8b-4c1e-9a0e-5c5f2d1b7e44'
  const r = api.client({ makeKey: () => key }).review(draft)
  const receipt = await r.confirm()
  const post = { method: 'POST', path: '/orders', headers: { 'Idempotency-Key': key }, body: r.body }
  assert.deepEqual(await api.transport(7)(post), receipt)
  await assert.rejects(api.transport(7)({ ...post, body: { ...r.body, quantity: 5 } }), /CONFLICT/)
  assert.equal(api.count(), 1)
  const other = api.transport(8)
  await assert.rejects(other({ method: 'GET', path: '/orders/1001' }), /NOT_FOUND/)
  assert.equal(await other({ method: 'GET', path: '/requests/' + key + '?operation=PLACE_ORDER' }), null)
})
test('light and dark keep the shared action and separate background and text colors', () => {
  assert.equal(dark.action, light.action)
  assert.equal(dark.onAction, '#18222E')
  assert.notEqual(dark.bg, light.bg)
  assert.notEqual(dark.ink, light.ink)
  assert.deepEqual(Object.keys(dark), Object.keys(light))
})

test('one order row for both views handles visible, masked, missing and invalid values', () => {
  const order = { orderId: 1001, limitPrice: '5000.00' }
  const visible = { id: 1001, title: 'Order #1001', price: 'Rp 5.000,00' }
  assert.deepEqual(orderSummary(order, true), visible)
  for (const flag of [false, undefined, 'false']) {
    assert.equal(orderSummary(order, flag).price, '••••••••')
  }
  assert.equal(orderSummary({ ...order, limitPrice: null }, true).price, 'Belum tersedia')
  assert.throws(() => orderSummary({ ...order, orderId: -1 }, true), /BAD_ORDER_ID/)
  assert.throws(() => orderSummary({ ...order, limitPrice: 'bad' }, true), /INVALID_MONEY/)
})
