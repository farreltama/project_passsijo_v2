/**
 * Routes added for what the web app shows (frontend docs/backend-dependencies.md section 9): the instrument
 * search with each stock's newest day, index history, the market summary, the staff audit log, and logout
 * keeping another session's refresh cookie (BE-01). Input checks of the routes whose data needs Oracle are
 * here too; their data is checked in test/integration/frontendGaps.test.js.
 */
import request from 'supertest';
import { buildTestApp, DEMO_PASSWORD } from '../helpers/buildTestApp.js';
import { signIn } from '../helpers/signIn.js';

const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const login = async (app, username, clientType = 'WEB') => (await signIn(app, { username, password: DEMO_PASSWORD, clientType })).body;
const auth = async (app, username) => bearer((await login(app, username)).accessToken);

describe('instrument list with the newest trading day', () => {
  test('each stock carries the figures of its newest day; a stock without bars has none', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/instruments').set(await auth(app, 'budi')).expect(200);
    const bySymbol = Object.fromEntries(res.body.data.map((i) => [i.symbol, i]));
    expect(bySymbol.AAAA.latestDay).toBeNull();
    expect(bySymbol.BNSA.latestDay).toEqual({
      sessionDate: '2026-12-02',
      lastPrice: '5025.00',
      lastPriceAt: '2026-12-02T03:00:00.000Z',
      previousClose: '5025.00',
      change: '0.00',
      changePercent: '0.00',
      open: '5025.00',
      high: '5025.00',
      low: '5025.00',
      volume: 0,
      frequency: null,
      turnover: '0.00',
      isFinal: false,
    });
  });

  test('q searches the code (starts with) and the name (contains), case ignored', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    const byCode = await request(app).get('/api/v1/instruments?q=bn').set(headers).expect(200);
    expect(byCode.body.data.map((i) => i.symbol)).toEqual(['BNSA']);
    expect(byCode.body.total).toBe(1);
    const byName = await request(app).get('/api/v1/instruments?q=alpha').set(headers).expect(200);
    expect(byName.body.data.map((i) => i.symbol)).toEqual(['AAAA']);
    expect((await request(app).get('/api/v1/instruments?q=zzz').set(headers).expect(200)).body).toMatchObject({ data: [], total: 0 });
  });

  test('a search with odd characters or too long is refused', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    await request(app).get('/api/v1/instruments?q=%25').set(headers).expect(400);
    await request(app).get('/api/v1/instruments?q=a%27%20OR%201%3D1').set(headers).expect(400);
    await request(app).get(`/api/v1/instruments?q=${'a'.repeat(51)}`).set(headers).expect(400);
    await request(app).get('/api/v1/instruments?q=').set(headers).expect(400);
  });
});

describe('index history', () => {
  test('daily levels of one index between two dates', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/market/indices/1/bars?from=2026-02-01&to=2026-03-31').set(await auth(app, 'budi')).expect(200);
    expect(res.body).toMatchObject({ indexId: 1, code: 'SIMCOMP', synthetic: true, from: '2026-02-01', to: '2026-03-31' });
    expect(res.body.data.map((bar) => [bar.sessionDate, bar.close])).toEqual([
      ['2026-02-27', '7200.0000'],
      ['2026-03-02', '7231.8000'],
    ]);
  });

  test('an unknown index is a 404, a bad range a 400', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    expect((await request(app).get('/api/v1/market/indices/77/bars').set(headers).expect(404)).body.error.code).toBe('INDEX_NOT_FOUND');
    await request(app).get('/api/v1/market/indices/1/bars?from=2026-03-02&to=2026-03-01').set(headers).expect(400);
    await request(app).get('/api/v1/market/indices/abc/bars').set(headers).expect(400);
  });
});

describe('market summary', () => {
  test('the newest day by default; a stock without a price is not counted as unchanged', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    const newest = await request(app).get('/api/v1/market/summary').set(headers).expect(200);
    expect(newest.body).toMatchObject({ sessionDate: '2026-12-02', stocks: 1, advancers: 0, decliners: 0, unchanged: 1, notTraded: 0, volume: 0, isFinal: false, synthetic: true });

    const earlier = await request(app).get('/api/v1/market/summary?sessionDate=2026-12-01').set(headers).expect(200);
    expect(earlier.body).toMatchObject({ advancers: 1, notTraded: 0, volume: 1200, value: '6030000.00', isFinal: true });
  });

  test('a day without prices is a 404', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/market/summary?sessionDate=2026-01-05').set(await auth(app, 'budi')).expect(404);
    expect(res.body.error.code).toBe('MARKET_SUMMARY_NOT_FOUND');
  });
});

