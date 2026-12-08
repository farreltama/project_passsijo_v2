/**
 * Order routes (signed-in owner).
 *
 *   POST /api/v1/orders                       place a LIMIT DAY order        (Idempotency-Key)
 *   POST /api/v1/orders/preview               the same checks and estimate, nothing written
 *   GET  /api/v1/orders?accountId=&paperRunId=&status=&page=&pageSize=
 *   GET  /api/v1/orders/:orderId               order with history, reservation and fills
 *   POST /api/v1/orders/:orderId/cancel        cancel the open part           (Idempotency-Key)
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireIdempotencyKey, sendIdempotentResult } from '../../middleware/requireIdempotencyKey.js';
import { validate } from '../../middleware/validate.js';
import { pageQuerySchema, pageResponse } from '../../shared/pagination.js';
import { idParam, positiveMoney, safeId } from '../../shared/schemas.js';

const ORDER_STATUSES = ['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'FILLED', 'CANCELED', 'REJECTED', 'EXPIRED', 'UNKNOWN'];

/** Body of POST /orders. `.strict()` rejects extra fields such as "status" or "fee". */
export const placeOrderBody = z
  .object({
    accountId: safeId,
    paperRunId: safeId,
    instrumentId: safeId,
    side: z.enum(['BUY', 'SELL']),
    orderType: z.literal('LIMIT'),
    quantity: safeId,
    limitPrice: positiveMoney,
    timeInForce: z.literal('DAY'),
  })
  .strict();

const orderParams = z.object({ orderId: idParam }).strict();
const listQuery = pageQuerySchema
  .extend({ accountId: idParam, paperRunId: idParam.optional(), status: z.enum(ORDER_STATUSES).optional() })
  .strict();
const cancelBody = z.object({ expectedVersion: z.number().int().min(0).optional() }).strict();

export function createTradingRouter({ tradingService, authenticate }) {
  const router = Router();
  const idempotent = requireIdempotencyKey();

  router.post('/orders', authenticate, idempotent, validate({ body: placeOrderBody }), async (req, res) => {
    const result = await tradingService.placeOrder({ userId: req.auth.userId, idempotencyKey: req.idempotencyKey, order: req.valid.body });
    sendIdempotentResult(req, res, result, result.body.orderId ? { Location: `/api/v1/orders/${result.body.orderId}` } : {});
  });

  // Same body as POST /orders; no Idempotency-Key, nothing is written.
  router.post('/orders/preview', authenticate, validate({ body: placeOrderBody }), async (req, res) => {
    res.json(await tradingService.previewOrder({ userId: req.auth.userId, order: req.valid.body }));
  });

  router.get('/orders', authenticate, validate({ query: listQuery }), async (req, res) => {
    const { page, pageSize, accountId, paperRunId, status } = req.valid.query;
    const result = await tradingService.listOrders({ userId: req.auth.userId, accountId, paperRunId, status, page: { page, pageSize } });
    res.json({ ...pageResponse(result.data, { page, pageSize }, result.total), paperRunId: result.paperRunId });
  });

  router.get('/orders/:orderId', authenticate, validate({ params: orderParams }), async (req, res) => {
    res.json(await tradingService.getOrder({ userId: req.auth.userId, orderId: req.valid.params.orderId }));
  });

  router.post('/orders/:orderId/cancel', authenticate, idempotent, validate({ params: orderParams, body: cancelBody }), async (req, res) => {
    const result = await tradingService.cancelOrder({
      userId: req.auth.userId,
      orderId: req.valid.params.orderId,
      idempotencyKey: req.idempotencyKey,
      expectedVersion: req.valid.body.expectedVersion,
    });
    sendIdempotentResult(req, res, result);
  });

  return router;
}
