/**
 * SQL for request receipts (BNS_API_IDEMPOTENCY).
 * One receipt per (user, operation, Idempotency-Key), enforced by a unique constraint.
 */
import { toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

function mapReceipt(row) {
  return {
    operation: row.OPERATION_CODE,
    idempotencyKey: row.IDEMPOTENCY_KEY,
    requestHash: row.REQUEST_HASH,
    accountId: toId(row.ACCOUNT_ID),
    paperRunId: toId(row.PAPER_RUN_ID),
    outcome: row.OUTCOME,
    httpStatus: Number(row.HTTP_STATUS),
    responseBody: JSON.parse(row.RESPONSE_BODY),
    resourceType: row.RESOURCE_TYPE,
    resourceKey: row.RESOURCE_KEY,
    completedAt: row.COMPLETED_AT,
  };
}

export const idempotencyRepository = {
  async findReceipt(connection, { userId, operation, idempotencyKey }) {
    const result = await connection.execute(
      `SELECT operation_code, idempotency_key, request_hash, account_id, paper_run_id, outcome, http_status,
              response_body, resource_type, resource_key, ${tsText('completed_at')} AS completed_at
         FROM bns_api_idempotency
        WHERE user_id = :userId AND operation_code = :operation AND idempotency_key = :idempotencyKey`,
      { userId, operation, idempotencyKey },
    );
    return result.rows[0] ? mapReceipt(result.rows[0]) : null;
  },

  async insertReceipt(connection, receipt) {
    await connection.execute(
      `INSERT INTO bns_api_idempotency (user_id, operation_code, idempotency_key, request_hash, account_id, paper_run_id,
                                        outcome, http_status, response_body, resource_type, resource_key, completed_at)
       VALUES (:userId, :operation, :idempotencyKey, :requestHash, :accountId, :paperRunId,
               :outcome, :httpStatus, :responseBody, :resourceType, :resourceKey, ${tsParam('completedAt')})`,
      {
        userId: receipt.userId,
        operation: receipt.operation,
        idempotencyKey: receipt.idempotencyKey,
        requestHash: receipt.requestHash,
        accountId: receipt.accountId ?? null,
        paperRunId: receipt.paperRunId ?? null,
        outcome: receipt.outcome,
        httpStatus: receipt.httpStatus,
        responseBody: JSON.stringify(receipt.responseBody),
        resourceType: receipt.resourceType ?? null,
        resourceKey: receipt.resourceKey ?? null,
        completedAt: receipt.completedAt,
      },
    );
  },
};
