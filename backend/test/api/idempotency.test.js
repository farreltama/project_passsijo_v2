/**
 * HTTP contract of the money routes: the Idempotency-Key header, body checks and replay headers.
 * The business services are replaced with small stubs here; the real rules are tested against
 * Oracle in test/integration/trading.test.js.
 */
import request from 'supertest';
import { buildTestApp, DEMO_PASSWORD } from '../helpers/buildTestApp.js';
import { signIn } from '../helpers/signIn.js';

const KEY = '3f2c8a3e-6a8b-4c1e-9a0e-5c5f2d1b7e44';
const ORDER = { accountId: 11, paperRunId: 101, instrumentId: 1, side: 'BUY', orderType: 'LIMIT', quantity: 100, limitPrice: '5400.00', timeInForce: 'DAY' };

async function setup() {
  const t = await buildTestApp();
  const login = await signIn(t.app, { username: 'budi', password: DEMO_PASSWORD });
  return { ...t, auth: { Authorization: `Bearer ${login.body.accessToken}` } };
}

describe('Idempotency-Key header', () => {
  test('missing or not a UUID -> 400', async () => {
    const { app, auth } = await setup();
    expect((await request(app).post('/api/v1/orders').set(auth).send(ORDER).expect(400)).body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    expect((await request(app).post('/api/v1/orders').set(auth).set('Idempotency-Key', 'abc').send(ORDER).expect(400)).body.error.code).toBe('IDEMPOTENCY_KEY_INVALID');
  });

  test('the key reaches the service in lower case', async () => {
    const { app, auth, services } = await setup();
    let seenKey;
    services.trading.placeOrder = async ({ idempotencyKey }) => {
      seenKey = idempotencyKey;
      return { httpStatus: 201, body: { orderId: 5 }, replayed: false };
    };
    const res = await request(app).post('/api/v1/orders').set(auth).set('Idempotency-Key', KEY.toUpperCase()).send(ORDER).expect(201);
    expect(seenKey).toBe(KEY);
    expect(res.headers.location).toBe('/api/v1/orders/5');
    expect(res.headers['idempotency-replayed']).toBeUndefined();
  });

  test('a replay is marked, and a replayed rejection gets this request id', async () => {
    const { app, auth, services } = await setup();
    services.trading.placeOrder = async () => ({ httpStatus: 409, body: { error: { code: 'INSUFFICIENT_BUYING_POWER', message: 'x' } }, replayed: true });
    const res = await request(app).post('/api/v1/orders').set(auth).set('Idempotency-Key', KEY).send(ORDER).expect(409);
    expect(res.headers['idempotency-replayed']).toBe('true');
    expect(res.body.error).toEqual({ code: 'INSUFFICIENT_BUYING_POWER', message: 'x', requestId: res.headers['x-request-id'] });
  });
});

describe('money body checks', () => {
  test.each([
    ['money as a number', { ...ORDER, limitPrice: 5400 }],
    ['money without two decimals', { ...ORDER, limitPrice: '5400' }],
    ['zero money', { ...ORDER, limitPrice: '0.00' }],
    ['market orders are not supported', { ...ORDER, orderType: 'MARKET' }],
    ['quantity as text', { ...ORDER, quantity: '100' }],
    ['client-chosen status', { ...ORDER, status: 'FILLED' }],
  ])('%s -> 400', async (_name, body) => {
    const { app, auth } = await setup();
    const res = await request(app).post('/api/v1/orders').set(auth).set('Idempotency-Key', KEY).send(body).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('transfers only accept TOP_UP or WITHDRAW with a money string', async () => {
    const { app, auth } = await setup();
    await request(app).post('/api/v1/accounts/11/transfers').set(auth).set('Idempotency-Key', KEY).send({ paperRunId: 101, direction: 'STEAL', amount: '1.00' }).expect(400);
    await request(app).post('/api/v1/accounts/11/transfers').set(auth).set('Idempotency-Key', KEY).send({ paperRunId: 101, direction: 'TOP_UP', amount: '1.005' }).expect(400);
  });

  test('a run reset must name the run being reset', async () => {
    const { app, auth } = await setup();
    await request(app).post('/api/v1/accounts/11/runs').set(auth).set('Idempotency-Key', KEY).send({}).expect(400);
  });
});
