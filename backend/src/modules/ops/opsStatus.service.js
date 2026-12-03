/**
 * Operations status (developer guide 20.1 and its "initial alerts").
 *
 *   GET /api/v1/staff/ops/status    roles: TRADING_OPS, SECURITY_OPS or ADMIN
 *
 * Shows the backlogs that tell whether the worker keeps up, plus the data check and the
 * connection pool. `attention` lists what needs a person now:
 *
 *   OUTBOX_DEAD            an event gave up after all attempts
 *   OUTBOX_BACKLOG         an event has waited longer than ATTENTION_AFTER_SECONDS
 *   OUTBOX_EXPIRED_CLAIMS  a worker claimed events and stopped (the next tick takes them over)
 *   SETTLEMENT_OVERDUE     a settlement is still PENDING longer than ATTENTION_AFTER_SECONDS after due
 *   UNKNOWN_ORDERS         an order has been UNKNOWN longer than ATTENTION_AFTER_SECONDS
 *   DATA_VIOLATIONS        bns_cek_validasi has rows (run `npm run check:data` for details)
 *   POOL_FULL              every database connection is in use right now
 *
 * The worker's own liveness is on its health port (/health/ready); a backlog that keeps growing
 * here is how the API side notices a stopped worker.
 */

export const ATTENTION_AFTER_SECONDS = 300;

const ageSeconds = (iso, now) => (iso ? Math.max(0, Math.floor((now.getTime() - new Date(iso).getTime()) / 1000)) : null);

export function createOpsStatusService({ db, repository, clock, marketConfig, poolMax }) {
  return {
    async getStatus() {
      const now = clock.now();
      const { backlogs, violations } = await db.withReadOnlySnapshot(async (connection) => ({
        backlogs: await repository.readBacklogs(connection, { datasetId: marketConfig.datasetId, now: now.toISOString() }),
        violations: await repository.countValidationViolations(connection),
      }));
      const pool = { ...(db.poolStatistics?.() ?? {}), max: poolMax };

      const outboxOldestAge = ageSeconds(backlogs.outbox.oldestDueAt, now);
      const settlementOldestAge = ageSeconds(backlogs.settlements.oldestDueAt, now);
      const unknownOldestAge = ageSeconds(backlogs.unknownOrders.oldestSince, now);
      const late = (age) => age !== null && age > ATTENTION_AFTER_SECONDS;

      const attention = [
        backlogs.outbox.dead > 0 && 'OUTBOX_DEAD',
        late(outboxOldestAge) && 'OUTBOX_BACKLOG',
        backlogs.outbox.expiredClaims > 0 && 'OUTBOX_EXPIRED_CLAIMS',
        late(settlementOldestAge) && 'SETTLEMENT_OVERDUE',
        late(unknownOldestAge) && 'UNKNOWN_ORDERS',
        violations > 0 && 'DATA_VIOLATIONS',
        pool.inUse !== undefined && pool.inUse >= poolMax && 'POOL_FULL',
      ].filter(Boolean);

      return {
        asOf: now.toISOString(),
        attention,
        attentionAfterSeconds: ATTENTION_AFTER_SECONDS,
        outbox: { ...backlogs.outbox, oldestDueAgeSeconds: outboxOldestAge },
        settlements: { ...backlogs.settlements, oldestDueAgeSeconds: settlementOldestAge },
        unknownOrders: { ...backlogs.unknownOrders, oldestAgeSeconds: unknownOldestAge },
        market: { ...backlogs.market, newestQuoteAgeSeconds: ageSeconds(backlogs.market.newestQuoteAt, now) },
        validation: { violations },
        databasePool: pool,
      };
    },
  };
}
