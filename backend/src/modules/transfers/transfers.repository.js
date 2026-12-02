/**
 * SQL for virtual top-ups and withdrawals (BNS_PAPER_TRANSFER).
 * The money itself moves in the ledger; this table records the request and its outcome.
 */
import { returningId } from '../../db/oracle.js';
import { dbToMinor, minorToBind, normalizeDecimal } from '../../shared/money.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

/** Shown to the user as the other side of every simulated transfer. Never a real bank account. */
export const SIMULATED_BANK_LABEL = 'Dompet demo wondr (SIM)';

function mapTransfer(row) {
  return {
    transferId: toId(row.PAPER_TRANSFER_ID),
    direction: row.DIRECTION,
    amount: normalizeDecimal(row.AMOUNT),
    status: row.STATUS,
    simulatedBankLabel: row.SIMULATED_BANK_LABEL,
    failureCode: row.FAILURE_CODE,
    failureMessage: row.FAILURE_MESSAGE,
    completedAt: row.COMPLETED_AT,
    failedAt: row.FAILED_AT,
    createdAt: row.CREATED_AT,
  };
}

const TRANSFER_COLUMNS = `
  paper_transfer_id, direction, amount, status, simulated_bank_label, failure_code, failure_message,
  ${tsText('completed_at')} AS completed_at, ${tsText('failed_at')} AS failed_at, ${tsText('created_at')} AS created_at`;

export const transfersRepository = {
  /** Total of COMPLETED top-ups whose completion time is in [from, to). In sen. */
  async sumCompletedTopUps(connection, { cashAccountId, from, to }) {
    const result = await connection.execute(
      `SELECT NVL(SUM(amount), 0) AS total
         FROM bns_paper_transfer
        WHERE cash_account_id = :cashAccountId AND direction = 'TOP_UP' AND status = 'COMPLETED'
          AND completed_at >= ${tsParam('fromTime')} AND completed_at < ${tsParam('toTime')}`,
      { cashAccountId, fromTime: from, toTime: to },
    );
    return dbToMinor(result.rows[0].TOTAL);
  },

  /** A finished transfer. COMPLETED needs `journalId`; FAILED needs `failureCode`. Returns the row. */
  async insertTransfer(connection, { cashAccountId, idempotencyKey, direction, amountMinor, status, journalId, failureCode, failureMessage, now }) {
    const completed = status === 'COMPLETED';
    const result = await connection.execute(
      `INSERT INTO bns_paper_transfer (cash_account_id, idempotency_key, direction, amount, status, journal_id, simulated_bank_label,
                                       failure_code, failure_message, failed_at, completed_at)
       VALUES (:cashAccountId, :idempotencyKey, :direction, :amountSen / 100, :status, :journalId, :label,
               :failureCode, :failureMessage,
               ${completed ? 'NULL' : tsParam('now')}, ${completed ? tsParam('now') : 'NULL'})
       RETURNING paper_transfer_id INTO :id`,
      {
        cashAccountId,
        idempotencyKey,
        direction,
        amountSen: minorToBind(amountMinor),
        status,
        journalId: journalId ?? null,
        label: SIMULATED_BANK_LABEL,
        failureCode: failureCode ?? null,
        failureMessage: failureMessage ? failureMessage.slice(0, 400) : null,
        now,
        id: returningId(),
      },
    );
    return transfersRepository.findTransfer(connection, toId(result.outBinds.id[0]));
  },

  async findTransfer(connection, transferId) {
    const result = await connection.execute(`SELECT ${TRANSFER_COLUMNS} FROM bns_paper_transfer WHERE paper_transfer_id = :transferId`, { transferId });
    return result.rows[0] ? mapTransfer(result.rows[0]) : null;
  },

  async countTransfers(connection, cashAccountId) {
    const result = await connection.execute('SELECT COUNT(*) AS n FROM bns_paper_transfer WHERE cash_account_id = :cashAccountId', { cashAccountId });
    return toCount(result.rows[0].N);
  },

  /** Newest first; transfer id breaks ties so paging is stable. */
  async listTransfers(connection, { cashAccountId, offset, limit }) {
    const result = await connection.execute(
      `SELECT ${TRANSFER_COLUMNS}
         FROM bns_paper_transfer
        WHERE cash_account_id = :cashAccountId
        ORDER BY created_at DESC, paper_transfer_id DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { cashAccountId, offset, limit },
    );
    return result.rows.map(mapTransfer);
  },
};
