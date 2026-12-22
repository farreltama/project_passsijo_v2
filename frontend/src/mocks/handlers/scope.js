import { fieldIssue, notFound, parseId, validationError } from '../http.js';
import { DEMO_TRADING } from './tradingScope.js';

/**
 * The account and run that an account-scoped route is about.
 *
 * @param {string | null} rawAccountId the raw value
 * @param {'params' | 'query'} accountLocation where the account id was sent
 * @param {URLSearchParams} search the query string (for paperRunId)
 * @param {import('./tradingScope.js').TradingScope} [trading] whose accounts count; the demo customer's when it is left out
 * @returns {{ response: Response } | { accountId: number, run: object }}
 *   `response` is the 400 or 404 to send back
 *
 * Contract: paperRunId is optional and defaults to the account's ACTIVE run (parameter PaperRunQuery);
 * an unknown account or run is 404 ACCOUNT_NOT_FOUND / PAPER_RUN_NOT_FOUND.
 * ASUMSI: the "issue" names of the 400 details (REQUIRED, INVALID_ID) are invented.
 */
export function resolveScope(rawAccountId, accountLocation, search, trading = DEMO_TRADING) {
  if (rawAccountId === null) {
    return { response: validationError([fieldIssue(accountLocation, 'accountId', 'REQUIRED', 'accountId is required.')]) };
  }
  const accountId = parseId(rawAccountId);
  if (accountId === null) {
    return { response: validationError([fieldIssue(accountLocation, 'accountId', 'INVALID_ID', 'accountId must be a positive whole number.')]) };
  }

  const rawRun = search.get('paperRunId');
  let paperRunId = null;
  if (rawRun !== null) {
    const parsed = parseId(rawRun);
    if (parsed === null) {
      return { response: validationError([fieldIssue('query', 'paperRunId', 'INVALID_ID', 'paperRunId must be a positive whole number.')]) };
    }
    paperRunId = parsed;
  }

  if (!trading.ownsAccount(accountId)) return { response: notFound('ACCOUNT_NOT_FOUND', 'The account was not found.') };
  const run = trading.run(accountId, paperRunId);
  if (!run) return { response: notFound('PAPER_RUN_NOT_FOUND', 'The simulation run was not found.') };
  return { accountId, run };
}
