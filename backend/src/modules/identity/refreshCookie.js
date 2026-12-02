/**
 * The refresh-token cookie used by browser (WEB) clients.
 *
 * Browsers keep the refresh token in an HttpOnly cookie, so page JavaScript cannot read it.
 * The cookie is only sent to /api/v1/auth routes and only to our own site (SameSite=Strict).
 * Mobile apps do not use the cookie; they receive the refresh token in the response body and
 * keep it in secure device storage.
 */
export const REFRESH_COOKIE_NAME = 'bions_refresh';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

/** Options for res.cookie(). `secure` is true in production (HTTPS only). */
export const refreshCookieOptions = ({ secure, expiresAt }) => ({
  httpOnly: true,
  secure,
  sameSite: 'strict',
  path: REFRESH_COOKIE_PATH,
  expires: expiresAt,
});

/** Reads one cookie value from the raw Cookie header, without an extra package. */
export function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === name) {
      try {
        return decodeURIComponent(part.slice(separator + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}
