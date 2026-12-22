import { ACCOUNT_ID, MOCK_NOW, STARTING_CASH } from './data/anchor.js';
import { errorResponse, jsonResponse, notFound } from './http.js';
import { openOrderCount } from './orderCancellation.js';
import { elapsedMs } from './orderSimulation.js';
import { findRunNow, replaceRun } from './runState.js';

/**
 * "Mulai run baru" against the mock API (POST /accounts/{accountId}/runs) and its stored outcomes (GET /requests/{key}?operation=RESET_RUN), in memory of THIS page. The runs themselves are in src/mocks/runState.js.
 *
 * WHERE EACH BEHAVIOUR COMES FROM (the same sources as the isolated test mock src/test/newRunMock.js; nothing here proves how the real server behaves):
 *  - OpenAPI: the `Idempotency-Key` header, the REQUIRED strict body `{ currentPaperRunId }`, 201 with `{ accountId, previousPaperRunId, paperRunId, startedAt, rulesVersion, startingCash }`, 409 RUN_RESET_BLOCKED while the run has open orders, 409
 *    PAPER_RUN_CLOSED for a run that is not the active one (both stored and replayed with `Idempotency-Replayed`), and 409 IDEMPOTENCY_KEY_REUSED for the same key with another request;
 *  - backend code (read, never run): the blocker details `[{ blocker, count }]`, the old run ARCHIVED with an end time, the new run ACTIVE with the next id.
 * ASUMSI (demo only): the one blocker counted is OPEN_ORDERS, and an order whose status is UNKNOWN is not counted (it can not be cancelled, so it would block the demo for good). The mock has no reservations, unsettled fills or transfers of its own.
 */

let outcomes = new Map(); // Idempotency-Key -> { fingerprint, status, body }

/** Forgets every stored new-run outcome (tests and the developer controls). */
export function resetRunReset() {
  outcomes = new Map();
}

const fingerprintOf = (accountId, body) => JSON.stringify(['RESET_RUN', accountId, body.currentPaperRunId]);
const isRunBody = (body) => body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length === 1 && Number.isSafeInteger(body.currentPaperRunId) && body.currentPaperRunId > 0;

/** POST /accounts/{accountId}/runs */
export function newRunAnswer(key, accountId, body) {
  if (!key) return errorResponse({ status: 400, code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Send an Idempotency-Key header (a UUID) with this request.' });
  if (!isRunBody(body)) return errorResponse({ status: 400, code: 'VALIDATION_FAILED', message: 'Please check the highlighted fields.' });
  const fingerprint = fingerprintOf(accountId, body);
  const earlier = outcomes.get(key);
  if (earlier) {
    if (earlier.fingerprint !== fingerprint) return errorResponse({ status: 409, code: 'IDEMPOTENCY_KEY_REUSED', message: 'This Idempotency-Key was already used for a different request.' });
    return jsonResponse(earlier.body, { status: earlier.status, headers: { 'Idempotency-Replayed': 'true' } });
  }
  if (accountId !== ACCOUNT_ID) return notFound('ACCOUNT_NOT_FOUND', 'The account was not found.');
  const run = findRunNow(body.currentPaperRunId);
  if (!run) return notFound('PAPER_RUN_NOT_FOUND', 'The simulation run was not found.');
  const refuse = (code, message, details = []) => {
    outcomes.set(key, { fingerprint, status: 409, body: { error: { code, message, details, requestId: 'mock-stored' } } });
    return errorResponse({ status: 409, code, message, details });
  };
  if (run.status !== 'ACTIVE') return refuse('PAPER_RUN_CLOSED', 'This simulation run has ended.');
  const open = openOrderCount(run.paperRunId);
  if (open > 0) return refuse('RUN_RESET_BLOCKED', 'Finish or cancel the open orders of this run first.', [{ blocker: 'OPEN_ORDERS', count: open }]);

  const created = replaceRun(run, new Date(Date.parse(MOCK_NOW) + elapsedMs()).toISOString());
  const answer = { accountId, previousPaperRunId: run.paperRunId, paperRunId: created.paperRunId, startedAt: created.startedAt, rulesVersion: created.rulesVersion, startingCash: STARTING_CASH };
  outcomes.set(key, { fingerprint, status: 201, body: answer });
  return jsonResponse(answer, { status: 201 });
}

/** GET /requests/{key}?operation=RESET_RUN */
export function newRunOutcomeAnswer(key) {
  const found = outcomes.get(key);
  if (!found) return notFound('REQUEST_NOT_FOUND', 'No finished request with this key yet.');
  const done = found.status === 201;
  return jsonResponse({
    operation: 'RESET_RUN', idempotencyKey: key, outcome: done ? 'COMPLETED' : 'REJECTED', httpStatus: found.status, response: found.body,
    resourceType: done ? 'paper_run' : null, resourceKey: done ? String(found.body.paperRunId) : null, completedAt: MOCK_NOW,
  });
}
