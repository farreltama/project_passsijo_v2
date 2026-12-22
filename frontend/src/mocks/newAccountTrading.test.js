// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createHttpClient } from '../services/httpClient.js';
import { setupMockServer } from '../test/mockServer.js';
import { normalizePlacedOrder } from '../utils/orderContract.js';
import { createRegisteredUser, createSession, issueAccessToken } from './auth/index.js';
import { recordConsentFor } from './consentState.js';
import { recordAssessmentFor, submitApplicationFor } from './onboardingState.js';
import { resetScenario, setScenario } from './scenarios.js';

/**
 * Orders, virtual transfers and new runs of a customer who REGISTERED, on the account their own application opened: they are simulated like the demo customer's, with their own cash, their own lists and their own Idempotency-Keys, and
 * neither side ever sees or changes the other's (handlers/tradingScope.js). It describes the MOCK, not the real backend.
 */
setupMockServer();
const client = createHttpClient({ baseUrl: 'http://localhost/api/v1' });
const fail = (promise) => promise.then(() => { throw new Error('should have failed'); }, (error) => error);
afterEach(resetScenario);

const key = (n) => `${String(n).repeat(8)}-${String(n).repeat(4)}-4${String(n).repeat(3)}-8${String(n).repeat(3)}-${String(n).repeat(12)}`;
const DEMO = { accountId: 1, paperRunId: 2, headers: {} }; // a request without a token is the demo customer (A40)
const FULL = '100000000.00';
const AFTER_ONE = '99449175.00'; // 100 shares at 5.500 and the 0,15% fee: 550.825 held

function customer(username, { withAccount = true } = {}) {
  const user = createRegisteredUser({ username, email: `${username}@example.test`, password: 'synthetic-test-password-one' });
  const { token } = issueAccessToken(createSession({ userId: user.userId, mfaVerified: true }).sessionId);
  const headers = { Authorization: `Bearer ${token}` };
  if (!withAccount) return { headers };
  recordConsentFor(user.userId, { purposeCode: 'TERMS_ACCEPTANCE', version: 1, action: 'ACCEPT' });
  recordAssessmentFor(user.userId, { questionnaireVersion: 'SIM-RQ-3', answers: { q1: 'B', q2: 'B', q3: 'B', q4: 'B', q5: 'B' } });
  const { account } = submitApplicationFor(user.userId, { key: key(9), body: {} }).body;
  return { headers, accountId: account.accountId, paperRunId: account.activeRun.paperRunId };
}

const orderOf = (who, over = {}) => ({ accountId: who.accountId, paperRunId: who.paperRunId, instrumentId: 1, side: 'BUY', orderType: 'LIMIT', quantity: 100, limitPrice: '5500.00', timeInForce: 'DAY', ...over });
const place = (who, over, k = key(1)) => client.post('/orders', orderOf(who, over), { headers: { ...who.headers, 'Idempotency-Key': k } });
const estimate = (who, over) => {
  const { accountId, paperRunId, instrumentId, side, quantity, limitPrice } = orderOf(who, over);
  return client.get('/orders/estimate', { headers: who.headers, query: { accountId, paperRunId, instrumentId, side, quantity, limitPrice } });
};
const cancel = (who, orderId, body = {}, k = key(2)) => client.post(`/orders/${orderId}/cancel`, body, { headers: { ...who.headers, 'Idempotency-Key': k } });
const list = async (who, query = {}) => (await client.get('/orders', { headers: who.headers, query: { accountId: who.accountId, ...query } })).data;
const show = (who, orderId) => client.get(`/orders/${orderId}`, { headers: who.headers });
const cash = async (who, query = {}) => (await client.get(`/accounts/${who.accountId}/cash`, { headers: who.headers, query })).data;
const move = (who, direction, amount, k = key(4), paperRunId = who.paperRunId) => client.post(`/accounts/${who.accountId}/transfers`, { paperRunId, direction, amount }, { headers: { ...who.headers, 'Idempotency-Key': k } });
const transfers = async (who, query = {}) => (await client.get(`/accounts/${who.accountId}/transfers`, { headers: who.headers, query })).data;
const newRun = (who, k = key(5), currentPaperRunId = who.paperRunId) => client.post(`/accounts/${who.accountId}/runs`, { currentPaperRunId }, { headers: { ...who.headers, 'Idempotency-Key': k } });
const detail = async (who) => (await client.get(`/accounts/${who.accountId}`, { headers: who.headers })).data;
const performance = async (who) => (await client.get(`/accounts/${who.accountId}/performance`, { headers: who.headers })).data;
const receipt = (who, k, operation) => client.get(`/requests/${k}`, { headers: who.headers, query: { operation } });

