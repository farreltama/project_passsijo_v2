/**
 * The one place that turns errors into HTTP responses.
 *
 * Every error response has the same shape:
 *   { "error": { "code": "VALIDATION_FAILED", "message": "...", "details": [...], "requestId": "..." } }
 *
 * Known errors (AppError, bad JSON, body too large, database down) get their own status and code.
 * Anything else becomes a generic 500. Stack traces, SQL, Oracle messages and tokens are never
 * sent to the client; they only go to the log, by request id.
 */
import { AppError } from '../shared/errors.js';
import { isDatabaseUnavailable } from '../db/oracleErrors.js';

/** Maps any thrown value to an AppError the client may see. */
function toPublicError(error) {
  if (error instanceof AppError) return error;

  // Errors raised by express.json() while reading the body.
  if (error?.type === 'entity.parse.failed') return new AppError(400, 'MALFORMED_JSON', 'The request body is not valid JSON.');
  if (error?.type === 'entity.too.large') return new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large.');
  if (error?.type === 'encoding.unsupported' || error?.type === 'charset.unsupported') {
    return new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the request body as UTF-8 JSON.');
  }

  if (error?.code === 'OUTCOME_UNCONFIRMED') {
    return new AppError(503, 'OUTCOME_UNCONFIRMED', 'We could not confirm whether your request was saved. Please check before trying again.');
  }
  if (isDatabaseUnavailable(error)) {
    return new AppError(503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable. Please try again shortly.');
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on our side.');
}

export function errorHandler(logger) {
  // Express recognises an error handler by its four arguments.
  return (error, req, res, next) => {
    const publicError = toPublicError(error);

    if (publicError.status >= 500) {
      // Full detail goes to the log only (the logger hides secret fields).
      logger.error({
        event: 'request_failed',
        requestId: req.id,
        code: publicError.code,
        errorName: error?.name,
        errorCode: error?.code ?? error?.errorNum,
        errorMessage: error?.message,
        stack: error?.stack,
      });
    }

    // If the response already started, we cannot send a second one. Express's own handler closes it.
    if (res.headersSent) return next(error);

    const body = { code: publicError.code, message: publicError.message, requestId: req.id };
    if (publicError.details !== undefined) body.details = publicError.details;
    return res.status(publicError.status).json({ error: body });
  };
}
