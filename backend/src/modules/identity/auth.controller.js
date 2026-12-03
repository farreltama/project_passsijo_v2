/**
 * HTTP layer for sign-in routes and GET /me.
 *
 * Controllers only translate between HTTP and the service: read the checked input from
 * `req.valid`, call the service, choose the status code, headers and cookies. Business rules live
 * in auth.service.js.
 */
import { REFRESH_COOKIE_NAME, readCookie, refreshCookieOptions } from './refreshCookie.js';
import { toProfileResponse, toTokenResponse, toUserResponse } from './auth.mapper.js';

export function createAuthController({ authService, config }) {
  /** Browser clients keep the refresh token in an HttpOnly cookie. */
  const setRefreshCookie = (res, result) =>
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, refreshCookieOptions({
      secure: config.auth.secureCookies,
      expiresAt: new Date(result.refreshTokenExpiresAt),
    }));

  const clearRefreshCookie = (res) =>
    res.clearCookie(REFRESH_COOKIE_NAME, { ...refreshCookieOptions({ secure: config.auth.secureCookies }), expires: undefined });

  return {
    /** POST /auth/register */
    async register(req, res) {
      const user = await authService.register(req.valid.body);
      res.status(201).json(toUserResponse(user));
    },

    /** POST /auth/login */
    async login(req, res) {
      const { clientType } = req.valid.body;
      const result = await authService.login(req.valid.body, { requestId: req.id });
      const isWeb = clientType === 'WEB';
      if (isWeb) setRefreshCookie(res, result);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).json(toTokenResponse(result, { includeRefreshToken: !isWeb }));
    },

    /** POST /auth/refresh. Mobile sends the token in the body; browsers send the cookie. */
    async refresh(req, res) {
      const fromBody = req.valid.body.refreshToken;
      const refreshToken = fromBody ?? readCookie(req, REFRESH_COOKIE_NAME);
      try {
        const result = await authService.refresh({ refreshToken });
        if (!fromBody) setRefreshCookie(res, result);
        res.setHeader('Cache-Control', 'no-store');
        res.status(200).json(toTokenResponse(result, { includeRefreshToken: Boolean(fromBody) }));
      } catch (error) {
        // A refused browser refresh also removes the now useless cookie.
        if (!fromBody) clearRefreshCookie(res);
        throw error;
      }
    },

    /** POST /auth/logout (needs a valid access token) */
    async logout(req, res) {
      await authService.logout({ sessionId: req.auth.sessionId });
      clearRefreshCookie(res);
      res.status(204).end();
    },

    /** GET /me */
    async me(req, res) {
      const profile = await authService.getProfile(req.auth.userId);
      res.json(toProfileResponse(profile));
    },
  };
}
