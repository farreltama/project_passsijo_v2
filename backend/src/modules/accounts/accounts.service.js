/**
 * Account rules.
 *
 * Ownership: a customer only sees their own accounts. Asking for someone else's account id gives
 * the same 404 as an id that does not exist, so the response never confirms that it exists.
 */
import { notFound } from '../../shared/errors.js';

export function createAccountsService({ db, repository }) {
  return {
    listMyAccounts(userId) {
      return db.withConnection((connection) => repository.listAccountsForUser(connection, userId));
    },

    async getMyAccount(userId, accountId) {
      return db.withConnection(async (connection) => {
        const account = await repository.findAccountForUser(connection, { accountId, userId });
        if (!account) throw notFound('ACCOUNT_NOT_FOUND', 'Account not found.');
        const runs = await repository.listRunsForAccount(connection, accountId);
        return { ...account, runs };
      });
    },
  };
}