let a;
let b;
beforeEach(() => {
  a = customer('first_one');
  b = customer('second_one');
});

describe('a new customer trades on their own account', () => {
  it('estimates, places, lists and opens the order, and the money it holds leaves the buying power but not the settled cash', async () => {
    expect((await estimate(a)).data).toMatchObject({ accountId: a.accountId, paperRunId: a.paperRunId, estimatedTotal: '550825.00', firstStatus: 'PENDING_ACK' });
    expect(await cash(a)).toMatchObject({ settledCash: FULL, buyingPower: FULL, reservedForBuyOrders: '0.00' }); // an estimate holds nothing

    const answer = await place(a);
    expect(answer.status).toBe(201);
    const made = normalizePlacedOrder(answer.data);
    expect(made).toMatchObject({ accountId: a.accountId, paperRunId: a.paperRunId, status: 'PENDING_ACK', reservedCash: '550825.00' });

    expect(await list(a)).toMatchObject({ total: 1, paperRunId: a.paperRunId, data: [{ orderId: made.orderId, accountId: a.accountId }] });
    expect((await show(a, made.orderId)).data).toMatchObject({ orderId: made.orderId, symbol: made.symbol, quantity: 100 });
    expect(await cash(a)).toMatchObject({ accountId: a.accountId, settledCash: FULL, reservedForBuyOrders: '550825.00', buyingPower: AFTER_ONE, withdrawableCash: AFTER_ONE });
  });

  it('filters and pages the list like the demo customer\'s', async () => {
    const first = (await place(a)).data.orderId;
    const second = (await place(a, { quantity: 200 }, key(3))).data.orderId;
    await cancel(a, first);
    expect((await list(a)).data.map((order) => order.orderId)).toEqual([second, first]); // newest first
    expect((await list(a, { status: 'CANCELED' })).data.map((order) => order.orderId)).toEqual([first]);
    expect(await list(a, { page: 2, pageSize: 1 })).toMatchObject({ page: 2, pageSize: 1, total: 2, data: [{ orderId: first }] });
  });

  it('cancels the order: it stays in the list as CANCELED and the money comes back', async () => {
    const { orderId } = (await place(a)).data;
    expect((await cancel(a, orderId, { expectedVersion: 1 })).data).toMatchObject({ orderId, status: 'CANCELED', terminalReasonCode: 'CUSTOMER_CANCEL' });
    expect((await list(a)).data).toMatchObject([{ orderId, status: 'CANCELED' }]);
    expect(await cash(a)).toMatchObject({ buyingPower: FULL, reservedForBuyOrders: '0.00' });
  });

  it('refuses what the money, the shares or the rules do not allow, in the estimate and the placement alike', async () => {
    for (const [over, status, code] of [
      [{ quantity: 18_200 }, 409, 'INSUFFICIENT_BUYING_POWER'], // 100,1 million and the fee
      [{ side: 'SELL' }, 409, 'INSUFFICIENT_SHARES'], // a new account holds no shares
      [{ quantity: 150 }, 400, 'INVALID_LOT_MULTIPLE'],
      [{ paperRunId: a.paperRunId + 50 }, 404, 'PAPER_RUN_NOT_FOUND'],
      [{ instrumentId: 99 }, 404, 'INSTRUMENT_NOT_FOUND'],
    ]) {
      for (const error of [await fail(estimate(a, over)), await fail(place(a, over, crypto.randomUUID()))]) {
        expect(error.status, code).toBe(status);
        expect(error.details.fieldErrors[0]?.issue ?? error.code).toBe(code);
      }
    }
    expect((await list(a)).total).toBe(0);
  });

  it('the money already held counts against the next order', async () => {
    await place(a, { quantity: 10_000 }); // 55 million and the fee
    expect((await fail(place(a, { quantity: 10_000 }, key(3)))).code).toBe('INSUFFICIENT_BUYING_POWER');
    expect((await list(a)).total).toBe(1);
  });

  it('the same key makes one order, and the stored outcomes are found again', async () => {
    const first = await place(a);
    const again = await place(a);
    expect(again.data).toEqual(first.data);
    expect(again.headers.get('Idempotency-Replayed')).toBe('true');
    expect((await list(a)).total).toBe(1);
    expect((await receipt(a, key(1), 'PLACE_ORDER')).data).toMatchObject({ outcome: 'COMPLETED', resourceKey: String(first.data.orderId) });
    await cancel(a, first.data.orderId);
    expect((await receipt(a, key(2), 'CANCEL_ORDER')).data).toMatchObject({ outcome: 'COMPLETED', resourceKey: String(first.data.orderId) });
  });

  it('the scenarios reach these orders too', async () => {
    setScenario({ name: 'error', status: 503, domains: ['orders'] });
    expect((await fail(place(a))).status).toBe(503);
  });
});

