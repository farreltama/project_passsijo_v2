/**
 * Writes events to the transactional outbox (BNS_OUTBOX_EVENT).
 *
 * An event is inserted in the SAME transaction as the business change it describes, so it can
 * never be lost or sent for a change that was rolled back. The background worker (slice B2)
 * picks events up later, for example to send notifications. `dedupeKey` is unique, so the same
 * event cannot be queued twice.
 */
import { sqlTimestampParam as tsParam } from '../../shared/time.js';

export const outboxRepository = {
  async addEvent(connection, { aggregateType, aggregateKey, eventType, dedupeKey, payload, availableAt }) {
    await connection.execute(
      `INSERT INTO bns_outbox_event (aggregate_type, aggregate_key, event_type, dedupe_key, payload, available_at, attempt_count, status)
       VALUES (:aggregateType, :aggregateKey, :eventType, :dedupeKey, :payload, ${tsParam('availableAt')}, 0, 'PENDING')`,
      {
        aggregateType,
        aggregateKey: String(aggregateKey),
        eventType,
        dedupeKey,
        payload: JSON.stringify({ ...payload, sim: true }),
        availableAt,
      },
    );
  },
};
