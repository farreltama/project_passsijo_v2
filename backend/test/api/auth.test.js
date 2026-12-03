/**
 * Sign-in flows. Matches acceptance cases AUTH-01 (bad tokens), AUTH-02 (logout / revoked
 * session) and AUTH-04 (refresh reuse), plus registration and account lock-out.
 */
import request from 'supertest';
import { buildTestApp, DEMO_PASSWORD } from '../helpers/buildTestApp.js';

const login = (app, username = 'budi', extra = {}) =>
  request(app).post('/api/v1/auth/login').send({ username, password: DEMO_PASSWORD, ...extra });

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

describe('register', () => {
  test('creates a CUSTOMER and never returns the password hash', async () => {
    const { app, store } = await buildTestApp();
    const res = await request(app).post('/api/v1/auth/register').send({ username: 'New.User', password: 'a-long-enough-passphrase', email: 'NEW@example.com' }).expect(201);
    expect(res.body).toEqual({ userId: expect.any(Number), username: 'new.user', role: 'CUSTOMER', status: 'ACTIVE', email: 'new@example.com', emailVerified: false });
    expect(JSON.stringify(res.body)).not.toMatch(/\$2b\$/);
    expect(store.data.users.find((u) => u.username === 'new.user').passwordHash).toMatch(/^\$2b\$/);
  });

  test('rejects a short password and a taken username', async () => {
    const { app } = await buildTestApp();
    const short = await request(app).post('/api/v1/auth/register').send({ username: 'someone', password: 'short' }).expect(400);
    expect(short.body.error.details[0]).toMatchObject({ field: 'password', issue: 'TOO_SHORT' });
    const taken = await request(app).post('/api/v1/auth/register').send({ username: 'budi', password: 'a-long-enough-passphrase' }).expect(409);
    expect(taken.body.error.code).toBe('USERNAME_TAKEN');
  });
});

