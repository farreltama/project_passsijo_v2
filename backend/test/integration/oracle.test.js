/**
 * Integration tests against a real Oracle database.
 *
 * They prove what fakes cannot: the SQL is valid, constraints and types behave as expected,
 * transactions roll back, and the whole sign-in flow works end to end.
 *
 * How to run:
 *   1. Copy .env.test.example to .env.test and fill it in.
 *   2. Set INTEGRATION_DB_CONFIRM to the same value as DB_USER (safety switch).
 *   3. Run `npm run seed:dev` once so the demo users have DEV_DEMO_PASSWORD.
 *   4. npm run test:integration
 * Without .env.test (or without the confirmation) the tests are skipped, not failed.
 *
 * The tests create sign-in sessions and refresh tokens (they end revoked). Use a schema you can
 * rebuild at any time with database_template/db/00-run-all.sql.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createDatabase } from '../../src/db/oracle.js';
import { checkSchema } from '../../src/db/schemaCheck.js';
import { createReadiness } from '../../src/modules/health/health.routes.js';
import { createServices } from '../../src/services.js';
import { systemClock } from '../../src/shared/clock.js';
import { createSilentLogger } from '../../src/shared/logger.js';

// Jest gives each test file its own copy of process.env, so we read .env.test ourselves.
const ENV_FILE = fileURLToPath(new URL('../../.env.test', import.meta.url));
if (existsSync(ENV_FILE)) Object.assign(process.env, parseEnv(readFileSync(ENV_FILE, 'utf8')));
const enabled = Boolean(process.env.DB_USER) && process.env.INTEGRATION_DB_CONFIRM === process.env.DB_USER;
const describeOracle = enabled ? describe : describe.skip;

describeOracle('Oracle integration', () => {
  let db;
  let app;
  const password = process.env.DEV_DEMO_PASSWORD;

  beforeAll(async () => {
    const config = loadConfig(process.env);
    const logger = createSilentLogger();
    db = await createDatabase(config.db, logger);
    const readiness = createReadiness();
    readiness.setReady(true);
    const services = createServices({ config, db, clock: systemClock, logger });
    app = createApp({ config, logger, db, readiness, services });
  });

  afterAll(async () => {
    await db?.close(0);
  });

  const signIn = async (username) => {
    const res = await request(app).post('/api/v1/auth/login').send({ username, password, clientType: 'MOBILE' }).expect(200);
    return res.body;
  };

  test('schema matches what the code expects', async () => {
    const result = await db.withConnection(checkSchema);
    expect(result).toEqual({ ok: true, missing: [] });
  });

  test('/health/ready reaches the database', async () => {
    await request(app).get('/health/ready').expect(200, { status: 'ready' });
  });

  test('withTransaction rolls everything back when the work fails', async () => {
    const marker = `it.rollback.${Date.now().toString(36)}`;
    await expect(
      db.withTransaction(async (connection) => {
        await connection.execute(`INSERT INTO bns_app_users (username, role, status) VALUES (:marker, 'CUSTOMER', 'ACTIVE')`, { marker });
        throw new Error('stop on purpose');
      }),
    ).rejects.toThrow('stop on purpose');
    const left = await db.withConnection((connection) =>
      connection.execute('SELECT COUNT(*) AS n FROM bns_app_users WHERE username = :marker', { marker }),
    );
    expect(left.rows[0].N).toBe('0');
  });

  test('the database refuses a plain-text password', async () => {
    await expect(
      db.withTransaction((connection) =>
        connection.execute(`UPDATE bns_app_users SET password_hash = 'plain-text' WHERE username = 'sim.budi'`),
      ),
    ).rejects.toMatchObject({ errorNum: 2290 });
  });

  test('sign in, read own data, cannot read another customer\'s account', async () => {
    const tokens = await signIn('sim.budi');
    const auth = { Authorization: `Bearer ${tokens.accessToken}` };

    const me = await request(app).get('/api/v1/me').set(auth).expect(200);
    expect(me.body).toMatchObject({ username: 'sim.budi', role: 'CUSTOMER' });

    const accounts = await request(app).get('/api/v1/accounts').set(auth).expect(200);
    expect(accounts.body.data.map((a) => a.accountId)).toEqual([1]);

    // Account 2 belongs to sim.sari.
    await request(app).get('/api/v1/accounts/2').set(auth).expect(404);
    await request(app).post('/api/v1/auth/logout').set(auth).expect(204);
  });

  test('refresh rotation and reuse detection are stored in the database', async () => {
    const first = await signIn('sim.budi');
    const second = (await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(200)).body;
    await request(app).post('/api/v1/auth/refresh').send({ refreshToken: first.refreshToken }).expect(401);

    const sessionId = JSON.parse(Buffer.from(second.accessToken.split('.')[1], 'base64url')).sid;
    const row = await db.withConnection(async (connection) => {
      const session = await connection.execute('SELECT status, revoke_reason FROM bns_auth_session WHERE auth_session_id = :sessionId', { sessionId });
      const tokens = await connection.execute(
        'SELECT status, COUNT(*) AS n FROM bns_refresh_token WHERE auth_session_id = :sessionId GROUP BY status ORDER BY status',
        { sessionId },
      );
      return { session: session.rows[0], tokens: Object.fromEntries(tokens.rows.map((r) => [r.STATUS, r.N])) };
    });
    expect(row.session).toEqual({ STATUS: 'REVOKED', REVOKE_REASON: 'REFRESH_REUSE' });
    expect(row.tokens).toEqual({ REVOKED: '1', ROTATED: '1' });
  });

  test('market reads return exact prices and the calendar', async () => {
    const { accessToken } = await signIn('sim.sari');
    const auth = { Authorization: `Bearer ${accessToken}` };
    const list = await request(app).get('/api/v1/instruments?pageSize=100').set(auth).expect(200);
    expect(list.body.total).toBeGreaterThanOrEqual(6);
    const quote = await request(app).get('/api/v1/instruments/1/quote').set(auth).expect(200);
    expect(quote.body.lastPrice).toMatch(/^\d+\.\d{2}$/);
    expect(quote.body.synthetic).toBe(true);
    const today = await request(app).get('/api/v1/market/sessions/today').set(auth).expect(200);
    expect(today.body.timeZone).toBe('Asia/Jakarta');
    await request(app).post('/api/v1/auth/logout').set(auth).expect(204);
  });
});