describe('staff audit log', () => {
  test('compliance staff read it newest first, with filters', async () => {
    const { app, store } = await buildTestApp();
    const headers = await auth(app, 'admin'); // a staff sign-in on a new device writes DEVICE_TRUSTED
    store.data.auditEvents.push({
      id: 9001, actorUserId: null, action: 'ORPHAN_FILES_REMOVED', resourceType: 'file_object', resourceKey: 'sweep',
      correlationId: 'worker-1', occurredAt: '2026-12-02T08:00:00.000Z', metadata: { removed: 2 },
    });
    const all = await request(app).get('/api/v1/staff/audit-events').set(headers).expect(200);
    expect(all.body.total).toBe(all.body.data.length);
    expect(all.body.data.some((e) => e.action === 'DEVICE_TRUSTED' && e.actor?.username === 'admin')).toBe(true);

    const system = await request(app).get('/api/v1/staff/audit-events?action=orphan_files_removed').set(headers).expect(200);
    expect(system.body.data).toEqual([
      { auditEventId: 9001, occurredAt: '2026-12-02T08:00:00.000Z', actor: null, action: 'ORPHAN_FILES_REMOVED', resourceType: 'file_object', resourceKey: 'sweep', correlationId: 'worker-1', metadata: { removed: 2 } },
    ]);
    const none = await request(app).get('/api/v1/staff/audit-events?action=ORPHAN_FILES_REMOVED&to=2026-12-01T00:00:00Z').set(headers).expect(200);
    expect(none.body).toMatchObject({ data: [], total: 0 });
  });

  test('customers are refused and bad filters are a 400', async () => {
    const { app } = await buildTestApp();
    await request(app).get('/api/v1/staff/audit-events').set(await auth(app, 'budi')).expect(403);
    const staff = await auth(app, 'admin');
    await request(app).get('/api/v1/staff/audit-events?action=drop%20table').set(staff).expect(400);
    await request(app).get('/api/v1/staff/audit-events?from=2026-12-02T00:00:00Z&to=2026-12-01T00:00:00Z').set(staff).expect(400);
    await request(app).get('/api/v1/staff/audit-events?resourceType=App-User').set(staff).expect(400);
  });

  test('the role list is for security staff only', async () => {
    const { app } = await buildTestApp();
    await request(app).get('/api/v1/staff/role-grants').set(await auth(app, 'budi')).expect(403);
    await request(app).get('/api/v1/staff/role-grants?role=CUSTOMER').set(await auth(app, 'admin')).expect(400);
  });
});

describe('logout and the refresh cookie (BE-01)', () => {
  const refreshCookie = (res) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('bions_refresh='));

  test("logging out one session leaves another active session's cookie in place", async () => {
    const { app } = await buildTestApp();
    const budi = await login(app, 'budi', 'MOBILE');
    const sari = await login(app, 'sari', 'MOBILE');
    // The browser holds sari's cookie (she signed in later); an old tab logs out budi's session.
    const res = await request(app).post('/api/v1/auth/logout').set(bearer(budi.accessToken)).set('Cookie', `bions_refresh=${sari.refreshToken}`).expect(204);
    expect(refreshCookie(res)).toBeUndefined();
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: sari.refreshToken }).expect(200);
  });

  test('the cookie of the session itself, an ended session or an unknown token is cleared', async () => {
    const { app } = await buildTestApp();
    const budi = await login(app, 'budi', 'MOBILE');
    const own = await request(app).post('/api/v1/auth/logout').set(bearer(budi.accessToken)).set('Cookie', `bions_refresh=${budi.refreshToken}`).expect(204);
    expect(refreshCookie(own)).toMatch(/Expires=Thu, 01 Jan 1970/);

    const sari = await login(app, 'sari', 'MOBILE');
    const unknown = await request(app).post('/api/v1/auth/logout').set(bearer(sari.accessToken)).set('Cookie', 'bions_refresh=not-a-token').expect(204);
    expect(refreshCookie(unknown)).toBeDefined();

    const again = await login(app, 'sari', 'MOBILE');
    const ended = await request(app).post('/api/v1/auth/logout').set(bearer(again.accessToken)).set('Cookie', `bions_refresh=${budi.refreshToken}`).expect(204);
    expect(refreshCookie(ended)).toBeDefined();
  });
});

describe('input checks of the new order, community, research, cash and preference fields', () => {
  test('orders: a status list or a tab, never both', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    await request(app).get('/api/v1/orders?accountId=11&status=WORKING&group=OPEN').set(headers).expect(400);
    await request(app).get('/api/v1/orders?accountId=11&status=WORKING,SLEEPING').set(headers).expect(400);
    await request(app).get('/api/v1/orders?accountId=11&group=DONE').set(headers).expect(400);
  });

  test('other new fields and routes check their input', async () => {
    const { app } = await buildTestApp();
    const headers = await auth(app, 'budi');
    await request(app).put('/api/v1/me/preferences').set(headers).send({ compactLayout: 'yes' }).expect(400);
    await request(app).put('/api/v1/me/profile').set(headers).send({ handle: 'budi_sim', displayName: 'Budi', coverCode: 'beach' }).expect(400);
    await request(app).delete('/api/v1/posts/abc').set(headers).expect(400);
    await request(app).get('/api/v1/research/most-cited?days=0').set(headers).expect(400);
    await request(app).get('/api/v1/research/most-cited?limit=21').set(headers).expect(400);
    await request(app).get('/api/v1/accounts/11/cash/activity?pageSize=500').set(headers).expect(400);
  });
});
