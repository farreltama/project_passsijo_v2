/**
 * Deep-link check for the app (slice E1).
 *
 *   POST /api/v1/me/deep-links/check   body { link }: 200 { link, route, params, allowed },
 *                                      400 DEEP_LINK_NOT_ALLOWED when the link is not on the list
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';

const checkBody = z.object({ link: z.string().max(400) }).strict();

export function createDeepLinksRouter({ deepLinksService, authenticate }) {
  const router = Router();

  router.post('/me/deep-links/check', authenticate, validate({ body: checkBody }), async (req, res) => {
    res.json(await deepLinksService.check({ userId: req.auth.userId, role: req.auth.role, link: req.valid.body.link }));
  });

  return router;
}
