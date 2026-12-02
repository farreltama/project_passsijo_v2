/**
 * Requires an `Idempotency-Key` header on routes that move money or create records.
 *
 * The key is a UUID the client creates once per intent (for example "buy 100 BNSA at 5,400") and
 * sends again unchanged when it retries. A changed intent must use a new key.
 * The checked key is put on `req.idempotencyKey`.
 */
import { badRequest } from '../shared/errors.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function requireIdempotencyKey() {
  return (req, _res, next) => {
    const key = req.headers['idempotency-key'];
    if (!key) {
      return next(badRequest('IDEMPOTENCY_KEY_REQUIRED', 'Send an Idempotency-Key header (a UUID) with this request.'));
    }
    if (!UUID.test(key)) {
      return next(badRequest('IDEMPOTENCY_KEY_INVALID', 'The Idempotency-Key header must be a UUID.'));
    }
    req.idempotencyKey = key.toLowerCase();
    return next();
  };
}

/**
 * Sends the result of an idempotent action. Replays carry `Idempotency-Replayed: true`, and error
 * bodies get this request's id (the stored copy has none).
 */
export function sendIdempotentResult(req, res, result, extraHeaders = {}) {
  if (result.replayed) res.setHeader('Idempotency-Replayed', 'true');
  for (const [name, value] of Object.entries(extraHeaders)) res.setHeader(name, value);
  const body = result.body?.error ? { error: { ...result.body.error, requestId: req.id } } : result.body;
  res.status(result.httpStatus).json(body);
}
