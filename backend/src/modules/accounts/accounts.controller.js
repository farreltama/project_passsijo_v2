/**
 * HTTP layer for accounts. The service already returns API-shaped objects (camelCase, no
 * internal columns), so the controller only chooses the response format.
 */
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
  };
}
