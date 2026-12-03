/**
 * SQL for notifications (BNS_NOTIFICATION_TYPE, BNS_NOTIFICATION_PREFERENCE, BNS_NOTIFICATION),
 * plus the small look-ups the message templates need.
 *
 * BNS_NOTIFICATION has a unique key on (user_id, dedupe_key). The worker uses the outbox event's
 * dedupe key, so delivering the same event twice can never create a second notification.
 */
import { isUniqueViolation, violatedConstraint } from '../../db/oracleErrors.js';
import { toBoolean, toCount, toId } from '../../shared/ids.js';
import { normalizeDecimal } from '../../shared/money.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

function mapType(row) {
  return {
    typeId: toId(row.NOTIFICATION_TYPE_ID),
    code: row.CODE,
    category: row.CATEGORY,
    deliveryRequirement: row.DELIVERY_REQUIREMENT,
    requiredConsentPurpose: row.REQUIRED_CONSENT_PURPOSE,
    allowedChannels: JSON.parse(row.ALLOWED_CHANNELS),
    policyVersion: row.POLICY_VERSION,
  };
}

function mapNotification(row) {
  return {
    notificationId: toId(row.NOTIFICATION_ID),
    type: row.CODE,
    category: row.CATEGORY,
    title: row.TITLE,
    body: row.BODY,
    deepLink: row.DEEP_LINK,
    readAt: row.READ_AT,
    createdAt: row.CREATED_AT,
  };
}

const TYPE_COLUMNS = 'notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version';
const NOTIFICATION_SELECT = `
  SELECT n.notification_id, t.code, t.category, n.title, n.body, n.deep_link,
         ${tsText('n.read_at')} AS read_at, ${tsText('n.created_at')} AS created_at
    FROM bns_notification n
    JOIN bns_notification_type t ON t.notification_type_id = n.notification_type_id`;

