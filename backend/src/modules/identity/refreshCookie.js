/**
 * The cookies used by browser (WEB) clients.
 *
 * - `bions_refresh`: the refresh token. Browsers keep it in an HttpOnly cookie, so page
 *   JavaScript cannot read it. Mobile apps receive the refresh token in the response body and
 *   keep it in secure device storage.
 * - `bions_device` (slice E1): the browser's device key. The server makes it at the first sign-in
 *   and keeps only its hash; a browser with a TRUSTED key needs no sign-in code. Mobile apps make
 *   their own key and send it in the body.
 *
 * Both cookies are only sent to /api/v1/auth routes and only to our own site (SameSite=Strict).
 */
export const REFRESH_COOKIE_NAME = 'bions_refresh';
export const REFRESH_COOKIE_PATH = '/api/v1/auth';
export const DEVICE_COOKIE_NAME = 'bions_device';

/** Browsers keep a cookie at most about 400 days; the key is renewed at every sign-in. */
const DEVICE_COOKIE_MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

/** Options for res.cookie(). `secure` is true in production (HTTPS only). */
export const refreshCookieOptions = ({ secure, expiresAt }) => ({
  httpOnly: true,
  secure,
  sameSite: 'strict',
  path: REFRESH_COOKIE_PATH,
  expires: expiresAt,
});

/** Options for the device cookie. */
export const deviceCookieOptions = ({ secure }) => ({
  httpOnly: true,
  secure,
  sameSite: 'strict',
  path: REFRESH_COOKIE_PATH,
  maxAge: DEVICE_COOKIE_MAX_AGE_MS,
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
