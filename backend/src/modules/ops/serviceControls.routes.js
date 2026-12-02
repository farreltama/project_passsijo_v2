/**
 * Staff route for the service switches.
 *
 *   GET /api/v1/staff/ops/service-controls   roles: TRADING_OPS, SECURITY_OPS or ADMIN
 *
 * Read-only in this slice. Changing a switch (with a reason and an audit record) comes later.
 */
import { Router } from 'express';
import { requireStaffRole } from '../../middleware/requireStaffRole.js';

export function createServiceControlsRouter({ serviceControlsService, authService, authenticate, config }) {
  const router = Router();
  router.get(
    '/staff/ops/service-controls',
    authenticate,
    requireStaffRole({ authService, config }, 'TRADING_OPS', 'SECURITY_OPS', 'ADMIN'),
    async (_req, res) => {
      res.json({ environment: config.bionsEnv, data: await serviceControlsService.getCurrentStates() });
    },
  );
  return router;
}
