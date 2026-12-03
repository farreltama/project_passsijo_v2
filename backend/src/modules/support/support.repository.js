/**
 * SQL for support cases and their messages (BNS_SUPPORT_CASE, BNS_SUPPORT_MESSAGE).
 *
 * Customer queries always filter on the case owner. Staff queries never return a case the
 * service has not checked with `staffAccess` (support.rules.js). INTERNAL messages are only read
 * for staff.
 */
import { returningId } from '../../db/oracle.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

const CASE_COLUMNS = `
  c.case_id, c.case_number, c.user_id, cu.username AS customer_username, c.assigned_user_id, au.username AS assigned_username,
  c.subject, c.category, c.priority, c.status, c.order_id, c.paper_transfer_id, c.sla_policy_version,
  ${tsText('c.opened_at')} AS opened_at, ${tsText('c.first_response_due_at')} AS first_response_due_at,
  ${tsText('c.resolution_due_at')} AS resolution_due_at, ${tsText('c.first_responded_at')} AS first_responded_at,
  ${tsText('c.resolved_at')} AS resolved_at`;

const CASE_FROM = `
  FROM bns_support_case c
  JOIN bns_app_users cu ON cu.user_id = c.user_id
  LEFT JOIN bns_app_users au ON au.user_id = c.assigned_user_id`;

function mapCase(row) {
  return {
    caseId: toId(row.CASE_ID),
    caseNumber: row.CASE_NUMBER,
    userId: toId(row.USER_ID),
    customerUsername: row.CUSTOMER_USERNAME,
    assignedUserId: row.ASSIGNED_USER_ID === null ? null : toId(row.ASSIGNED_USER_ID),
    assignedUsername: row.ASSIGNED_USERNAME,
    subject: row.SUBJECT,
    category: row.CATEGORY,
    priority: row.PRIORITY,
    status: row.STATUS,
    orderId: row.ORDER_ID === null ? null : toId(row.ORDER_ID),
    paperTransferId: row.PAPER_TRANSFER_ID === null ? null : toId(row.PAPER_TRANSFER_ID),
    slaPolicyVersion: row.SLA_POLICY_VERSION,
    openedAt: row.OPENED_AT,
    firstResponseDueAt: row.FIRST_RESPONSE_DUE_AT,
    resolutionDueAt: row.RESOLUTION_DUE_AT,
    firstRespondedAt: row.FIRST_RESPONDED_AT,
    resolvedAt: row.RESOLVED_AT,
  };
}

// Which staff list: the open queue, my cases, or both.
const SCOPE_FILTER = {
  queue: "c.status = 'OPEN' AND c.assigned_user_id IS NULL",
  mine: "c.assigned_user_id = :staffUserId AND c.status = 'ASSIGNED'",
  all: "((c.status = 'OPEN' AND c.assigned_user_id IS NULL) OR (c.assigned_user_id = :staffUserId AND c.status = 'ASSIGNED'))",
};

