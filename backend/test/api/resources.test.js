/**
 * Accounts, market data and the staff route. Matches acceptance case AUTH-03 (a customer cannot
 * read another customer's data) and the staff permission rules.
 */
import request from 'supertest';
import { buildTestApp, DEMO_PASSWORD } from '../helpers/buildTestApp.js';

async function signIn(app, username) {
  const res = await request(app).post('/api/v1/auth/login').send({ username, password: DEMO_PASSWORD }).expect(200);
  return { Authorization: `Bearer ${res.body.accessToken}` };
}

describe('accounts (AUTH-03)', () => {
  test('lists only my accounts, with the active run', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/accounts').set(await signIn(app, 'budi')).expect(200);
    expect(res.body.data).toEqual([expect.objectContaining({ accountId: 11, mode: 'PAPER', activeRun: expect.objectContaining({ paperRunId: 101 }) })]);
    expect(JSON.stringify(res.body)).not.toMatch(/userId/);
  });

  test("another customer's account looks exactly like a missing one", async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'budi');
    const someoneElses = await request(app).get('/api/v1/accounts/22').set(auth).expect(404);
    const missing = await request(app).get('/api/v1/accounts/999').set(auth).expect(404);
    expect(someoneElses.body.error.code).toBe('ACCOUNT_NOT_FOUND');
    expect(missing.body.error.code).toBe('ACCOUNT_NOT_FOUND');
  });

  test('my account includes its runs; a bad id is a 400', async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'budi');
    const res = await request(app).get('/api/v1/accounts/11').set(auth).expect(200);
    expect(res.body.runs).toHaveLength(1);
    await request(app).get('/api/v1/accounts/abc').set(auth).expect(400);
  });
});

describe('market data', () => {
  test('instrument list is paged and sorted by symbol', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/instruments?page=1&pageSize=1').set(await signIn(app, 'budi')).expect(200);
    expect(res.body).toEqual({ data: [expect.objectContaining({ symbol: 'AAAA' })], page: 1, pageSize: 1, total: 2 });
    await request(app).get('/api/v1/instruments?pageSize=500').set(await signIn(app, 'budi')).expect(400);
  });

  test('a fresh quote is not stale; the same quote later is', async () => {
    const { app, clock } = await buildTestApp(); // clock 10 s after the quote, policy allows 15 s
    const auth = await signIn(app, 'budi');
    const fresh = await request(app).get('/api/v1/instruments/1/quote').set(auth).expect(200);
    expect(fresh.body).toMatchObject({ symbol: 'BNSA', lastPrice: '5025.00', synthetic: true, ageSeconds: 10, isStale: false });
    clock.advance(30 * 1000);
    const old = await request(app).get('/api/v1/instruments/1/quote').set(auth).expect(200);
    expect(old.body.isStale).toBe(true);
  });

  test('missing instrument or quote -> 404', async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'budi');
    expect((await request(app).get('/api/v1/instruments/77').set(auth).expect(404)).body.error.code).toBe('INSTRUMENT_NOT_FOUND');
    expect((await request(app).get('/api/v1/instruments/2/quote').set(auth).expect(404)).body.error.code).toBe('QUOTE_NOT_FOUND');
  });

  test("today's session shows the current phase", async () => {
    const { app } = await buildTestApp(); // 03:00:10 UTC = 10:00 WIB, inside SESSION_1
    const res = await request(app).get('/api/v1/market/sessions/today').set(await signIn(app, 'budi')).expect(200);
    expect(res.body).toMatchObject({ sessionDate: '2026-12-02', isTradingDay: true, currentPhase: 'SESSION_1' });
  });

  test('a day missing from the calendar is reported, not guessed', async () => {
    const { app, clock } = await buildTestApp();
    clock.advance(24 * 60 * 60 * 1000); // the fake calendar only has 2026-12-02
    const auth = await signIn(app, 'budi');
    const res = await request(app).get('/api/v1/market/sessions/today').set(auth).expect(503);
    expect(res.body.error.code).toBe('CALENDAR_NOT_AVAILABLE');
  });
});

describe('staff service controls', () => {
  test('customers are refused', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/staff/ops/service-controls').set(await signIn(app, 'budi')).expect(403);
    expect(res.body.error.code).toBe('STAFF_ONLY');
  });

  test('staff with an active ADMIN grant see every switch', async () => {
    const { app, store } = await buildTestApp();
    store.data.serviceEvents = [{ serviceCode: 'AI', action: 'DISABLE', effectiveAt: '2026-12-01T00:00:00.000Z', expiresAt: null, reason: 'incident' }];
    const res = await request(app).get('/api/v1/staff/ops/service-controls').set(await signIn(app, 'admin')).expect(200);
    expect(res.body.data).toHaveLength(6);
    expect(res.body.data.find((s) => s.serviceCode === 'AI')).toMatchObject({ enabled: false });
    expect(res.body.data.find((s) => s.serviceCode === 'ORDER_SUBMISSION')).toMatchObject({ enabled: true, lastChange: null });
  });

  test('an expired or revoked grant stops working at once', async () => {
    const { app, store } = await buildTestApp();
    const auth = await signIn(app, 'admin');
    store.data.roleGrants[0].revokedAt = '2026-12-02T03:00:00.000Z';
    const res = await request(app).get('/api/v1/staff/ops/service-controls').set(auth).expect(403);
    expect(res.body.error.code).toBe('ROLE_REQUIRED');
  });

  test('with STAFF_MFA_REQUIRED, staff must finish the OTP step first', async () => {
    const { app } = await buildTestApp({ configOverrides: { STAFF_MFA_REQUIRED: 'true' } });
    const res = await request(app).get('/api/v1/staff/ops/service-controls').set(await signIn(app, 'admin')).expect(403);
    expect(res.body.error.code).toBe('MFA_REQUIRED');
  });
});
