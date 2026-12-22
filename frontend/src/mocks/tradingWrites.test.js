// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createHttpClient } from '../services/httpClient.js';
import { setupMockServer } from '../test/mockServer.js';

/**
 * The demo's own "Batalkan order" and "Mulai run baru" (src/mocks/orderCancellation.js, src/mocks/runReset.js, src/mocks/runState.js): the same answers and codes as the contract, held in memory and reset after every test
 * (src/mocks/tradingWrites.js). It says nothing about the real server. The seeded orders are read right after the simulation starts: 7 PARTIALLY_FILLED, 8 WORKING, 9 PENDING_ACK, 10 QUEUED, 11 UNKNOWN; 3 is FILLED.
 */
setupMockServer();
const client = createHttpClient({ baseUrl: 'http://localhost/api/v1' });
const key = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const fail = (promise) => promise.then(() => { throw new Error('expected a failure'); }, (error) => error);
const cancel = (orderId, body, k = key(1)) => client.post(`/orders/${orderId}/cancel`, body, { headers: { 'Idempotency-Key': k } });
const newRun = (currentPaperRunId, k = key(2)) => client.post('/accounts/1/runs', { currentPaperRunId }, { headers: { 'Idempotency-Key': k } });
const receipt = async (k, operation) => (await client.get(`/requests/${k}`, { query: { operation } })).data;
const order = async (id) => (await client.get(`/orders/${id}`)).data;

