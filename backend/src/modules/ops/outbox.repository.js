/**
 * Writes events to the transactional outbox (BNS_OUTBOX_EVENT).
 *
 * An event is inserted in the SAME transaction as the business change it describes, so it can
 * never be lost or sent for a change that was rolled back. The background worker (slice B2)
 * picks events up later, for example to send notifications. `dedupeKey` is unique, so the same
 * event cannot be queued twice.
 */
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam } from '../../shared/time.js';

export const outboxRepository = {
  /**
   * Claims up to `limit` events that are due, for one worker. Due means: PENDING or RETRY whose
   * available_at has passed, or PROCESSING whose lease ran out (its worker probably died).
   *
   * SKIP LOCKED lets several workers claim at the same time without waiting for each other or
   * taking the same event. Each claim raises claim_version; the worker must quote it when it
   * finishes ("fencing"), so a worker whose lease ran out cannot overwrite a newer claim.
   * Call inside a short transaction and commit right away.
   */
  async claimDue(connection, { workerId, now, leaseUntil, limit }) {
    const due = await connection.execute(
      `SELECT outbox_event_id
         FROM bns_outbox_event
        WHERE ((status IN ('PENDING', 'RETRY') AND available_at <= ${tsParam('now')})
               OR (status = 'PROCESSING' AND lease_expires_at < ${tsParam('now')}))
          AND ROWNUM <= :limit
          FOR UPDATE SKIP LOCKED`,
      { now, limit },
    );
    const claimed = [];
    for (const row of due.rows) {
      const id = toId(row.OUTBOX_EVENT_ID);
      await connection.execute(
        `UPDATE bns_outbox_event
            SET status = 'PROCESSING', claimed_by = :workerId, lease_expires_at = ${tsParam('leaseUntil')},
                claim_version = claim_version + 1, attempt_count = attempt_count + 1, last_attempt_at = ${tsParam('now')}
          WHERE outbox_event_id = :id`,
        { id, workerId, leaseUntil, now },
      );
      const event = await connection.execute(
        `SELECT outbox_event_id, aggregate_type, aggregate_key, event_type, dedupe_key, payload, claim_version, attempt_count
           FROM bns_outbox_event WHERE outbox_event_id = :id`,
        { id },
      );
      const e = event.rows[0];
      claimed.push({
        outboxEventId: id,
        aggregateType: e.AGGREGATE_TYPE,
        aggregateKey: e.AGGREGATE_KEY,
        eventType: e.EVENT_TYPE,
        // Stable for the life of the event: handlers pass it on as their idempotency key.
        dedupeKey: e.DEDUPE_KEY,
        payload: JSON.parse(e.PAYLOAD),
        claimVersion: toCount(e.CLAIM_VERSION),
        attemptCount: toCount(e.ATTEMPT_COUNT),
      });
    }
    return claimed;
  },

  /** Marks a claimed event done. Returns false when the claim is no longer ours (fenced out). */
  async markPublished(connection, { outboxEventId, claimVersion, now }) {
    const result = await connection.execute(
      `UPDATE bns_outbox_event
          SET status = 'PUBLISHED', published_at = ${tsParam('now')}, claimed_by = NULL, lease_expires_at = NULL, last_error_code = NULL
        WHERE outbox_event_id = :outboxEventId AND claim_version = :claimVersion AND status = 'PROCESSING'`,
      { outboxEventId, claimVersion, now },
    );
    return result.rowsAffected === 1;
  },

  /**
   * Records a failure: RETRY at `retryAt`, or DEAD when out of attempts (an operator must look).
   * Returns false when the claim is no longer ours.
   */
  async markFailed(connection, { outboxEventId, claimVersion, dead, retryAt, errorCode }) {
    const result = await connection.execute(
      `UPDATE bns_outbox_event
          SET status = :status, available_at = ${tsParam('retryAt')}, claimed_by = NULL, lease_expires_at = NULL,
              last_error_code = :errorCode
        WHERE outbox_event_id = :outboxEventId AND claim_version = :claimVersion AND status = 'PROCESSING'`,
      { outboxEventId, claimVersion, status: dead ? 'DEAD' : 'RETRY', retryAt, errorCode: String(errorCode).slice(0, 40) },
    );
    return result.rowsAffected === 1;
  },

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
