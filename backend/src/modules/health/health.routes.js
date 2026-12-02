/**
 * Health checks for the platform (load balancer, container runtime, monitoring).
 *
 *   GET /health/live    "the process is running". Never checks the database, so a database
 *                       problem does not make the platform restart the API in a loop.
 *   GET /health/ready   "this instance can take traffic": startup finished, not shutting down,
 *                       and the database answers within a short time. 503 otherwise.
 *
 * Both answers are small on purpose: no versions, hostnames or error details.
 */
import { Router } from 'express';

const READY_CHECK_TIMEOUT_MS = 2000;

/** Resolves with the work's result, or rejects if it takes longer than `ms`. */
function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('READY_CHECK_TIMEOUT')), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * @param {object} deps
 * @param {{ isReady: () => boolean }} deps.readiness
 * @param {{ ping: () => Promise<void> }} deps.db
 */
export function createHealthRouter({ readiness, db }) {
  const router = Router();

  router.get('/health/live', (_req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/health/ready', async (_req, res) => {
    if (!readiness.isReady()) return res.status(503).json({ status: 'not_ready' });
    try {
      await withTimeout(db.ping(), READY_CHECK_TIMEOUT_MS);
      return res.json({ status: 'ready' });
    } catch {
      return res.status(503).json({ status: 'not_ready' });
    }
  });

  return router;
}

/** A small switch that server.js turns on after startup and off when shutting down. */
export function createReadiness() {
  let ready = false;
  return {
    isReady: () => ready,
    setReady: (value) => {
      ready = value;
    },
  };
}
