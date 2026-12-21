/**
 * Display preference routes (signed-in user, own preferences only).
 *
 *   GET /api/v1/me/preferences
 *   PUT /api/v1/me/preferences    body: any of { languageCode, hideBalances, textScale, theme, compactLayout }
 *       Fields you leave out keep their value. At least one field is needed.
 */
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../middleware/validate.js';

// 0.85 to 1.50 in steps of 0.01 (NUMBER(3,2)); the guide asks for text scaling up to 1.5x.
const textScale = z
  .number()
  .min(0.85)
  .max(1.5)
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-9, 'Use at most two decimals, for example 1.25.');

const updateBody = z
  .object({
    languageCode: z.enum(['id', 'en']).optional(),
    hideBalances: z.boolean().optional(),
    textScale: textScale.optional(),
    theme: z.enum(['SYSTEM', 'LIGHT', 'DARK']).optional(),
    compactLayout: z.boolean().optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one preference to change.');

export function createPreferencesRouter({ preferencesService, authenticate }) {
  const router = Router();

  router.get('/me/preferences', authenticate, async (req, res) => {
    res.json(await preferencesService.getPreferences(req.auth.userId));
  });

  router.put('/me/preferences', authenticate, validate({ body: updateBody }), async (req, res) => {
    res.json(await preferencesService.updatePreferences(req.auth.userId, req.valid.body));
  });

  return router;
}