describe('nobody sees or changes the orders of somebody else', () => {
  /** Everything `other` could try with `owner`'s order and account. */
  async function expectShutOut(other, owner, orderId) {
    expect((await fail(show(other, orderId))).code).toBe('ORDER_NOT_FOUND');
    expect((await fail(cancel(other, orderId))).code).toBe('ORDER_NOT_FOUND');
    expect((await fail(list({ ...owner, headers: other.headers }))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(estimate({ ...owner, headers: other.headers }))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(place({ ...owner, headers: other.headers }, {}, key(7)))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(receipt(other, key(1), 'PLACE_ORDER'))).code).toBe('REQUEST_NOT_FOUND');
    expect((await show(owner, orderId)).data.status).not.toBe('CANCELED');
  }

  it('a new customer\'s order is hidden from another new customer and from the demo customer, and touches neither\'s money', async () => {
    const demoBefore = { cash: await cash(DEMO), total: (await list(DEMO)).total };
    const { orderId } = (await place(a)).data;
    await expectShutOut(b, a, orderId);
    await expectShutOut(DEMO, a, orderId);
    expect(await cash(DEMO)).toEqual(demoBefore.cash);
    expect((await list(DEMO)).total).toBe(demoBefore.total);
    expect(await cash(b)).toMatchObject({ buyingPower: FULL });
    expect((await list(b)).total).toBe(0);
  });

  it('the demo customer\'s order, placed or from the dataset, is hidden from a new customer', async () => {
    const { orderId } = (await place(DEMO)).data;
    await expectShutOut(a, DEMO, orderId);
    expect((await fail(show(a, 8))).code).toBe('ORDER_NOT_FOUND');
    expect((await fail(cancel(a, 8))).code).toBe('ORDER_NOT_FOUND');
    expect((await show(DEMO, 8)).data.status).toBe('WORKING');
    expect(await cash(a)).toMatchObject({ buyingPower: FULL });
  });

  it('an own account with the run of somebody else is a 404', async () => {
    expect((await fail(place(a, { paperRunId: b.paperRunId }))).code).toBe('PAPER_RUN_NOT_FOUND');
    expect((await fail(place(a, { paperRunId: DEMO.paperRunId }, key(3)))).code).toBe('PAPER_RUN_NOT_FOUND');
    expect((await fail(list(a, { paperRunId: DEMO.paperRunId }))).code).toBe('PAPER_RUN_NOT_FOUND');
  });

  it('the same Idempotency-Key used by three customers makes three orders, one each', async () => {
    const made = [];
    for (const who of [a, b, DEMO]) made.push((await place(who)).data);
    expect(new Set(made.map((order) => order.orderId)).size).toBe(3);
    expect(made.map((order) => order.accountId)).toEqual([a.accountId, b.accountId, 1]);
    for (const [index, who] of [a, b, DEMO].entries()) {
      expect((await cancel(who, made[index].orderId)).data.orderId).toBe(made[index].orderId); // one cancel key too
      expect((await receipt(who, key(2), 'CANCEL_ORDER')).data.resourceKey).toBe(String(made[index].orderId));
    }
  });
});

