/**
 * Rejects request bodies that are not JSON with HTTP 415.
 *
 * Without this, a body sent as text/plain would simply be ignored and the client would get a
 * confusing validation error instead of "wrong content type".
 */
import { AppError } from '../shared/errors.js';

const METHODS_WITH_BODY = new Set(['POST', 'PUT', 'PATCH']);

export function requireJson() {
  return (req, _res, next) => {
    const hasBody = Number(req.headers['content-length'] ?? 0) > 0 || req.headers['transfer-encoding'] !== undefined;
    if (METHODS_WITH_BODY.has(req.method) && hasBody && !req.is('application/json')) {
      return next(new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the request body as application/json.'));
    }
    return next();
  };
}
