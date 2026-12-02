/**
 * Holdings route (signed-in owner).
 *
 *   GET /api/v1/accounts/:accountId/positions?paperRunId=
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { idParam } from '../../shared/schemas.js';

const params = z.object({ accountId: idParam }).strict();
const query = z.object({ paperRunId: idParam.optional() }).strict();

export function createPositionsRouter({ positionsService, authenticate }) {
  const router = Router();
  router.get('/accounts/:accountId/positions', authenticate, validate({ params, query }), async (req, res) => {
    res.json(
      await positionsService.listPositions({
        userId: req.auth.userId,
        accountId: req.valid.params.accountId,
        paperRunId: req.valid.query.paperRunId,
      }),
    );
  });
  return router;
}
