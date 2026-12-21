/**
 * What the web app shows, against real Oracle (frontend docs/backend-dependencies.md section 9):
 * the instrument search with each stock's newest day, index history, the market summary, profile
 * covers, deleting a post, the most-cited research, the compact layout preference, the staff audit
 * log and role list, and logout keeping another session's refresh cookie (BE-01).
 *
 * Index levels calculated by the worker, order fill totals, the order tabs and the cash history are
 * checked in hardening.test.js, where the worker trades.
 * Run with: npm run test:integration (see oracleTestApp.js for the safety switch).
 */
import request from 'supertest';
import { apiClient, createOracleTestApp, demoPassword, describeOracle, newCustomer } from '../helpers/oracleTestApp.js';
import { signIn } from '../helpers/signIn.js';

const sen = (value) => BigInt(value.replace('.', ''));

describeOracle('Frontend data on Oracle', () => {
  let app;
  let close;

  beforeAll(async () => {
    ({ app, close } = await createOracleTestApp({ envOverrides: { LOGIN_RATE_LIMIT_PER_15_MIN: '1000' } }));
  });

  afterAll(async () => {
    await close?.();
  });

  const customer = async () => {
    const user = await newCustomer(app, { acceptTerms: false });
    return { ...user, api: apiClient(app, user.accessToken) };
  };
  const member = async (extra = {}) => {
    const user = await customer();
    const handle = `it_${Date.now()}${Math.floor(Math.random() * 1e6)}`.slice(0, 30);
    const profile = await user.api.put('/api/v1/me/profile', { handle, displayName: `Tester ${handle.slice(-4)}`, ...extra }).expect(201);
    return { ...user, handle, profile: profile.body };
  };
  const admin = async () => apiClient(app, (await signIn(app, { username: 'sim.admin', password: demoPassword() })).body.accessToken);

  describe('market', () => {
    test('instrument search, each with its newest trading day', async () => {
      const { api } = await customer();
      const all = (await api.get('/api/v1/instruments?pageSize=100').expect(200)).body;
      expect(all.total).toBeGreaterThanOrEqual(6);
      for (const instrument of all.data.filter((i) => i.latestDay)) {
        const day = instrument.latestDay;
        expect(day.sessionDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (day.change !== null) expect(sen(day.change)).toBe(sen(day.lastPrice) - sen(day.previousClose));
      }
      const bnsa = all.data.find((i) => i.symbol === 'BNSA');
      expect(bnsa.latestDay).toEqual(expect.objectContaining({ lastPrice: expect.any(String), previousClose: expect.any(String), isFinal: expect.any(Boolean) }));

      const byCode = (await api.get('/api/v1/instruments?q=bn').expect(200)).body;
      expect(byCode.data.map((i) => i.symbol)).toContain('BNSA');
      expect(byCode.data.every((i) => i.symbol.startsWith('BN') || i.name.toUpperCase().includes('BN'))).toBe(true);
      expect(byCode.total).toBe(byCode.data.length);
      // LIKE wildcards in the search are plain text.
      expect((await api.get('/api/v1/instruments?q=_').expect(400)).body.error.code).toBe('VALIDATION_FAILED');
    });

    test('index history: 30 seeded days up to 2 March 2026, each chained to the day before', async () => {
      const { api } = await customer();
      const res = (await api.get('/api/v1/market/indices/1/bars?from=2026-01-01&to=2026-03-02').expect(200)).body;
      expect(res).toMatchObject({ indexId: 1, code: 'SIMCOMP', synthetic: true });
      expect(res.data).toHaveLength(30);
      expect(res.data.at(-1)).toMatchObject({ sessionDate: '2026-03-02', close: '7231.8000', previousClose: '7210.5000' });
      for (let i = 1; i < res.data.length; i += 1) {
        expect(res.data[i].sessionDate > res.data[i - 1].sessionDate).toBe(true);
        expect(res.data[i].previousClose).toBe(res.data[i - 1].close);
      }
      expect((await api.get('/api/v1/market/indices/999/bars').expect(404)).body.error.code).toBe('INDEX_NOT_FOUND');
    });

    test('market summary of the seeded day adds up', async () => {
      const { api } = await customer();
      const s = (await api.get('/api/v1/market/summary?sessionDate=2026-03-02').expect(200)).body;
      expect(s).toMatchObject({ sessionDate: '2026-03-02', stocks: 4, synthetic: true }); // the seed has bars for 4 of the 6 stocks that day
      expect(s.advancers + s.decliners + s.unchanged + s.notTraded).toBe(s.stocks);
      expect(s.volume).toBeGreaterThan(0);
      expect(Number(s.value)).toBeGreaterThan(0);
      expect((await api.get('/api/v1/market/summary?sessionDate=2001-01-02').expect(404)).body.error.code).toBe('MARKET_SUMMARY_NOT_FOUND');
    });
  });

  describe('community', () => {
    test('a profile keeps its cover until changed; null lets the app pick', async () => {
      const author = await member({ coverCode: 'pasar' });
      expect(author.profile.coverCode).toBe('pasar');
      const viewer = await customer();
      expect((await viewer.api.get(`/api/v1/profiles/${author.handle}`).expect(200)).body.coverCode).toBe('pasar');

      const renamed = await author.api.put('/api/v1/me/profile', { handle: author.handle, displayName: 'Renamed' }).expect(200);
      expect(renamed.body.coverCode).toBe('pasar'); // left out: kept
      const cleared = await author.api.put('/api/v1/me/profile', { handle: author.handle, displayName: 'Renamed', coverCode: null }).expect(200);
      expect(cleared.body.coverCode).toBeNull();
    });

    test('an author deletes their post: it is gone for everyone; others cannot delete it', async () => {
      const author = await member();
      const other = await member();
      const post = (await author.api.post('/api/v1/posts', { title: 'Hapus nanti', body: 'Catatan singkat tentang BNSA (simulasi).', conflictDisclosure: 'Tidak memiliki saham BNSA', symbols: ['BNSA'] }).expect(201)).body;
      const reply = (await other.api.post(`/api/v1/posts/${post.postId}/replies`, { body: 'Setuju (simulasi).', conflictDisclosure: 'Tidak ada' }).expect(201)).body;

      expect((await other.api.delete(`/api/v1/posts/${post.postId}`).expect(403)).body.error.code).toBe('NOT_YOUR_POST');
      await other.api.delete(`/api/v1/posts/${reply.postId}`).expect(204);
      await author.api.delete(`/api/v1/posts/${post.postId}`).expect(204);

      expect((await author.api.get(`/api/v1/posts/${post.postId}`).expect(404)).body.error.code).toBe('POST_NOT_FOUND');
      expect((await other.api.get(`/api/v1/posts/${post.postId}`).expect(404)).body.error.code).toBe('POST_NOT_FOUND');
      await author.api.delete(`/api/v1/posts/${post.postId}`).expect(404);
      const mine = (await author.api.get(`/api/v1/profiles/${author.handle}/posts`).expect(200)).body;
      expect(mine.data.map((p) => p.postId)).not.toContain(post.postId);
    });
  });

  test('most-cited research: readable documents, most citations first', async () => {
    const { api } = await customer();
    const res = (await api.get('/api/v1/research/most-cited?days=365&limit=5').expect(200)).body;
    expect(res).toMatchObject({ days: 365, since: expect.any(String), asOf: expect.any(String) });
    expect(res.data.length).toBeLessThanOrEqual(5);
    const counts = res.data.map((d) => d.citations);
    expect(counts.every((n) => n >= 1)).toBe(true);
    expect([...counts].sort((a, b) => b - a)).toEqual(counts);
  });

  test('the compact layout preference is saved and kept', async () => {
    const { api } = await customer();
    expect((await api.get('/api/v1/me/preferences').expect(200)).body.compactLayout).toBe(false);
    await api.put('/api/v1/me/preferences', { compactLayout: true }).expect(200);
    const saved = (await api.put('/api/v1/me/preferences', { theme: 'DARK' }).expect(200)).body;
    expect(saved).toMatchObject({ compactLayout: true, theme: 'DARK' });
  });

  describe('staff', () => {
    test('role list and audit log', async () => {
      const ops = await admin();
      const grants = (await ops.get('/api/v1/staff/role-grants?pageSize=100').expect(200)).body;
      expect(grants.data).toEqual(expect.arrayContaining([expect.objectContaining({ code: 'ADMIN', user: expect.objectContaining({ username: 'sim.admin' }) })]));
      expect(grants.data.every((g) => g.code !== 'CUSTOMER')).toBe(true);
      const admins = (await ops.get('/api/v1/staff/role-grants?role=ADMIN').expect(200)).body;
      expect(admins.data.every((g) => g.code === 'ADMIN')).toBe(true);

      // Signing staff in on a new device writes DEVICE_TRUSTED (or the device was trusted before).
      const log = (await ops.get('/api/v1/staff/audit-events?pageSize=20').expect(200)).body;
      expect(log.total).toBeGreaterThan(0);
      const times = log.data.map((e) => e.occurredAt);
      expect([...times].sort().reverse()).toEqual(times);
      const one = log.data[0];
      expect(one).toEqual(expect.objectContaining({ auditEventId: expect.any(Number), action: expect.any(String), resourceType: expect.any(String), metadata: expect.any(Object) }));
      const sameAction = (await ops.get(`/api/v1/staff/audit-events?action=${one.action}&pageSize=5`).expect(200)).body;
      expect(sameAction.data.every((e) => e.action === one.action)).toBe(true);
      const future = (await ops.get('/api/v1/staff/audit-events?from=2099-01-01T00:00:00Z').expect(200)).body;
      expect(future).toMatchObject({ data: [], total: 0 });

      const { api } = await customer();
      await api.get('/api/v1/staff/audit-events').expect(403);
    });
  });

  test("logout keeps another active session's refresh cookie (BE-01)", async () => {
    const first = await newCustomer(app, { acceptTerms: false });
    const second = await newCustomer(app, { acceptTerms: false });
    const mobile = async (user) => (await signIn(app, { username: user.username, password: user.password, clientType: 'MOBILE' })).body;
    const a = await mobile(first);
    const b = await mobile(second);
    const cleared = (res) => (res.headers['set-cookie'] ?? []).some((c) => c.startsWith('bions_refresh='));

    const other = await request(app).post('/api/v1/auth/logout').set('Authorization', `Bearer ${a.accessToken}`).set('Cookie', `bions_refresh=${b.refreshToken}`).expect(204);
    expect(cleared(other)).toBe(false);
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: b.refreshToken }).expect(200);
  });
});