describe('login', () => {
  test('MOBILE gets the refresh token in the body', async () => {
    const { app } = await buildTestApp();
    const res = await login(app, 'budi', { clientType: 'MOBILE' }).expect(200);
    expect(res.body).toMatchObject({ tokenType: 'Bearer', accessToken: expect.any(String), refreshToken: expect.any(String), user: { username: 'budi', role: 'CUSTOMER' } });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  test('WEB gets an HttpOnly, SameSite=Strict cookie and no token in the body', async () => {
    const { app } = await buildTestApp();
    const res = await login(app).expect(200);
    expect(res.body.refreshToken).toBeUndefined();
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^bions_refresh=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  test('every failure gives the same answer', async () => {
    const { app, store } = await buildTestApp();
    store.data.users.find((u) => u.username === 'sari').status = 'SUSPENDED';
    const cases = [
      { username: 'budi', password: 'a-wrong-password-here' },
      { username: 'nobody', password: DEMO_PASSWORD },
      { username: 'sari', password: DEMO_PASSWORD },
      { username: 'system', password: DEMO_PASSWORD },
    ];
    for (const body of cases) {
      const res = await request(app).post('/api/v1/auth/login').send(body).expect(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    }
  });

  test('locks the account after too many wrong passwords, then unlocks after the lock time', async () => {
    const { app, clock, store } = await buildTestApp(); // LOGIN_MAX_FAILED_ATTEMPTS=3, LOGIN_LOCK_SECONDS=600
    for (let i = 0; i < 3; i += 1) {
      await request(app).post('/api/v1/auth/login').send({ username: 'budi', password: 'a-wrong-password-here' }).expect(401);
    }
    // Only the failure that locks the account is audited, without the password.
    expect(store.data.auditEvents).toEqual([expect.objectContaining({ action: 'ACCOUNT_LOCKED', resourceType: 'app_user', resourceKey: 1, actorUserId: null })]);
    expect(JSON.stringify(store.data.auditEvents)).not.toContain('a-wrong-password-here');
    // Locked: even the right password is refused.
    await login(app).expect(401);
    clock.advance(601 * 1000);
    await login(app).expect(200);
  });
});

describe('protected routes (AUTH-01)', () => {
  test('missing, malformed or expired tokens are refused', async () => {
    const { app, clock } = await buildTestApp();
    expect((await request(app).get('/api/v1/me').expect(401)).body.error.code).toBe('AUTH_REQUIRED');
    expect((await request(app).get('/api/v1/me').set(bearer('not-a-jwt')).expect(401)).body.error.code).toBe('TOKEN_INVALID');

    const { body } = await login(app).expect(200);
    await request(app).get('/api/v1/me').set(bearer(body.accessToken)).expect(200);
    clock.advance(16 * 60 * 1000); // access tokens live 15 minutes
    expect((await request(app).get('/api/v1/me').set(bearer(body.accessToken)).expect(401)).body.error.code).toBe('TOKEN_EXPIRED');
  });

  test('GET /me returns the profile with active staff roles', async () => {
    const { app } = await buildTestApp();
    const { body } = await login(app, 'admin').expect(200);
    const me = await request(app).get('/api/v1/me').set(bearer(body.accessToken)).expect(200);
    expect(me.body).toMatchObject({ username: 'admin', role: 'STAFF', staffRoles: [{ code: 'ADMIN', expiresAt: null }] });
  });
});

describe('refresh and logout (AUTH-02, AUTH-04)', () => {
  test('refresh rotates the token; reusing the old one ends the session', async () => {
    const { app, store } = await buildTestApp();
    const first = (await login(app, 'budi', { clientType: 'MOBILE' }).expect(200)).body;

    const second = (await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(200)).body;
    expect(second.refreshToken).not.toBe(first.refreshToken);
    await request(app).get('/api/v1/me').set(bearer(second.accessToken)).expect(200);

    const reuse = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(401);
    expect(reuse.body.error.code).toBe('REFRESH_TOKEN_REUSED');

    // The whole session is now revoked: the newest tokens stop working too.
    expect((await request(app).get('/api/v1/me').set(bearer(second.accessToken)).expect(401)).body.error.code).toBe('SESSION_ENDED');
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: second.refreshToken }).expect(401);
    expect(store.data.sessions[0]).toMatchObject({ status: 'REVOKED', revokeReason: 'REFRESH_REUSE' });
    expect(store.data.refreshTokens.filter((t) => t.status === 'ACTIVE')).toHaveLength(0);
  });

  test('WEB refresh uses the cookie and checks the Origin header', async () => {
    const { app } = await buildTestApp();
    const loginRes = await login(app).expect(200);
    const cookie = loginRes.headers['set-cookie'][0].split(';')[0];

    const blocked = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).set('Origin', 'https://evil.example').expect(403);
    expect(blocked.body.error.code).toBe('ORIGIN_NOT_ALLOWED');

    const ok = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie).set('Origin', 'http://localhost:5173').expect(200);
    expect(ok.body.refreshToken).toBeUndefined();
    expect(ok.headers['set-cookie'][0]).toMatch(/^bions_refresh=/);
  });

  test('refresh after the session lifetime -> SESSION_EXPIRED', async () => {
    const { app, clock } = await buildTestApp();
    const { body } = await login(app, 'budi', { clientType: 'MOBILE' }).expect(200);
    clock.advance(8 * 24 * 60 * 60 * 1000);
    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: body.refreshToken }).expect(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });

  test('unknown refresh token -> REFRESH_TOKEN_INVALID', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken: 'x'.repeat(43) }).expect(401);
    expect(res.body.error.code).toBe('REFRESH_TOKEN_INVALID');
  });

  test('logout ends the session at once, even though the access token has time left', async () => {
    const { app } = await buildTestApp();
    const { body } = await login(app, 'budi', { clientType: 'MOBILE' }).expect(200);
    await request(app).post('/api/v1/auth/logout').set(bearer(body.accessToken)).expect(204);
    expect((await request(app).get('/api/v1/me').set(bearer(body.accessToken)).expect(401)).body.error.code).toBe('SESSION_ENDED');
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: body.refreshToken }).expect(401);
  });

  test('a suspended user is signed out on the next request', async () => {
    const { app, store } = await buildTestApp();
    const { body } = await login(app).expect(200);
    store.data.users.find((u) => u.username === 'budi').status = 'SUSPENDED';
    await request(app).get('/api/v1/me').set(bearer(body.accessToken)).expect(401);
  });
});
