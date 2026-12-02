/**
 * Checks the request against Zod schemas before the controller runs.
 *
 * Usage in a route file:
 *   router.get('/accounts/:accountId', validate({ params: accountParamsSchema }), controller.getAccount);
 *
 * The checked (and converted) values are put on `req.valid.params`, `req.valid.query` and
 * `req.valid.body`. Controllers read from `req.valid`, never from the raw request.
 * Schemas should use `.strict()`, so unknown fields such as "role" or "balance" are rejected.
 */
import { badRequest } from '../shared/errors.js';

/** Turns Zod issues into the safe `details` list of the error response. */
function toDetails(location, issues) {
  return issues.map((issue) => ({
    location,
    field: issue.path.join('.') || null,
    issue: issue.code === 'unrecognized_keys' ? `UNKNOWN_FIELD:${issue.keys.join(',')}` : issue.code.toUpperCase(),
    message: issue.message,
  }));
}

export function validate({ params, query, body } = {}) {
  return (req, _res, next) => {
    const details = [];
    const valid = {};
    for (const [location, schema, value] of [
      ['params', params, req.params],
      ['query', query, req.query],
      ['body', body, req.body ?? {}],
    ]) {
      if (!schema) continue;
      const result = schema.safeParse(value);
      if (result.success) valid[location] = result.data;
      else details.push(...toDetails(location, result.error.issues));
    }
    if (details.length > 0) {
      return next(badRequest('VALIDATION_FAILED', 'Please check the highlighted fields.', details));
    }
    req.valid = valid;
    return next();
  };
}