describe('virtual transfers of a new customer', () => {
  it('a top-up adds to the cash, the buying power, the equity and the money paid in, and is listed on the account', async () => {
    const answer = await move(a, 'TOP_UP', '5000000.00');
    expect(answer.status).toBe(201);
    expect(answer.data).toMatchObject({ accountId: a.accountId, paperRunId: a.paperRunId, direction: 'TOP_UP', status: 'COMPLETED' });
    expect(await cash(a)).toMatchObject({ settledCash: '105000000.00', buyingPower: '105000000.00', withdrawableCash: '105000000.00' });
    expect(await performance(a)).toMatchObject({ totalEquity: '105000000.00', netContributions: '105000000.00', netProfitLoss: '0.00' });
    expect(await transfers(a)).toMatchObject({ total: 1, paperRunId: a.paperRunId, data: [{ transferId: answer.data.transferId, amount: '5000000.00' }] });
  });

  it('a withdrawal takes it away, but never the money an open order holds: that is refused and kept in the list as FAILED', async () => {
    await place(a); // 550.825 held
    const error = await fail(move(a, 'WITHDRAW', '99500000.00'));
    expect(error.code).toBe('INSUFFICIENT_FUNDS');
    expect(await cash(a)).toMatchObject({ settledCash: FULL });
    await move(a, 'WITHDRAW', AFTER_ONE, key(6));
    expect(await cash(a)).toMatchObject({ settledCash: '550825.00', buyingPower: '0.00', withdrawableCash: '0.00' });
    expect((await transfers(a)).data.map((row) => row.status)).toEqual(['COMPLETED', 'FAILED']);
    expect((await fail(place(a, {}, key(7)))).code).toBe('INSUFFICIENT_BUYING_POWER');
  });

  it('the daily top-up limit is counted per customer, and the same key moves the money once', async () => {
    expect((await move(a, 'TOP_UP', FULL)).status).toBe(201);
    expect((await move(a, 'TOP_UP', FULL)).headers.get('Idempotency-Replayed')).toBe('true');
    expect(await cash(a)).toMatchObject({ settledCash: '200000000.00' });
    expect((await fail(move(a, 'TOP_UP', '1000.00', key(6)))).code).toBe('TOP_UP_LIMIT_REACHED');
    for (const who of [b, DEMO]) expect((await move(who, 'TOP_UP', '1000.00')).status).toBe(201); // the same key, two other customers
    expect((await transfers(b)).total).toBe(1);
  });

  it('nobody moves or sees the money of somebody else', async () => {
    const before = { b: (await cash(b)).settledCash, demo: await cash(DEMO) };
    await move(a, 'TOP_UP', '5000000.00');
    for (const other of [b, DEMO]) {
      expect((await fail(move({ ...a, headers: other.headers }, 'WITHDRAW', '1000.00', key(6)))).code).toBe('ACCOUNT_NOT_FOUND');
      expect((await fail(transfers({ ...a, headers: other.headers }))).code).toBe('ACCOUNT_NOT_FOUND');
      expect((await fail(move({ ...other, headers: a.headers }, 'WITHDRAW', '1000.00', key(6)))).code).toBe('ACCOUNT_NOT_FOUND');
      expect((await transfers(other)).total).toBe(0);
    }
    expect({ b: (await cash(b)).settledCash, demo: await cash(DEMO) }).toEqual(before);
    expect(await cash(a)).toMatchObject({ settledCash: '105000000.00' });
  });
});

