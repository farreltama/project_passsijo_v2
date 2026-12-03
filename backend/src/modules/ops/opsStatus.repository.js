/**
 * SQL for the operations status page (developer guide 20.1). Read-only counts, no customer data.
 */
import { toCount } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

export const opsStatusRepository = {
  /**
   * Backlogs that need attention, measured at :now.
   * - outbox: events waiting to be sent (PENDING or RETRY and due), their oldest due time,
   *   events whose claim lease ran out, and DEAD events;
   * - settlements still PENDING after their due time;
   * - orders in UNKNOWN, and since when the oldest one is unknown;
   * - the newest quote of the market dataset.
   */
  async readBacklogs(connection, { datasetId, now }) {
    const result = await connection.execute(
      `SELECT
         (SELECT COUNT(*) FROM bns_outbox_event WHERE status IN ('PENDING', 'RETRY') AND available_at <= ${tsParam('now')}) AS outbox_due,
         (SELECT ${tsText('MIN(available_at)')} FROM bns_outbox_event WHERE status IN ('PENDING', 'RETRY') AND available_at <= ${tsParam('now')}) AS outbox_oldest_due,
         (SELECT COUNT(*) FROM bns_outbox_event WHERE status = 'PROCESSING' AND lease_expires_at < ${tsParam('now')}) AS outbox_expired_claims,
         (SELECT COUNT(*) FROM bns_outbox_event WHERE status = 'DEAD') AS outbox_dead,
         (SELECT COUNT(*) FROM bns_trade_settlement WHERE status = 'PENDING' AND due_at <= ${tsParam('now')}) AS settlements_overdue,
         (SELECT ${tsText('MIN(due_at)')} FROM bns_trade_settlement WHERE status = 'PENDING' AND due_at <= ${tsParam('now')}) AS settlements_oldest_due,
         (SELECT COUNT(*) FROM bns_trade_order WHERE status = 'UNKNOWN') AS unknown_orders,
         (SELECT ${tsText('MIN(uncertain_since)')} FROM bns_trade_order WHERE status = 'UNKNOWN') AS unknown_oldest_since,
         (SELECT ${tsText('MAX(observed_at)')} FROM bns_market_quote WHERE dataset_id = :datasetId) AS newest_quote_at
       FROM dual`,
      { datasetId, now },
    );
    const row = result.rows[0];
    return {
      outbox: {
        due: toCount(row.OUTBOX_DUE),
        oldestDueAt: row.OUTBOX_OLDEST_DUE,
        expiredClaims: toCount(row.OUTBOX_EXPIRED_CLAIMS),
        dead: toCount(row.OUTBOX_DEAD),
      },
      settlements: { overdue: toCount(row.SETTLEMENTS_OVERDUE), oldestDueAt: row.SETTLEMENTS_OLDEST_DUE },
      unknownOrders: { count: toCount(row.UNKNOWN_ORDERS), oldestSince: row.UNKNOWN_OLDEST_SINCE },
      market: { newestQuoteAt: row.NEWEST_QUOTE_AT },
    };
  },

  /** Number of rows in the validation view (0 = healthy data). The view checks 22 rules. */
  async countValidationViolations(connection) {
    const result = await connection.execute('SELECT COUNT(*) AS n FROM bns_cek_validasi');
    return toCount(result.rows[0].N);
  },
};
