/**
 * SQL for service switches (BNS_SERVICE_CONTROL_EVENT).
 * The table is append-only: the newest event per service decides whether it is on or off.
 */
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

export const serviceControlsRepository = {
  /** The newest event that is already in effect, for each service, in one environment. */
  async findLatestEvents(connection, { environment, now }) {
    const result = await connection.execute(
      `SELECT service_code, action, ${tsText('effective_at')} AS effective_at, ${tsText('expires_at')} AS expires_at, reason
         FROM (SELECT e.*,
                      ROW_NUMBER() OVER (PARTITION BY e.service_code
                                         ORDER BY e.effective_at DESC, e.service_control_event_id DESC) AS rn
                 FROM bns_service_control_event e
                WHERE e.environment = :environment
                  AND e.effective_at <= ${tsParam('now')})
        WHERE rn = 1`,
      { environment, now },
    );
    return result.rows.map((row) => ({
      serviceCode: row.SERVICE_CODE,
      action: row.ACTION,
      effectiveAt: row.EFFECTIVE_AT,
      expiresAt: row.EXPIRES_AT,
      reason: row.REASON,
    }));
  },
};
