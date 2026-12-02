/**
 * Shared setup for integration tests against real Oracle.
 *
 * Reads .env.test (Jest gives each test file its own copy of process.env, so the file is parsed
 * here). The tests only run when INTEGRATION_DB_CONFIRM equals DB_USER, a second safety switch so
 * they never touch the wrong schema by accident. Otherwise they are skipped, not failed.
 */
import { existsSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { loadConfig } from '../../src/config.js';
import { createDatabase } from '../../src/db/oracle.js';
import { createReadiness } from '../../src/modules/health/health.routes.js';
import { createServices } from '../../src/services.js';
import { systemClock } from '../../src/shared/clock.js';
import { createSilentLogger } from '../../src/shared/logger.js';

const ENV_FILE = fileURLToPath(new URL('../../.env.test', import.meta.url));
if (existsSync(ENV_FILE)) Object.assign(process.env, parseEnv(readFileSync(ENV_FILE, 'utf8')));

/** True when the integration tests are allowed to run. */
export const oracleEnabled = Boolean(process.env.DB_USER) && process.env.INTEGRATION_DB_CONFIRM === process.env.DB_USER;

/** `describe` when enabled, `describe.skip` otherwise. */
export const describeOracle = oracleEnabled ? describe : describe.skip;

/** The demo password set by `npm run seed:dev`. */
export const demoPassword = () => process.env.DEV_DEMO_PASSWORD;

/**
 * Builds the real app on a real pool. Call `close()` in afterAll.
 * @param {object} [options]
 * @param {object} [options.envOverrides] settings to change for this test file (e.g. another dataset)
 * @param {object} [options.clock] a test clock shared by the API and the worker jobs
 */
export async function createOracleTestApp({ envOverrides = {}, clock = systemClock } = {}) {
  const config = loadConfig({ ...process.env, ...envOverrides });
  const logger = createSilentLogger();
  const db = await createDatabase(config.db, logger);
  const readiness = createReadiness();
  readiness.setReady(true);
  const services = createServices({ config, db, clock, logger });
  const app = createApp({ config, logger, db, readiness, services });
  return { app, db, config, logger, close: () => db.close(0) };
}

/** Small helpers for calling the API as one user. */
export function apiClient(app, accessToken) {
  const auth = { Authorization: `Bearer ${accessToken}` };
  return {
    auth,
    get: (path) => request(app).get(path).set(auth),
    post: (path, body, key = randomUUID()) => request(app).post(path).set(auth).set('Idempotency-Key', key).send(body),
  };
}

/** Registers a brand-new customer (unique name) and signs in. Returns the access token. */
export async function newCustomer(app) {
  const username = `it.${Date.now().toString(36)}.${Math.floor(Math.random() * 1e6)}`;
  const password = 'integration-test-passphrase';
  await request(app).post('/api/v1/auth/register').send({ username, password }).expect(201);
  const login = await request(app).post('/api/v1/auth/login').send({ username, password, clientType: 'MOBILE' }).expect(200);
  return { username, password, accessToken: login.body.accessToken, userId: login.body.user.userId };
}
