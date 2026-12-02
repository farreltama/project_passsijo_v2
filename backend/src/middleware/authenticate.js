/**
 * Requires a valid sign-in for the route.
 *
 * Steps:
 * 1. Read the `Authorization: Bearer <access token>` header.
 * 2. Verify the JWT signature, issuer, audience, algorithm and expiry.
 * 3. Load the server-side session named in the token. A token alone is not enough: if the user
 *    logged out or the session was revoked, the request is refused even though the token is
 *    still inside its 15 minutes.
 *
 * On success, `req.auth` holds { userId, sessionId, username, role, mfaVerifiedAt }.
 */
import { unauthorized } from '../shared/errors.js';

export function authenticate({ tokens, authService }) {
  return async (req, _res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw unauthorized('AUTH_REQUIRED', 'Please sign in.');
    }
    const claims = tokens.verifyAccessToken(token);
    req.auth = await authService.resolveSession(claims);
    next();
  };
}
