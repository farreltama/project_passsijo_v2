/**
 * Writes one log line when each request ends.
 *
 * Logged: request id, method, route pattern (for example /api/v1/accounts/:accountId), status and
 * duration. Not logged: query strings, bodies, headers or tokens, because they can hold personal
 * data or secrets.
 */
export function requestLogger(logger) {
  return (req, res, next) => {
    const started = process.hrtime.bigint();
    let written = false;

    const write = (event) => {
      if (written) return;
      written = true;
      const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
      // Use the route pattern, not the real URL, so ids and query strings never reach the log.
      const route = req.route ? `${req.baseUrl}${req.route.path}` : 'unmatched';
      logger.info({
        event,
        requestId: req.id,
        method: req.method,
        route,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 10) / 10,
      });
    };

    res.on('finish', () => write('http_request'));
    // "close" without "finish" means the client went away before the response was complete.
    res.on('close', () => write('http_request_aborted'));
    next();
  };
}
