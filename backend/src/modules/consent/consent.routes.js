/**
 * Consent routes (signed-in user, own decisions only).
 *
 *   GET  /api/v1/me/consents    every current policy with my standing
 *   POST /api/v1/me/consents    record a decision on the current version of one policy
 *        body: { "purposeCode": "TERMS_ACCEPTANCE", "version": 1, "action": "ACCEPT" }
 *        201 = decision added; 200 = it was already my decision (nothing added)
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';
import { CONSENT_ACTIONS, PURPOSE_CODES } from './consent.rules.js';

const decisionBody = z
  .object({
    purposeCode: z.enum(PURPOSE_CODES),
    version: z.number().int().positive().max(2_147_483_647),
    action: z.enum(CONSENT_ACTIONS),
  })
  .strict();

export function createConsentRouter({ consentService, authenticate }) {
  const router = Router();

  router.get('/me/consents', authenticate, async (req, res) => {
    res.json({ data: await consentService.listMyConsents(req.auth.userId) });
  });

  router.post('/me/consents', authenticate, validate({ body: decisionBody }), async (req, res) => {
    const result = await consentService.recordDecision({ userId: req.auth.userId, ...req.valid.body, requestId: req.id });
    res.status(result.created ? 201 : 200).json(result.consent);
  });

  return router;
}
