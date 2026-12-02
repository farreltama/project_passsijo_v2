/**
 * A valid config for tests. Database values are placeholders: unit and API tests never connect.
 * bcrypt cost 4 keeps tests fast (real runs use 12).
 */
import { loadConfig } from '../../src/config.js';

export const TEST_ENV = Object.freeze({
  NODE_ENV: 'test',
  BIONS_ENV: 'TEST',
  DB_USER: 'test_user',
  DB_PASSWORD: 'not-used-in-unit-tests',
  DB_CONNECT_STRING: 'localhost:1521/TEST',
  JWT_SECRET_HEX: 'ab'.repeat(32),
  BCRYPT_COST: '4',
  PASSWORD_MIN_LENGTH: '15',
  LOGIN_MAX_FAILED_ATTEMPTS: '3',
  LOGIN_LOCK_SECONDS: '600',
  LOGIN_RATE_LIMIT_PER_15_MIN: '1000',
  CORS_ORIGINS: 'http://localhost:5173',
  STAFF_MFA_REQUIRED: 'false',
});

/** A test config, optionally with some variables changed. */
export const testConfig = (overrides = {}) => loadConfig({ ...TEST_ENV, ...overrides });
