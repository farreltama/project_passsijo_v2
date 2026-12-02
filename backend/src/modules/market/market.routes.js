/**
 * Market data routes (signed-in users).
 *
 *   GET /api/v1/instruments                        list, paged
 *   GET /api/v1/instruments/:instrumentId          one instrument with its current trading rules
 *   GET /api/v1/instruments/:instrumentId/quote    newest synthetic quote, with a stale flag
 *   GET /api/v1/market/sessions/today              today's trading day and intraday phases
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { pageQuerySchema } from '../../shared/pagination.js';
import { idParam } from '../../shared/schemas.js';

const instrumentParams = z.object({ instrumentId: idParam }).strict();

export function createMarketRouter({ controller, authenticate }) {
  const router = Router();
  router.get('/instruments', authenticate, validate({ query: pageQuerySchema }), controller.listInstruments);
  router.get('/instruments/:instrumentId', authenticate, validate({ params: instrumentParams }), controller.getInstrument);
  router.get('/instruments/:instrumentId/quote', authenticate, validate({ params: instrumentParams }), controller.getQuote);
  router.get('/market/sessions/today', authenticate, controller.getTodaySession);
  return router;
}
