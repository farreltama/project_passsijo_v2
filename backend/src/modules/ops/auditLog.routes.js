/**
 * Staff route for the audit log (the "Log audit" page of the staff console).
 *
 *   GET /api/v1/staff/audit-events    roles: COMPLIANCE, SECURITY_OPS or ADMIN
 *       ?action=&resourceType=&resourceKey=&actorUserId=&from=&to=&page=&pageSize=
 *
 * Read-only, newest first. Audit rows are append-only and their metadata is already redacted when
 * written (audit.repository.js), so it is shown as stored.
 */
import { Router } from 'express';
import { z } from 'zod';
import { requireStaffRole } from '../../middleware/requireStaffRole.js';
import { validate } from '../../middleware/validate.js';
import { pageQuerySchema, pageResponse } from '../../shared/pagination.js';
import { idParam } from '../../shared/schemas.js';

export const AUDIT_READER_ROLES = ['COMPLIANCE', 'SECURITY_OPS', 'ADMIN'];

const code = z.string().trim().toUpperCase().regex(/^[A-Z][A-Z0-9_]{1,59}$/, 'Use an action code, for example USER_SUSPENDED.');
const listQuery = pageQuerySchema
  .extend({
    action: code.optional(),
    resourceType: z.string().trim().regex(/^[a-z][a-z0-9_]{1,59}$/, 'Use a resource type, for example app_user.').optional(),
    resourceKey: z.string().trim().min(1).max(120).optional(),
    actorUserId: idParam.optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
  })
  .refine((query) => !query.from || !query.to || query.from <= query.to, { path: ['from'], message: '`from` must not be after `to`.' });

export function createAuditLogRouter({ auditLogService, authService, authenticate, config }) {
  const router = Router();
  router.get(
    '/staff/audit-events',
    authenticate,
    requireStaffRole({ authService, config }, ...AUDIT_READER_ROLES),
    validate({ query: listQuery }),
    async (req, res) => {
      const { page, pageSize, ...filter } = req.valid.query;
      const result = await auditLogService.list({ ...filter, page: { page, pageSize } });
      res.json(pageResponse(result.data, { page, pageSize }, result.total));
    },
  );
  return router;
}
