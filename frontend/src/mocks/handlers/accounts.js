import { http } from 'msw';
import { accounts, findAccount } from '../data/index.js';
import { apiPath, clone, fieldIssue, jsonResponse, notFound, parseId, validationError } from '../http.js';
import { newRunAnswer } from '../runReset.js';
import { accountNow, runsNow } from '../runState.js';
import { withScenario } from '../scenarios.js';
import { tradingScopeOf } from './tradingScope.js';

/**
 * GET /api/v1/accounts        -> { data: [Account] }  (the contract has no page fields here)
 * GET /api/v1/accounts/{id}   -> Account + runs
 * Both are the demo customer's: handlers/ownership.js answers them for a customer who registered.
 * POST /api/v1/accounts/{id}/runs   -> 201, on an account the caller owns (handlers/tradingScope.js)
 */
export const accountHandlers = [
  http.get(
    apiPath('/accounts'),
    withScenario('accounts', ({ empty }) => jsonResponse({ data: empty ? [] : clone(accounts.map(accountNow)) })),
  ),

  http.get(
    apiPath('/accounts/:accountId'),
    withScenario('accounts', ({ params, empty }) => {
      const accountId = parseId(params.accountId);
      if (accountId === null) {
        return validationError([fieldIssue('params', 'accountId', 'INVALID_ID', 'accountId must be a positive whole number.')]);
      }
      const account = empty ? null : findAccount(accountId);
      if (!account) return notFound('ACCOUNT_NOT_FOUND', 'The account was not found.');
      return jsonResponse({ ...clone(accountNow(account)), runs: clone(runsNow()) });
    }),
  ),

  // "Mulai run baru" (src/mocks/runReset.js): the active run is replaced by a new, empty one.
  http.post(
    apiPath('/accounts/:accountId/runs'),
    withScenario('accounts', async ({ request, params }) => {
      const accountId = parseId(params.accountId);
      if (accountId === null) return validationError([fieldIssue('params', 'accountId', 'INVALID_ID', 'accountId must be a positive whole number.')]);
      return newRunAnswer(request.headers.get('idempotency-key'), accountId, await request.json().catch(() => null), tradingScopeOf(request));
    }),
  ),
];
