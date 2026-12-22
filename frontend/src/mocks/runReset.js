import { MOCK_NOW } from './data/anchor.js';
import { errorResponse, jsonResponse, notFound } from './http.js';
import { openOrderCount } from './orderCancellation.js';

/**
 * "Mulai run baru" against the mock API (POST /accounts/{accountId}/runs) and its stored outcomes (GET /requests/{key}?operation=RESET_RUN), in memory of THIS page. The runs themselves are in src/mocks/runState.js (the demo customer's) and
 * src/mocks/onboardingState.js (those of a customer who registered); `trading` says whose (handlers/tradingScope.js).
 *
 * WHERE EACH BEHAVIOUR COMES FROM (the same sources as the isolated test mock src/test/newRunMock.js; nothing here proves how the real server behaves):
 *  - OpenAPI: the `Idempotency-Key` header, the REQUIRED strict body `{ currentPaperRunId }`, 201 with `{ accountId, previousPaperRunId, paperRunId, startedAt, rulesVersion, startingCash }`, 409 RUN_RESET_BLOCKED while the run has open orders, 409
 *    PAPER_RUN_CLOSED for a run that is not the active one (both stored and replayed with `Idempotency-Replayed`), and 409 IDEMPOTENCY_KEY_REUSED for the same key with another request;
 *  - backend code (read, never run): the blocker details `[{ blocker, count }]`, the old run ARCHIVED with an end time, the new run ACTIVE with the next id.
 * ASUMSI (demo only): the one blocker counted is OPEN_ORDERS, and an order whose status is UNKNOWN is not counted (it can not be cancelled, so it would block the demo for good). The mock has no reservations, unsettled fills or transfers of its own.
 */

let outcomes = new Map(); // the customer's Idempotency-Key (trading.slot) -> { fingerprint, status, body }

/** Forgets every stored new-run outcome (tests and the developer controls). */
export function resetRunReset() {
  outcomes = new Map();
}

const fingerprintOf = (accountId, body) => JSON.stringify(['RESET_RUN', accountId, body.currentPaperRunId]);
const isRunBody = (body) => body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 1 && Number.isSafeInteger(body.currentPaperRunId) && body.currentPaperRunId > 0;

/** POST /accounts/{accountId}/runs */
export function newRunAnswer(key, accountId, body, trading) {
  if (!key) return errorResponse({ status: 400, code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Send an Idempotency-Key header (a UUID) with this request.' });
  if (!isRunBody(body)) return errorResponse({ status: 400, code: 'VALIDATION_FAILED', message: 'Please check the highlighted fields.' });
  const fingerprint = fingerprintOf(accountId, body);
  const slot = trading.slot(key);
  const earlier = outcomes.get(slot);
  if (earlier) {
    if (earlier.fingerprint !== fingerprint) return errorResponse({ status: 409, code: 'IDEMPOTENCY_KEY_REUSED', message: 'This Idempotency-Key was already used for a different request.' });
    return jsonResponse(earlier.body, { status: earlier.status, headers: { 'Idempotency-Replayed': 'true' } });
  }
  if (!trading.ownsAccount(accountId)) return notFound('ACCOUNT_NOT_FOUND', 'The account was not found.');
  const run = trading.run(accountId, body.currentPaperRunId);
  if (!run) return notFound('PAPER_RUN_NOT_FOUND', 'The simulation run was not found.');
  const refuse = (code, message, details = []) => {
    outcomes.set(slot, { fingerprint, status: 409, body: { error: { code, message, details, requestId: 'mock-stored' } } });
    return errorResponse({ status: 409, code, message, details });
  };
  if (run.status !== 'ACTIVE') return refuse('PAPER_RUN_CLOSED', 'This simulation run has ended.');
  const open = openOrderCount(run.paperRunId);
  if (open > 0) return refuse('RUN_RESET_BLOCKED', 'Finish or cancel the open orders of this run first.', [{ blocker: 'OPEN_ORDERS', count: open }]);

  const created = trading.startRun(accountId, run, trading.now());
  const answer = { accountId, previousPaperRunId: run.paperRunId, paperRunId: created.paperRunId, startedAt: created.startedAt, rulesVersion: created.rulesVersion, startingCash: trading.startingCash };
  outcomes.set(slot, { fingerprint, status: 201, body: answer });
  return jsonResponse(answer, { status: 201 });
}

/** GET /requests/{key}?operation=RESET_RUN */
export function newRunOutcomeAnswer(key, trading) {
  const found = outcomes.get(trading.slot(key));
  if (!found) return notFound('REQUEST_NOT_FOUND', 'No finished request with this key yet.');
  const done = found.status === 201;
  return jsonResponse({
    operation: 'RESET_RUN', idempotencyKey: key, outcome: done ? 'COMPLETED' : 'REJECTED', httpStatus: found.status, response: found.body,
    resourceType: done ? 'paper_run' : null, resourceKey: done ? String(found.body.paperRunId) : null, completedAt: MOCK_NOW,
  });
}
