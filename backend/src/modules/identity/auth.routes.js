/**
 * Routes for signing in and out, and for the signed-in user's profile.
 *
 *   POST /api/v1/auth/register   public, rate-limited
 *   POST /api/v1/auth/login      public, rate-limited
 *   POST /api/v1/auth/refresh    public (needs a refresh token), origin-checked
 *   POST /api/v1/auth/logout     signed in, origin-checked
 *   GET  /api/v1/me              signed in
 */
import { Router } from 'express';
import { validate } from '../../middleware/validate.js';
import { loginRateLimit } from '../../middleware/rateLimit.js';
import { requireAllowedOrigin } from '../../middleware/requireAllowedOrigin.js';
import { loginBodySchema, refreshBodySchema, registerBodySchema } from './auth.schemas.js';

/**
 * @param {object} deps
 * @param {object} deps.controller  auth controller
 * @param {Function} deps.authenticate  middleware that requires a signed-in user
 * @param {object} deps.config
 */
export function createAuthRouter({ controller, authenticate, config }) {
  const router = Router();
  const limitSignIn = loginRateLimit(config.auth.loginRateLimitPer15Min);
  const checkOrigin = requireAllowedOrigin(config.http.corsOrigins);

  router.post('/auth/register', limitSignIn, validate({ body: registerBodySchema }), controller.register);
  router.post('/auth/login', limitSignIn, validate({ body: loginBodySchema }), controller.login);
  router.post('/auth/refresh', checkOrigin, validate({ body: refreshBodySchema }), controller.refresh);
  router.post('/auth/logout', checkOrigin, authenticate, controller.logout);
  router.get('/me', authenticate, controller.me);

  return router;
}
