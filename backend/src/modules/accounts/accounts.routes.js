/**
 * Account routes (signed-in customers only).
 *
 *   GET /api/v1/accounts               my paper accounts with their active run
 *   GET /api/v1/accounts/:accountId    one of my accounts with all its runs
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { idParam } from '../../shared/schemas.js';

const accountParams = z.object({ accountId: idParam }).strict();

export function createAccountsRouter({ controller, authenticate }) {
  const router = Router();
  router.get('/accounts', authenticate, controller.list);
  router.get('/accounts/:accountId', authenticate, validate({ params: accountParams }), controller.get);
  return router;
}