describe('a new simulation run of a new customer', () => {
  it('waits for the open orders, then replaces the run: starting cash, no orders and no transfers; the old run is archived and keeps its own', async () => {
    const { orderId } = (await place(a)).data;
    await move(a, 'TOP_UP', '5000000.00');
    const blocked = await fail(newRun(a));
    expect(blocked.code).toBe('RUN_RESET_BLOCKED');
    expect((await detail(a)).runs).toHaveLength(1);

    await cancel(a, orderId);
    const { data, status } = await newRun(a, key(6));
    expect(status).toBe(201);
    expect(data).toMatchObject({ accountId: a.accountId, previousPaperRunId: a.paperRunId, startingCash: FULL });
    expect(data.paperRunId).not.toBe(a.paperRunId);

    const account = await detail(a);
    expect(account.activeRun).toMatchObject({ paperRunId: data.paperRunId, runNumber: 2, startedAt: data.startedAt });
    expect(account.runs.map((run) => [run.runNumber, run.status])).toEqual([[1, 'ARCHIVED'], [2, 'ACTIVE']]);
    expect(Date.parse(account.runs[0].endedAt)).toBeGreaterThanOrEqual(Date.parse(account.runs[0].startedAt)); // it never ends before it began
    expect((await client.get('/accounts', { headers: a.headers })).data.data[0].activeRun.runNumber).toBe(2);

    expect(await cash(a)).toMatchObject({ paperRunId: data.paperRunId, runStatus: 'ACTIVE', settledCash: FULL, buyingPower: FULL });
    expect(await performance(a)).toMatchObject({ paperRunId: data.paperRunId, totalEquity: FULL, netContributions: FULL });
    expect((await list(a)).total).toBe(0);
    expect((await transfers(a)).total).toBe(0);
    expect(await cash(a, { paperRunId: a.paperRunId })).toMatchObject({ runStatus: 'ARCHIVED', settledCash: '105000000.00' });
    expect((await list(a, { paperRunId: a.paperRunId })).data).toMatchObject([{ orderId, status: 'CANCELED' }]);
    expect((await transfers(a, { paperRunId: a.paperRunId })).total).toBe(1);
  });

  it('the new run takes orders and transfers, the archived one refuses both, and the outcome is found again by its key', async () => {
    const { data } = await newRun(a);
    const now = { ...a, paperRunId: data.paperRunId };
    expect((await fail(place(a, {}, key(7)))).code).toBe('PAPER_RUN_CLOSED');
    expect((await fail(move(a, 'TOP_UP', '1000.00', key(7)))).code).toBe('PAPER_RUN_CLOSED');
    expect((await fail(newRun(a, key(8)))).code).toBe('PAPER_RUN_CLOSED');
    expect((await place(now)).status).toBe(201);
    expect((await move(now, 'TOP_UP', '1000.00')).status).toBe(201);
    expect((await newRun(a)).headers.get('Idempotency-Replayed')).toBe('true');
    expect((await receipt(a, key(5), 'RESET_RUN')).data).toMatchObject({ outcome: 'COMPLETED', resourceKey: String(data.paperRunId) });
    expect((await detail(a)).runs).toHaveLength(2);
  });

  it('changes nobody else\'s run, and nobody else can start one on this account', async () => {
    const demoRuns = (await detail(DEMO)).runs;
    for (const other of [b, DEMO]) expect((await fail(newRun({ ...a, headers: other.headers }))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(newRun({ ...DEMO, headers: a.headers }))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(newRun(a, key(6), b.paperRunId))).code).toBe('PAPER_RUN_NOT_FOUND');
    const mine = (await newRun(a, key(7))).data.paperRunId;
    const theirs = (await newRun(b, key(7))).data.paperRunId; // the same key, another customer
    expect(theirs).not.toBe(mine);
    expect((await fail(receipt(DEMO, key(7), 'RESET_RUN'))).code).toBe('REQUEST_NOT_FOUND');
    expect((await detail(DEMO)).runs).toEqual(demoRuns);
  });
});

describe('a customer who has no account yet', () => {
  it('has nothing to trade on', async () => {
    const none = { ...customer('third_one', { withAccount: false }), accountId: a.accountId, paperRunId: a.paperRunId };
    expect((await fail(place(none))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(estimate(none))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(list(none))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(move(none, 'TOP_UP', '1000000.00'))).code).toBe('ACCOUNT_NOT_FOUND');
    expect((await fail(newRun(none))).code).toBe('ACCOUNT_NOT_FOUND');
  });
});
