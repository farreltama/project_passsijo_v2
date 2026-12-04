/**
 * Allows a route only for staff who currently hold at least one of the given roles.
 *
 * Must run after `authenticate`. Checks, in order:
 * 1. The user signs in on the STAFF surface (`app_users.role = 'STAFF'`).
 * 2. The session finished the e-mailed code step (every staff sign-in needs one, slice E1).
 * 3. The user has an active grant in BNS_USER_ROLE for one of `roles`
 *    (not revoked, already valid, not expired). Grants are read on every request, so a revoked
 *    role stops working at once.
 *
 * Usage: router.get('/staff/ops/service-controls', requireStaffRole(deps, 'TRADING_OPS', 'ADMIN'), ...)
 */
import { forbidden } from '../shared/errors.js';

// `config` is still accepted so existing callers keep working; no check depends on it any more.
export function requireStaffRole({ authService }, ...roles) {
  return async (req, _res, next) => {
    if (req.auth.role !== 'STAFF') throw forbidden('STAFF_ONLY', 'This action is for staff only.');
    if (!req.auth.mfaVerifiedAt) {
      throw forbidden('MFA_REQUIRED', 'Finish the verification step before using staff tools.');
    }
    const activeRoles = await authService.getActiveStaffRoles(req.auth.userId);
    if (!activeRoles.some((grant) => roles.includes(grant.code))) {
      throw forbidden('ROLE_REQUIRED', `This action needs one of these roles: ${roles.join(', ')}.`);
    }
    req.auth.staffRoles = activeRoles.map((grant) => grant.code);
    next();
  };
}
