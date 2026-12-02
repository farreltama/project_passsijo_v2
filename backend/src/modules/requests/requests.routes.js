/**
 * Lets a client find out what happened to a request it is not sure about (for example after a
 * network timeout), without sending it again.
 *
 *   GET /api/v1/requests/{idempotencyKey}?operation=PLACE_ORDER
 *
 * Returns the stored outcome for the signed-in user only. 404 means "no finished result yet";
 * if the first attempt is still running, ask again shortly, and never retry with a NEW key.
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { notFound } from '../../shared/errors.js';

const params = z.object({ idempotencyKey: z.uuid().transform((key) => key.toLowerCase()) }).strict();
const query = z
  .object({ operation: z.enum(['PLACE_ORDER', 'CANCEL_ORDER', 'TOP_UP', 'WITHDRAW', 'RESET_RUN', 'OPEN_ACCOUNT']) })
  .strict();

export function createRequestsRouter({ idempotencyService, authenticate }) {
  const router = Router();
  router.get('/requests/:idempotencyKey', authenticate, validate({ params, query }), async (req, res) => {
    const receipt = await idempotencyService.findReceipt({
      userId: req.auth.userId,
      operation: req.valid.query.operation,
      idempotencyKey: req.valid.params.idempotencyKey,
    });
    if (!receipt) {
      throw notFound('REQUEST_NOT_FOUND', 'No finished request with this key yet. If it was just sent, check again shortly.');
    }
    res.json({
      operation: receipt.operation,
      idempotencyKey: receipt.idempotencyKey,
      outcome: receipt.outcome,
      httpStatus: receipt.httpStatus,
      response: receipt.responseBody,
      resourceType: receipt.resourceType,
      resourceKey: receipt.resourceKey,
      completedAt: receipt.completedAt,
    });
  });
  return router;
}
