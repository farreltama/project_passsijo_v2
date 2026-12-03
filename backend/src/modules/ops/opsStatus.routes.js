/**
 * Staff route for the operations status page.
 *
 *   GET /api/v1/staff/ops/status    roles: TRADING_OPS, SECURITY_OPS or ADMIN
 *
 * Read-only. See opsStatus.service.js for what each number and attention code means.
 */
import { Router } from 'express';
import { requireStaffRole } from '../../middleware/requireStaffRole.js';

export function createOpsStatusRouter({ opsStatusService, authService, authenticate, config }) {
  const router = Router();
  router.get(
    '/staff/ops/status',
    authenticate,
    requireStaffRole({ authService, config }, 'TRADING_OPS', 'SECURITY_OPS', 'ADMIN'),
    async (_req, res) => {
      res.json({ environment: config.bionsEnv, ...(await opsStatusService.getStatus()) });
    },
  );
  return router;
}