export const notificationRepository = {
  async listTypes(connection) {
    const result = await connection.execute(`SELECT ${TYPE_COLUMNS} FROM bns_notification_type ORDER BY code`);
    return result.rows.map(mapType);
  },

  async findType(connection, code) {
    const result = await connection.execute(`SELECT ${TYPE_COLUMNS} FROM bns_notification_type WHERE code = :code`, { code });
    return result.rows[0] ? mapType(result.rows[0]) : null;
  },

  /** Saved switches of the user: Map "CATEGORY:CHANNEL" -> boolean. */
  async listPreferences(connection, userId) {
    const result = await connection.execute('SELECT category, channel, enabled FROM bns_notification_preference WHERE user_id = :userId', { userId });
    return new Map(result.rows.map((row) => [`${row.CATEGORY}:${row.CHANNEL}`, toBoolean(row.ENABLED)]));
  },

  /** Inserts or changes one switch. Call with the user row locked. */
  async savePreference(connection, { userId, category, channel, enabled }) {
    await connection.execute(
      `MERGE INTO bns_notification_preference p
       USING (SELECT :userId AS user_id, :category AS category, :channel AS channel FROM dual) s
          ON (p.user_id = s.user_id AND p.category = s.category AND p.channel = s.channel)
        WHEN MATCHED THEN UPDATE SET enabled = :enabled
        WHEN NOT MATCHED THEN INSERT (user_id, category, channel, enabled) VALUES (:userId, :category, :channel, :enabled)`,
      { userId, category, channel, enabled: enabled ? 1 : 0 },
    );
  },

  async lockUser(connection, userId) {
    await connection.execute('SELECT user_id FROM bns_app_users WHERE user_id = :userId FOR UPDATE', { userId });
  },

  /** The user's language for message templates ("id" when never set). */
  async findLanguage(connection, userId) {
    const result = await connection.execute('SELECT language_code FROM bns_user_preference WHERE user_id = :userId', { userId });
    return result.rows[0]?.LANGUAGE_CODE ?? 'id';
  },

  /**
   * Adds a notification once. Returns false when one with the same (user, dedupe key) already
   * exists (a repeated delivery of the same event).
   */
  async insertOnce(connection, { userId, dedupeKey, typeId, title, body, deepLink }) {
    try {
      await connection.execute(
        `INSERT INTO bns_notification (user_id, dedupe_key, title, body, deep_link, notification_type_id)
         VALUES (:userId, :dedupeKey, :title, :body, :deepLink, :typeId)`,
        { userId, dedupeKey, title, body, deepLink, typeId },
      );
      return true;
    } catch (error) {
      if (isUniqueViolation(error) && violatedConstraint(error) === 'UQ_BNS_NOTIFICATION_USER_ID_DEDUPE_KEY') return false;
      throw error;
    }
  },

  async countNotifications(connection, { userId, unreadOnly }) {
    const result = await connection.execute(
      `SELECT COUNT(*) AS total, COUNT(CASE WHEN read_at IS NULL THEN 1 END) AS unread
         FROM bns_notification WHERE user_id = :userId`,
      { userId },
    );
    const row = result.rows[0];
    return { total: toCount(unreadOnly ? row.UNREAD : row.TOTAL), unread: toCount(row.UNREAD) };
  },

  /** Newest first; the id breaks ties so paging is stable. */
  async listNotifications(connection, { userId, unreadOnly, offset, limit }) {
    const result = await connection.execute(
      `${NOTIFICATION_SELECT}
        WHERE n.user_id = :userId ${unreadOnly ? 'AND n.read_at IS NULL' : ''}
        ORDER BY n.created_at DESC, n.notification_id DESC
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { userId, offset, limit },
    );
    return result.rows.map(mapNotification);
  },

  async findNotification(connection, { userId, notificationId }) {
    const result = await connection.execute(`${NOTIFICATION_SELECT} WHERE n.notification_id = :notificationId AND n.user_id = :userId`, { notificationId, userId });
    return result.rows[0] ? mapNotification(result.rows[0]) : null;
  },

  /** Sets read_at once (a second call keeps the first time). Returns false when not the user's. */
  async markRead(connection, { userId, notificationId, now }) {
    const result = await connection.execute(
      `UPDATE bns_notification SET read_at = NVL(read_at, ${tsParam('now')})
        WHERE notification_id = :notificationId AND user_id = :userId`,
      { notificationId, userId, now },
    );
    return result.rowsAffected === 1;
  },

  /** Marks every unread notification of the user as read. Returns how many changed. */
  async markAllRead(connection, { userId, now }) {
    const result = await connection.execute(`UPDATE bns_notification SET read_at = ${tsParam('now')} WHERE user_id = :userId AND read_at IS NULL`, { userId, now });
    return result.rowsAffected;
  },

  // ------------------------------------------------------------ facts for the templates

  /** Owner, side, symbol and quantities of an order. */
  async orderFacts(connection, orderId) {
    const result = await connection.execute(
      `SELECT a.user_id, o.account_id, o.side, o.quantity, o.status, i.symbol,
              (SELECT NVL(SUM(f.quantity), 0) FROM bns_execution_fill f WHERE f.order_id = o.order_id) AS filled_quantity,
              (SELECT f.price FROM bns_execution_fill f WHERE f.order_id = o.order_id
                ORDER BY f.executed_at DESC, f.fill_id DESC FETCH FIRST 1 ROWS ONLY) AS last_fill_price
         FROM bns_trade_order o
         JOIN bns_investment_account a ON a.account_id = o.account_id
         JOIN bns_instrument i ON i.instrument_id = o.instrument_id
        WHERE o.order_id = :orderId`,
      { orderId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      userId: toId(row.USER_ID),
      accountId: toId(row.ACCOUNT_ID),
      side: row.SIDE,
      symbol: row.SYMBOL,
      status: row.STATUS,
      quantity: toCount(row.QUANTITY),
      filledQuantity: toCount(row.FILLED_QUANTITY),
      lastFillPrice: row.LAST_FILL_PRICE === null ? null : normalizeDecimal(row.LAST_FILL_PRICE),
    };
  },

  /** Owner, side, symbol and quantity of the fill a settlement belongs to. */
  async settlementFacts(connection, settlementId) {
    const result = await connection.execute(
      `SELECT a.user_id, o.order_id, o.side, f.quantity, f.price, i.symbol
         FROM bns_trade_settlement st
         JOIN bns_execution_fill f ON f.fill_id = st.fill_id
         JOIN bns_trade_order o ON o.order_id = f.order_id
         JOIN bns_investment_account a ON a.account_id = o.account_id
         JOIN bns_instrument i ON i.instrument_id = o.instrument_id
        WHERE st.trade_settlement_id = :settlementId`,
      { settlementId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return { userId: toId(row.USER_ID), orderId: toId(row.ORDER_ID), side: row.SIDE, symbol: row.SYMBOL, quantity: toCount(row.QUANTITY), price: normalizeDecimal(row.PRICE) };
  },

  async accountFacts(connection, accountId) {
    const result = await connection.execute('SELECT user_id, label FROM bns_investment_account WHERE account_id = :accountId', { accountId });
    const row = result.rows[0];
    return row ? { userId: toId(row.USER_ID), label: row.LABEL } : null;
  },

  async supportCaseFacts(connection, caseId) {
    const result = await connection.execute('SELECT user_id, case_number FROM bns_support_case WHERE case_id = :caseId', { caseId });
    const row = result.rows[0];
    return row ? { userId: toId(row.USER_ID), caseNumber: row.CASE_NUMBER } : null;
  },

  /** Owner and kind of a generated document (slice C2). */
  async documentFacts(connection, documentId) {
    const result = await connection.execute(
      `SELECT a.user_id, d.account_id, d.document_type, d.order_id, TO_CHAR(d.period_start, 'YYYY-MM') AS month
         FROM bns_generated_document d
         JOIN bns_investment_account a ON a.account_id = d.account_id
        WHERE d.generated_document_id = :documentId`,
      { documentId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      userId: toId(row.USER_ID),
      accountId: toId(row.ACCOUNT_ID),
      documentType: row.DOCUMENT_TYPE,
      orderId: row.ORDER_ID === null ? null : toId(row.ORDER_ID),
      month: row.MONTH,
    };
  },
};