export const supportRepository = {
  async lockUser(connection, userId) {
    await connection.execute('SELECT user_id FROM bns_app_users WHERE user_id = :userId FOR UPDATE', { userId });
  },

  /** OPEN or ASSIGNED cases of a customer. */
  async countOpenCases(connection, userId) {
    const result = await connection.execute(
      "SELECT COUNT(*) AS n FROM bns_support_case WHERE user_id = :userId AND status IN ('OPEN', 'ASSIGNED')",
      { userId },
    );
    return toCount(result.rows[0].N);
  },

  async userOwnsOrder(connection, { userId, orderId }) {
    const result = await connection.execute(
      `SELECT 1 FROM bns_trade_order o JOIN bns_investment_account a ON a.account_id = o.account_id
        WHERE o.order_id = :orderId AND a.user_id = :userId`,
      { orderId, userId },
    );
    return result.rows.length === 1;
  },

  async userOwnsTransfer(connection, { userId, paperTransferId }) {
    const result = await connection.execute(
      `SELECT 1 FROM bns_paper_transfer t
         JOIN bns_paper_cash_account ca ON ca.cash_account_id = t.cash_account_id
         JOIN bns_paper_run r ON r.paper_run_id = ca.paper_run_id
         JOIN bns_investment_account a ON a.account_id = r.account_id
        WHERE t.paper_transfer_id = :paperTransferId AND a.user_id = :userId`,
      { paperTransferId, userId },
    );
    return result.rows.length === 1;
  },

  /** Returns the new case id. A repeated case number raises ORA-00001 (UQ_BNS_SUPPORT_CASE_CASE_NUMBER). */
  async insertCase(connection, c) {
    const result = await connection.execute(
      `INSERT INTO bns_support_case (user_id, order_id, paper_transfer_id, subject, status, case_number, category, priority,
                                     opened_at, first_response_due_at, resolution_due_at, sla_policy_version)
       VALUES (:userId, :orderId, :paperTransferId, :subject, 'OPEN', :caseNumber, :category, :priority,
               ${tsParam('openedAt')}, ${tsParam('firstResponseDueAt')}, ${tsParam('resolutionDueAt')}, :slaPolicyVersion)
       RETURNING case_id INTO :id`,
      { ...c, orderId: c.orderId ?? null, paperTransferId: c.paperTransferId ?? null, id: returningId() },
    );
    return toId(result.outBinds.id[0]);
  },

  async insertMessage(connection, { caseId, authorUserId, visibility, body }) {
    const result = await connection.execute(
      `INSERT INTO bns_support_message (case_id, author_user_id, visibility, body)
       VALUES (:caseId, :authorUserId, :visibility, :body)
       RETURNING support_message_id INTO :id`,
      { caseId, authorUserId, visibility, body, id: returningId() },
    );
    return toId(result.outBinds.id[0]);
  },

  /** A case of this customer (no lock), or null. */
  async findCustomerCase(connection, { caseId, userId }) {
    const result = await connection.execute(`SELECT ${CASE_COLUMNS} ${CASE_FROM} WHERE c.case_id = :caseId AND c.user_id = :userId`, { caseId, userId });
    return result.rows[0] ? mapCase(result.rows[0]) : null;
  },

  /** Any case (no lock), or null. Staff only: check access before showing it. */
  async findCase(connection, caseId) {
    const result = await connection.execute(`SELECT ${CASE_COLUMNS} ${CASE_FROM} WHERE c.case_id = :caseId`, { caseId });
    return result.rows[0] ? mapCase(result.rows[0]) : null;
  },

  /** Locks the case row until the transaction ends, then reads it. Null when it does not exist. */
  async lockCase(connection, caseId) {
    const locked = await connection.execute('SELECT case_id FROM bns_support_case WHERE case_id = :caseId FOR UPDATE', { caseId });
    return locked.rows.length ? supportRepository.findCase(connection, caseId) : null;
  },

  async countCustomerCases(connection, userId) {
    const result = await connection.execute('SELECT COUNT(*) AS n FROM bns_support_case WHERE user_id = :userId', { userId });
    return toCount(result.rows[0].N);
  },

  /** Newest first. */
  async listCustomerCases(connection, { userId, offset, limit }) {
    const result = await connection.execute(
      `SELECT ${CASE_COLUMNS} ${CASE_FROM} WHERE c.user_id = :userId
        ORDER BY c.opened_at DESC, c.case_id DESC OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { userId, offset, limit },
    );
    return result.rows.map(mapCase);
  },

  async countStaffCases(connection, { staffUserId, scope }) {
    const result = await connection.execute(`SELECT COUNT(*) AS n FROM bns_support_case c WHERE ${SCOPE_FILTER[scope]}`, scope === 'queue' ? {} : { staffUserId });
    return toCount(result.rows[0].N);
  },

  /** Most urgent first: the earliest first-response deadline, then the oldest case. */
  async listStaffCases(connection, { staffUserId, scope, offset, limit }) {
    const result = await connection.execute(
      `SELECT ${CASE_COLUMNS} ${CASE_FROM} WHERE ${SCOPE_FILTER[scope]}
        ORDER BY c.first_response_due_at NULLS LAST, c.opened_at, c.case_id
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { ...(scope === 'queue' ? {} : { staffUserId }), offset, limit },
    );
    return result.rows.map(mapCase);
  },

  /** Messages oldest first. INTERNAL notes only when `includeInternal`. */
  async listMessages(connection, { caseId, includeInternal }) {
    const result = await connection.execute(
      `SELECT m.support_message_id, m.author_user_id, u.username AS author_username, u.role AS author_role, m.visibility, m.body,
              ${tsText('m.created_at')} AS created_at
         FROM bns_support_message m
         JOIN bns_app_users u ON u.user_id = m.author_user_id
        WHERE m.case_id = :caseId ${includeInternal ? '' : "AND m.visibility = 'CUSTOMER'"}
        ORDER BY m.created_at, m.support_message_id`,
      { caseId },
    );
    return result.rows.map((row) => ({
      messageId: toId(row.SUPPORT_MESSAGE_ID),
      authorUserId: toId(row.AUTHOR_USER_ID),
      authorUsername: row.AUTHOR_USERNAME,
      authorType: row.AUTHOR_ROLE === 'STAFF' ? 'STAFF' : 'CUSTOMER',
      visibility: row.VISIBILITY,
      body: row.BODY,
      createdAt: row.CREATED_AT,
    }));
  },

  async assignCase(connection, { caseId, staffUserId }) {
    await connection.execute("UPDATE bns_support_case SET status = 'ASSIGNED', assigned_user_id = :staffUserId WHERE case_id = :caseId", { caseId, staffUserId });
  },

  /** Keeps the first answer time once set. */
  async recordFirstResponse(connection, { caseId, now }) {
    await connection.execute(`UPDATE bns_support_case SET first_responded_at = NVL(first_responded_at, ${tsParam('now')}) WHERE case_id = :caseId`, { caseId, now });
  },

  async resolveCase(connection, { caseId, now }) {
    await connection.execute(`UPDATE bns_support_case SET status = 'RESOLVED', resolved_at = ${tsParam('now')} WHERE case_id = :caseId`, { caseId, now });
  },
};
