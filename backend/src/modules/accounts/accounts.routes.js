/**
 * Account routes (signed-in users). An account is opened by an approved application
 * (POST /api/v1/applications, onboarding module, slice C3).
 *
 *   GET  /api/v1/accounts                       my paper accounts with their active run
 *   GET  /api/v1/accounts/:accountId            one of my accounts with all its runs
 *   GET  /api/v1/accounts/:accountId/cash       cash and buying power of a run
 *   POST /api/v1/accounts/:accountId/runs       reset: start a fresh run       (Idempotency-Key)
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireIdempotencyKey } from '../../middleware/requireIdempotencyKey.js';
import { validate } from '../../middleware/validate.js';
import { idParam } from '../../shared/schemas.js';

const accountParams = z.object({ accountId: idParam }).strict();
const runQuery = z.object({ paperRunId: idParam.optional() }).strict();
// The client says which run it is resetting, so a stale screen cannot reset the wrong run.
const resetBody = z.object({ currentPaperRunId: z.number().int().positive().max(Number.MAX_SAFE_INTEGER) }).strict();

export function createAccountsRouter({ controller, authenticate }) {
  const router = Router();
  const idempotent = requireIdempotencyKey();
  router.get('/accounts', authenticate, controller.list);
  router.get('/accounts/:accountId', authenticate, validate({ params: accountParams }), controller.get);
  router.get('/accounts/:accountId/cash', authenticate, validate({ params: accountParams, query: runQuery }), controller.cash);
  router.post('/accounts/:accountId/runs', authenticate, idempotent, validate({ params: accountParams, body: resetBody }), controller.resetRun);
  return router;
}
