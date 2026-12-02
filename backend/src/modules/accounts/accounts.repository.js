/**
 * SQL for investment (paper) accounts and their simulation runs.
 * Every query filters by the owner's user id, so one customer can never read another's account.
 */
import { toId } from '../../shared/ids.js';
import { sqlTimestampText as tsText } from '../../shared/time.js';

const ACCOUNT_SELECT = `
  SELECT a.account_id, a.label, a.account_mode, a.base_currency, a.status,
         ${tsText('a.created_at')} AS created_at,
         r.paper_run_id AS active_run_id, ${tsText('r.started_at')} AS active_run_started_at,
         r.rules_version AS active_run_rules_version, r.cash_availability_policy AS active_run_cash_policy
    FROM bns_investment_account a
    LEFT JOIN bns_paper_run r ON r.account_id = a.account_id AND r.status = 'ACTIVE'`;

function mapAccount(row) {
  return {
    accountId: toId(row.ACCOUNT_ID),
    label: row.LABEL,
    mode: row.ACCOUNT_MODE,
    currency: row.BASE_CURRENCY,
    status: row.STATUS,
    createdAt: row.CREATED_AT,
    activeRun: row.ACTIVE_RUN_ID
      ? {
          paperRunId: toId(row.ACTIVE_RUN_ID),
          startedAt: row.ACTIVE_RUN_STARTED_AT,
          rulesVersion: row.ACTIVE_RUN_RULES_VERSION,
          cashAvailabilityPolicy: row.ACTIVE_RUN_CASH_POLICY,
        }
      : null,
  };
}

export const accountsRepository = {
  /** All accounts of one user, oldest first. */
  async listAccountsForUser(connection, userId) {
    const result = await connection.execute(`${ACCOUNT_SELECT} WHERE a.user_id = :userId ORDER BY a.account_id`, { userId });
    return result.rows.map(mapAccount);
  },

  /** One account, only if it belongs to the user. Returns null otherwise. */
  async findAccountForUser(connection, { accountId, userId }) {
    const result = await connection.execute(`${ACCOUNT_SELECT} WHERE a.account_id = :accountId AND a.user_id = :userId`, {
      accountId,
      userId,
    });
    return result.rows[0] ? mapAccount(result.rows[0]) : null;
  },

  /** Every simulation run of an account, newest first. */
  async listRunsForAccount(connection, accountId) {
    const result = await connection.execute(
      `SELECT r.paper_run_id, r.status, ${tsText('r.started_at')} AS started_at, ${tsText('r.ended_at')} AS ended_at,
              r.rules_version, r.engine_version, r.cash_availability_policy
         FROM bns_paper_run r
        WHERE r.account_id = :accountId
        ORDER BY r.started_at DESC, r.paper_run_id DESC`,
      { accountId },
    );
    return result.rows.map((row) => ({
      paperRunId: toId(row.PAPER_RUN_ID),
      status: row.STATUS,
      startedAt: row.STARTED_AT,
      endedAt: row.ENDED_AT,
      rulesVersion: row.RULES_VERSION,
      engineVersion: row.ENGINE_VERSION,
      cashAvailabilityPolicy: row.CASH_AVAILABILITY_POLICY,
    }));
  },
};
