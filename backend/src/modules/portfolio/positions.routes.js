/**
 * Portfolio routes (signed-in owner).
 *
 *   GET /api/v1/accounts/:accountId/positions?paperRunId=     holdings with sellable shares
 *   GET /api/v1/accounts/:accountId/performance?paperRunId=   equity and profit/loss (guide 9.9)
 *
 * Without paperRunId the account's ACTIVE run is used.
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { idParam } from '../../shared/schemas.js';

const params = z.object({ accountId: idParam }).strict();
const query = z.object({ paperRunId: idParam.optional() }).strict();

export function createPositionsRouter({ positionsService, performanceService, authenticate }) {
  const router = Router();
  const target = (req) => ({ userId: req.auth.userId, accountId: req.valid.params.accountId, paperRunId: req.valid.query.paperRunId });

  router.get('/accounts/:accountId/positions', authenticate, validate({ params, query }), async (req, res) => {
    res.json(await positionsService.listPositions(target(req)));
  });
  router.get('/accounts/:accountId/performance', authenticate, validate({ params, query }), async (req, res) => {
    res.json(await performanceService.getPerformance(target(req)));
  });
  return router;
}
