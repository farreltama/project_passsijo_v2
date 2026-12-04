/**
 * Shared setup for integration tests against real Oracle.
 *
 * Reads .env.test (Jest gives each test file its own copy of process.env, so the file is parsed
 * here). Two safety switches keep the tests away from data you care about:
 *   1. INTEGRATION_DB_CONFIRM must equal DB_USER (otherwise the tests are skipped, not failed);
 *   2. DB_USER must end with "_test" (for example passsijo_test), a schema that only the tests use
 *      and that `npm run db:build:test` rebuilds at any time. Any other schema stops the run.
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

if (oracleEnabled && !/_test$/i.test(process.env.DB_USER)) {
  throw new Error(
    `Integration tests refuse to run on schema "${process.env.DB_USER}": use a schema whose name ends with _test ` +
      '(see .env.test.example). The tests add users and orders, and some change shared data such as the calendar.',
  );
}

/** `describe` when enabled, `describe.skip` otherwise. */
export const describeOracle = oracleEnabled ? describe : describe.skip;

/** The password of the throwaway customers the tests register (not a secret: test schema only). */
export const TEST_CUSTOMER_PASSWORD = 'integration-test-passphrase';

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
  return { app, db, config, logger, services, close: () => db.close(0) };
}

/** Small helpers for calling the API as one user. */
export function apiClient(app, accessToken) {
  const auth = { Authorization: `Bearer ${accessToken}` };
  return {
    auth,
    get: (path) => request(app).get(path).set(auth),
    post: (path, body, key = randomUUID()) => request(app).post(path).set(auth).set('Idempotency-Key', key).send(body),
    put: (path, body) => request(app).put(path).set(auth).send(body),
    patch: (path, body) => request(app).patch(path).set(auth).send(body),
    delete: (path) => request(app).delete(path).set(auth),
  };
}

/**
 * Registers a brand-new customer (unique name) and signs in. Returns the access token.
 * By default the customer also accepts the current terms, which opening an account needs;
 * pass `{ acceptTerms: false }` to get a customer who has decided nothing yet.
 */
export async function newCustomer(app, { acceptTerms = true } = {}) {
  const username = `it.${Date.now().toString(36)}.${Math.floor(Math.random() * 1e6)}`;
  const password = TEST_CUSTOMER_PASSWORD;
  await request(app).post('/api/v1/auth/register').send({ username, password }).expect(201);
  const login = await request(app).post('/api/v1/auth/login').send({ username, password, clientType: 'MOBILE' }).expect(200);
  const accessToken = login.body.accessToken;
  if (acceptTerms) await acceptCurrentTerms(app, accessToken);
  return { username, password, accessToken, userId: login.body.user.userId };
}

/** Accepts the current version of the terms (TERMS_ACCEPTANCE) for the signed-in user. */
export async function acceptCurrentTerms(app, accessToken) {
  const auth = { Authorization: `Bearer ${accessToken}` };
  const consents = await request(app).get('/api/v1/me/consents').set(auth).expect(200);
  const terms = consents.body.data.find((c) => c.purposeCode === 'TERMS_ACCEPTANCE');
  await request(app).post('/api/v1/me/consents').set(auth).send({ purposeCode: 'TERMS_ACCEPTANCE', version: terms.version, action: 'ACCEPT' }).expect(201);
}
