/**
 * HTTP layer for accounts. The service already returns API-shaped objects (camelCase, no
 * internal columns), so the controller only chooses the response format.
 */
import { sendIdempotentResult } from '../../middleware/requireIdempotencyKey.js';

export function createAccountsController({ accountsService }) {
  return {
    /** GET /accounts */
    async list(req, res) {
      const accounts = await accountsService.listMyAccounts(req.auth.userId);
      res.json({ data: accounts });
    },

    /** GET /accounts/:accountId */
    async get(req, res) {
      const account = await accountsService.getMyAccount(req.auth.userId, req.valid.params.accountId);
      res.json(account);
    },

    /** POST /accounts (Idempotency-Key required) */
    async open(req, res) {
      const result = await accountsService.openAccount({
        userId: req.auth.userId,
        userRole: req.auth.role,
        idempotencyKey: req.idempotencyKey,
        label: req.valid.body.label,
      });
      sendIdempotentResult(req, res, result, { Location: `/api/v1/accounts/${result.body.accountId}` });
    },

    /** GET /accounts/:accountId/cash?paperRunId= */
    async cash(req, res) {
      res.json(
        await accountsService.getCash({
          userId: req.auth.userId,
          accountId: req.valid.params.accountId,
          paperRunId: req.valid.query.paperRunId,
        }),
      );
    },

    /** POST /accounts/:accountId/runs (Idempotency-Key required): reset the simulation */
    async resetRun(req, res) {
      const result = await accountsService.resetRun({
        userId: req.auth.userId,
        accountId: req.valid.params.accountId,
        idempotencyKey: req.idempotencyKey,
        expectedPaperRunId: req.valid.body.currentPaperRunId,
        requestId: req.id,
      });
      sendIdempotentResult(req, res, result);
    },
  };
}
