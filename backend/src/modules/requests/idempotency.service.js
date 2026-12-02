/**
 * Safe retries for requests that move money or create records ("idempotency").
 *
 * The client sends a UUID in the `Idempotency-Key` header and reuses it only when retrying the
 * same intent (for example after a network timeout). This service makes sure the action happens
 * at most once:
 *
 * 1. A receipt for (user, operation, key) already exists?
 *    - same request fingerprint  -> replay the first response (no new action);
 *    - different fingerprint     -> 409 IDEMPOTENCY_KEY_REUSED.
 * 2. Otherwise run the action and store a COMPLETED receipt IN THE SAME TRANSACTION. If the
 *    process crashes, both are saved or neither is.
 * 3. A known business rejection (HTTP 409/422, for example INSUFFICIENT_BUYING_POWER) is stored
 *    as a REJECTED receipt, so retrying the same key gives the same answer. Unexpected errors and
 *    bad input (400) are never stored, so the client can fix them and retry.
 * 4. Two copies of the same request at the same moment: the second waits on the database's
 *    unique constraints, then finds the first one's receipt and replays it.
 */
import { AppError, conflict } from '../../shared/errors.js';
import { isUniqueViolation, violatedConstraint } from '../../db/oracleErrors.js';
import { toDbTimestamp } from '../../shared/time.js';
import { hashRequest } from './requestHash.js';

// Unique constraints that fire when the same request is processed twice at the same time.
const DUPLICATE_REQUEST_CONSTRAINTS = new Set([
  'UQ_BNS_API_IDEMPOTENCY_USER_ID_OPERATION_CODE_IDEMPOTENCY_KEY',
  'UQ_BNS_TRADE_ORDER_CLIENT_ORDER_KEY_ACCOUNT_ID',
  'UQ_BNS_PAPER_TRANSFER_CASH_ACCOUNT_ID_IDEMPOTENCY_KEY',
  'UQ_BNS_LEDGER_JOURNAL_PAPER_RUN_ID_EVENT_KEY',
]);

const STORED_REJECTION_STATUSES = new Set([409, 422]);

const isDuplicateRequest = (error) => isUniqueViolation(error) && DUPLICATE_REQUEST_CONSTRAINTS.has(violatedConstraint(error));

/** The safe error body stored in a REJECTED receipt (no request id; that is added per response). */
const rejectionBody = (error) => ({
  error: { code: error.code, message: error.message, ...(error.details !== undefined ? { details: error.details } : {}) },
});

export function createIdempotencyService({ db, repository, clock, logger }) {
  /** Turns a stored receipt into a replayed response, or refuses a changed request. */
  function replay(receipt, requestHash) {
    if (receipt.requestHash !== requestHash) {
      throw conflict('IDEMPOTENCY_KEY_REUSED', 'This Idempotency-Key was already used for a different request. Use a new key.');
    }
    return { httpStatus: receipt.httpStatus, body: receipt.responseBody, replayed: true };
  }

  async function findReceipt(key) {
    return db.withConnection((connection) => repository.findReceipt(connection, key));
  }

  return {
    /**
     * Runs `work` at most once per (user, operation, key).
     *
     * @param {object} options
     * @param {number} options.userId
     * @param {string} options.operation       PLACE_ORDER, CANCEL_ORDER, TOP_UP, WITHDRAW, RESET_RUN, OPEN_ACCOUNT
     * @param {string} options.idempotencyKey  from the Idempotency-Key header
     * @param {object} options.request         what identifies the intent (route, ids, body)
     * @param {(connection) => Promise<{ httpStatus: number, body: object, resourceType?: string, resourceKey?: string, accountId?: number, paperRunId?: number }>} options.work
     *        the action; runs inside the transaction
     * @param {(connection, error: AppError) => Promise<void>} [options.onReject]
     *        optional extra writes for a business rejection (for example a FAILED transfer row)
     * @returns {Promise<{ httpStatus: number, body: object, replayed: boolean }>}
     */
    async run({ userId, operation, idempotencyKey, request, work, onReject }) {
      const requestHash = hashRequest({ operation, ...request });
      const key = { userId, operation, idempotencyKey };

      const existing = await findReceipt(key);
      if (existing) return replay(existing, requestHash);

      const receiptFor = (result, outcome) => ({
        ...key,
        requestHash,
        accountId: result.accountId ?? request.accountId,
        paperRunId: result.paperRunId ?? request.paperRunId,
        outcome,
        httpStatus: result.httpStatus,
        responseBody: result.body,
        resourceType: result.resourceType,
        resourceKey: result.resourceKey,
        completedAt: toDbTimestamp(clock.now()),
      });

      try {
        return await db.withTransaction(async (connection) => {
          const result = await work(connection);
          await repository.insertReceipt(connection, receiptFor(result, 'COMPLETED'));
          return { httpStatus: result.httpStatus, body: result.body, replayed: false };
        });
      } catch (error) {
        if (isDuplicateRequest(error)) {
          // Another copy of this request won the race. Answer with its result.
          const winner = await findReceipt(key);
          if (winner) return replay(winner, requestHash);
          throw conflict('REQUEST_IN_PROGRESS', 'The same request is still being processed. Check its result shortly.');
        }
        if (error instanceof AppError && STORED_REJECTION_STATUSES.has(error.status)) {
          try {
            await db.withTransaction(async (connection) => {
              if (onReject) await onReject(connection, error);
              await repository.insertReceipt(
                connection,
                receiptFor({ httpStatus: error.status, body: rejectionBody(error) }, 'REJECTED'),
              );
            });
          } catch (storeError) {
            if (!isDuplicateRequest(storeError)) throw storeError;
            const winner = await findReceipt(key);
            if (winner) return replay(winner, requestHash);
          }
          logger.info({ event: 'request_rejected', operation, code: error.code });
        }
        throw error;
      }
    },

    /** The current user's receipt for a key, for GET /requests/{key}. */
    findReceipt,
  };
}
