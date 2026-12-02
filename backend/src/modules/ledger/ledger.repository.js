/**
 * SQL for simulation runs and their ledgers.
 *
 * - `createRunWithLedger` builds a new run: the run row, its cash account and its six ledger
 *   accounts. The caller posts the starting cash afterwards with `postJournal`.
 * - `postJournal` writes one balanced journal as POSTED. Posted journals are never changed; a
 *   correction would be a new, reversing journal.
 * - `readCashParts` reads the numbers behind the cash view (see ledger.rules.js).
 *
 * Money is written as whole sen (`:amountSen / 100`) and read as exact strings.
 */
import { returningId } from '../../db/oracle.js';
import { dbToMinor, minorToBind } from '../../shared/money.js';
import { toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam } from '../../shared/time.js';
import { RUN_LEDGER_ACCOUNTS, assertBalanced } from './ledger.rules.js';

export const ledgerRepository = {
  /**
   * Creates an ACTIVE run with its cash account and ledger accounts.
   * The database allows only one ACTIVE run per account (unique index UX_BNS_PAPER_RUN_ACTIVE).
   * @returns {Promise<{ paperRunId: number, cashAccountId: number }>}
   */
  async createRunWithLedger(connection, { accountId, datasetId, engineVersion, policy, seed, startedAt }) {
    const run = await connection.execute(
      `INSERT INTO bns_paper_run (account_id, dataset_id, engine_version, rules_version, seed, status, started_at,
                                  cash_availability_policy, simulation_policy_id)
       VALUES (:accountId, :datasetId, :engineVersion, :rulesVersion, :seed, 'ACTIVE', ${tsParam('startedAt')},
               'SETTLED_ONLY', :policyId)
       RETURNING paper_run_id INTO :id`,
      {
        accountId,
        datasetId,
        engineVersion,
        rulesVersion: policy.versionCode,
        seed,
        startedAt,
        policyId: policy.simulationPolicyId,
        id: returningId(),
      },
    );
    const paperRunId = toId(run.outBinds.id[0]);

    const cash = await connection.execute(
      `INSERT INTO bns_paper_cash_account (paper_run_id, currency) VALUES (:paperRunId, 'IDR')
       RETURNING cash_account_id INTO :id`,
      { paperRunId, id: returningId() },
    );
    const cashAccountId = toId(cash.outBinds.id[0]);

    for (const { code, normalSide } of RUN_LEDGER_ACCOUNTS) {
      await connection.execute(
        `INSERT INTO bns_ledger_account (paper_run_id, paper_cash_account_id, code, currency, normal_side)
         VALUES (:paperRunId, :cashAccountId, :code, 'IDR', :normalSide)`,
        // Only the SETTLED_CASH ledger account points at the cash account.
        { paperRunId, cashAccountId: code === 'SETTLED_CASH' ? cashAccountId : null, code, normalSide },
      );
    }
    return { paperRunId, cashAccountId };
  },

  /**
   * Writes one balanced journal and its lines, already POSTED. Returns the journal id.
   * Throws before writing if the lines do not balance.
   * `eventKey` must be unique within the run (for example "transfer:<key>"); writing the same
   * business event twice fails on the unique constraint instead of doubling the money.
   */
  async postJournal(connection, { paperRunId, eventKey, eventType, effectiveAt, lines }) {
    assertBalanced(lines);
    const journal = await connection.execute(
      `INSERT INTO bns_ledger_journal (paper_run_id, event_key, event_type, status, effective_at, posted_at)
       VALUES (:paperRunId, :eventKey, :eventType, 'POSTED', ${tsParam('effectiveAt')}, ${tsParam('effectiveAt')})
       RETURNING journal_id INTO :id`,
      { paperRunId, eventKey, eventType, effectiveAt, id: returningId() },
    );
    const journalId = toId(journal.outBinds.id[0]);

    for (const [index, line] of lines.entries()) {
      // The ledger account is looked up inside the INSERT, so a line can only use an account of this run.
      const result = await connection.execute(
        `INSERT INTO bns_ledger_entry (journal_id, ledger_account_id, line_no, side, amount)
         SELECT :journalId, la.ledger_account_id, :lineNo, :side, :amountSen / 100
           FROM bns_ledger_account la
          WHERE la.paper_run_id = :paperRunId AND la.code = :code AND la.currency = 'IDR'`,
        { journalId, lineNo: index + 1, side: line.side, amountSen: minorToBind(line.amountMinor), paperRunId, code: line.code },
      );
      if (result.rowsAffected !== 1) throw new Error(`LEDGER_ACCOUNT_MISSING:${line.code}`);
    }
    return journalId;
  },

  /**
   * The numbers behind the cash view of a run, in sen.
   * Call inside `withReadOnlySnapshot` (or under the run lock) so all parts match one moment.
   */
  async readCashParts(connection, { paperRunId, cashAccountId }) {
    const balances = await connection.execute(
      `SELECT la.code, SUM(CASE WHEN e.side = 'DEBIT' THEN e.amount ELSE -e.amount END) AS net
         FROM bns_ledger_entry e
         JOIN bns_ledger_journal j ON j.journal_id = e.journal_id AND j.status = 'POSTED'
         JOIN bns_ledger_account la ON la.ledger_account_id = e.ledger_account_id
        WHERE la.paper_run_id = :paperRunId
        GROUP BY la.code`,
      { paperRunId },
    );
    const net = Object.fromEntries(balances.rows.map((row) => [row.CODE, dbToMinor(row.NET)]));

    const reserved = await connection.execute(
      `SELECT NVL(SUM(r.reserved_cash), 0) AS total
         FROM bns_order_reservation r
         JOIN bns_trade_order o ON o.order_id = r.order_id
        WHERE o.paper_run_id = :paperRunId AND r.status = 'ACTIVE' AND r.cash_account_id IS NOT NULL`,
      { paperRunId },
    );
    const withdrawals = await connection.execute(
      `SELECT NVL(SUM(amount), 0) AS total
         FROM bns_paper_transfer
        WHERE cash_account_id = :cashAccountId AND direction = 'WITHDRAW' AND status = 'REQUESTED'`,
      { cashAccountId },
    );
    return {
      settledCashNet: net.SETTLED_CASH ?? 0n,
      payableNet: net.PAYABLE ?? 0n,
      receivableNet: net.RECEIVABLE ?? 0n,
      reservedForBuys: dbToMinor(reserved.rows[0].TOTAL),
      pendingWithdrawals: dbToMinor(withdrawals.rows[0].TOTAL),
    };
  },
};
