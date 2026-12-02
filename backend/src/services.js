/**
 * Builds every service and connects it to its dependencies ("wiring").
 *
 * This is the only place that decides which repository each service uses. Tests call the same
 * function with in-memory fake repositories instead of the Oracle ones, so they exercise the real
 * business rules without a database.
 */
import { authRepository } from './modules/identity/auth.repository.js';
import { createAuthService } from './modules/identity/auth.service.js';
import { createPasswordService } from './modules/identity/passwords.js';
import { createTokenService } from './modules/identity/tokens.js';
import { accountsRepository } from './modules/accounts/accounts.repository.js';
import { createAccountsService } from './modules/accounts/accounts.service.js';
import { marketRepository } from './modules/market/market.repository.js';
import { createMarketService } from './modules/market/market.service.js';
import { serviceControlsRepository } from './modules/ops/serviceControls.repository.js';
import { createServiceControlsService } from './modules/ops/serviceControls.service.js';

/** The Oracle repositories used in real runs. */
export const oracleRepositories = Object.freeze({
  auth: authRepository,
  accounts: accountsRepository,
  market: marketRepository,
  serviceControls: serviceControlsRepository,
});

/**
 * @param {object} deps
 * @param {object} deps.config
 * @param {object} deps.db            database helpers (or a fake in tests)
 * @param {object} deps.clock
 * @param {object} deps.logger
 * @param {object} [deps.repositories] defaults to the Oracle repositories
 */
export function createServices({ config, db, clock, logger, repositories = oracleRepositories }) {
  const passwords = createPasswordService({ cost: config.auth.bcryptCost, minLength: config.auth.passwordMinLength });
  const tokens = createTokenService({
    secret: config.auth.jwtSecret,
    issuer: config.auth.jwtIssuer,
    audience: config.auth.jwtAudience,
    accessTtlSeconds: config.auth.accessTokenTtlSeconds,
    clock,
  });

  return {
    passwords,
    tokens,
    auth: createAuthService({ db, repository: repositories.auth, passwords, tokens, clock, authConfig: config.auth, logger }),
    accounts: createAccountsService({ db, repository: repositories.accounts }),
    market: createMarketService({ db, repository: repositories.market, clock, marketConfig: config.market }),
    serviceControls: createServiceControlsService({
      db,
      repository: repositories.serviceControls,
      clock,
      environment: config.bionsEnv,
    }),
  };
}
