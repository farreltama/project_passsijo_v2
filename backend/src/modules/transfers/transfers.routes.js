/**
 * Virtual top-up and withdrawal routes (signed-in owner of the account).
 *
 *   GET  /api/v1/accounts/:accountId/transfers?paperRunId=&page=&pageSize=
 *   POST /api/v1/accounts/:accountId/transfers                              (Idempotency-Key)
 *        body: { "paperRunId": 901, "direction": "TOP_UP" | "WITHDRAW", "amount": "5000000.00" }
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireIdempotencyKey, sendIdempotentResult } from '../../middleware/requireIdempotencyKey.js';
import { validate } from '../../middleware/validate.js';
import { pageQuerySchema, pageResponse } from '../../shared/pagination.js';
import { idParam, positiveMoney, safeId } from '../../shared/schemas.js';

const accountParams = z.object({ accountId: idParam }).strict();
const listQuery = pageQuerySchema.extend({ paperRunId: idParam.optional() }).strict();
const createBody = z
  .object({
    paperRunId: safeId,
    direction: z.enum(['TOP_UP', 'WITHDRAW']),
    amount: positiveMoney,
  })
  .strict();

export function createTransfersRouter({ transfersService, authenticate }) {
  const router = Router();

  router.get('/accounts/:accountId/transfers', authenticate, validate({ params: accountParams, query: listQuery }), async (req, res) => {
    const { page, pageSize, paperRunId } = req.valid.query;
    const result = await transfersService.listTransfers({
      userId: req.auth.userId,
      accountId: req.valid.params.accountId,
      paperRunId,
      page: { page, pageSize },
    });
    res.json({ ...pageResponse(result.data, { page, pageSize }, result.total), paperRunId: result.paperRunId });
  });

  router.post(
    '/accounts/:accountId/transfers',
    authenticate,
    requireIdempotencyKey(),
    validate({ params: accountParams, body: createBody }),
    async (req, res) => {
      const result = await transfersService.createTransfer({
        userId: req.auth.userId,
        accountId: req.valid.params.accountId,
        idempotencyKey: req.idempotencyKey,
        ...req.valid.body,
      });
      sendIdempotentResult(req, res, result);
    },
  );

  return router;
}