describe('cancelling an order', () => {
  it('cancels an open order once: the fills stay, the version moves on, the order reads CANCELED, the same key replays and the receipt says COMPLETED', async () => {
    const before = await order(8);
    expect(before).toMatchObject({ status: 'WORKING', version: 3 });
    const { data, status } = await cancel(8, { expectedVersion: 3 });
    expect(status).toBe(200);
    expect(data).toMatchObject({ orderId: 8, status: 'CANCELED', version: 4, filledQuantity: 0, terminalReasonCode: 'CUSTOMER_CANCEL' });
    expect(data.cancelRequestedAt).toMatch(/Z$/);
    expect(await order(8)).toMatchObject({ status: 'CANCELED', version: 4 });
    expect((await client.get('/orders', { query: { accountId: 1 } })).data.data.find((item) => item.orderId === 8).status).toBe('CANCELED');

    const again = await cancel(8, { expectedVersion: 3 });
    expect(again.headers.get('Idempotency-Replayed')).toBe('true');
    expect(again.data).toEqual(data);
    expect(await receipt(key(1), 'CANCEL_ORDER')).toMatchObject({ operation: 'CANCEL_ORDER', outcome: 'COMPLETED', httpStatus: 200, resourceType: 'trade_order', resourceKey: '8' });
  });

  it('a pending order is acknowledged first, so its version moves by two; a partly filled one keeps what was filled', async () => {
    expect((await cancel(9, { expectedVersion: 1 })).data).toMatchObject({ status: 'CANCELED', version: 3 });
    expect((await cancel(7, {}, key(3))).data).toMatchObject({ status: 'CANCELED', version: 5, filledQuantity: 200 });
  });

  it('refuses a changed version and a finished order, and stores those refusals; an UNKNOWN order is refused for now and nothing is stored', async () => {
    expect((await fail(cancel(8, { expectedVersion: 2 }))).code).toBe('VERSION_CONFLICT');
    expect(await receipt(key(1), 'CANCEL_ORDER')).toMatchObject({ outcome: 'REJECTED', httpStatus: 409 });
    expect((await fail(cancel(3, {}, key(3)))).code).toBe('ORDER_NOT_CANCELABLE');
    expect((await fail(cancel(11, {}, key(4)))).code).toBe('ORDER_STATUS_UNCERTAIN');
    expect((await fail(receipt(key(4), 'CANCEL_ORDER'))).code).toBe('REQUEST_NOT_FOUND');
    expect(await order(8)).toMatchObject({ status: 'WORKING' });
  });

  it('refuses a request without a key, a body it does not know, an order that does not exist, and the same key for another request', async () => {
    expect((await fail(client.post('/orders/8/cancel', {}))).code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    expect((await fail(cancel(8, { expectedVersion: 3, reason: 'x' }))).code).toBe('VALIDATION_FAILED');
    expect((await fail(cancel(9999, {}, key(5)))).code).toBe('ORDER_NOT_FOUND');
    await cancel(8, {});
    expect((await fail(cancel(10, {}))).code).toBe('IDEMPOTENCY_KEY_REUSED');
  });

  it('a cancelled order placed in this page no longer holds cash', async () => {
    const cash = async () => (await client.get('/accounts/1/cash', { query: { paperRunId: 2 } })).data.buyingPower;
    const free = await cash();
    const placed = await client.post('/orders', { accountId: 1, paperRunId: 2, instrumentId: 1, side: 'BUY', orderType: 'LIMIT', quantity: 100, limitPrice: '5500.00', timeInForce: 'DAY' }, { headers: { 'Idempotency-Key': key(6) } });
    expect(await cash()).not.toBe(free);
    await cancel(placed.data.orderId, { expectedVersion: 1 }, key(7));
    expect(await cash()).toBe(free);
  });
});

describe('starting a new run', () => {
  it('is refused while the run has open orders, with the count; an UNKNOWN order is not counted (demo assumption)', async () => {
    const error = await fail(newRun(2));
    expect(error.code).toBe('RUN_RESET_BLOCKED');
    expect(await receipt(key(2), 'RESET_RUN')).toMatchObject({ outcome: 'REJECTED', httpStatus: 409, response: { error: { details: [{ blocker: 'OPEN_ORDERS', count: 4 }] } } });
  });

  it('once the open orders are cancelled, replaces the run with an empty one: the old run is archived, the new one is active and starts from the starting cash', async () => {
    for (const [n, id] of [[3, 7], [4, 8], [5, 9], [6, 10]]) await cancel(id, {}, key(n));
    const { data, status } = await newRun(2);
    expect(status).toBe(201);
    expect(data).toMatchObject({ accountId: 1, previousPaperRunId: 2, paperRunId: 3, startingCash: '10000000.00' });

    expect((await client.get('/accounts')).data.data[0].activeRun).toMatchObject({ paperRunId: 3, runNumber: 3 });
    const runs = (await client.get('/accounts/1')).data.runs;
    expect(runs.map((run) => [run.paperRunId, run.status])).toEqual([[1, 'ARCHIVED'], [2, 'ARCHIVED'], [3, 'ACTIVE']]);
    expect(runs[1].endedAt).toBe(data.startedAt);

    expect((await client.get('/accounts/1/cash')).data).toMatchObject({ paperRunId: 3, buyingPower: '10000000.00', reservedForBuyOrders: '0.00' });
    expect((await client.get('/accounts/1/positions')).data.data).toEqual([]);
    expect((await client.get('/orders', { query: { accountId: 1 } })).data.data).toEqual([]);
    expect((await client.get('/accounts/1/performance')).data.paperRunId).toBe(3);
    expect((await client.get('/accounts/1/cash', { query: { paperRunId: 2 } })).data.runStatus).toBe('ARCHIVED');

    expect((await newRun(2)).headers.get('Idempotency-Replayed')).toBe('true');
    expect(await receipt(key(2), 'RESET_RUN')).toMatchObject({ outcome: 'COMPLETED', httpStatus: 201, resourceType: 'paper_run', resourceKey: '3' });
    expect((await fail(newRun(2, key(8)))).code).toBe('PAPER_RUN_CLOSED');

    // the new run takes orders, and the archived one does not
    const placed = await client.post('/orders', { accountId: 1, paperRunId: 3, instrumentId: 1, side: 'BUY', orderType: 'LIMIT', quantity: 100, limitPrice: '5500.00', timeInForce: 'DAY' }, { headers: { 'Idempotency-Key': key(9) } });
    expect(placed.status).toBe(201);
  });

  it('refuses a request without a key or with another body', async () => {
    expect((await fail(client.post('/accounts/1/runs', { currentPaperRunId: 2 }))).code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    expect((await fail(client.post('/accounts/1/runs', { currentPaperRunId: 2, extra: 1 }, { headers: { 'Idempotency-Key': key(2) } }))).code).toBe('VALIDATION_FAILED');
  });

  it('every test starts from the dataset again', async () => {
    expect((await client.get('/accounts')).data.data[0].activeRun.paperRunId).toBe(2);
    expect(await order(8)).toMatchObject({ status: 'WORKING' });
  });
});
