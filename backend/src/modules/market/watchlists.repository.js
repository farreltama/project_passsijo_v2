/**
 * SQL for watchlists (BNS_WATCHLIST, BNS_WATCHLIST_ITEM).
 *
 * Every query filters on user_id, so a customer can only ever touch their own lists. The unique
 * keys guard the rest: one list name per user, one row per instrument in a list.
 */
import { returningId } from '../../db/oracle.js';
import { toCount, toId } from '../../shared/ids.js';
import { normalizeDecimal } from '../../shared/money.js';
import { sqlTimestampText as tsText } from '../../shared/time.js';

export const watchlistsRepository = {
  /** The user's lists, oldest first, with how many items each has. */
  async listWatchlists(connection, userId) {
    const result = await connection.execute(
      `SELECT w.watchlist_id, w.name, ${tsText('w.created_at')} AS created_at,
              (SELECT COUNT(*) FROM bns_watchlist_item i WHERE i.watchlist_id = w.watchlist_id) AS item_count
         FROM bns_watchlist w
        WHERE w.user_id = :userId
        ORDER BY w.created_at, w.watchlist_id`,
      { userId },
    );
    return result.rows.map((row) => ({
      watchlistId: toId(row.WATCHLIST_ID),
      name: row.NAME,
      createdAt: row.CREATED_AT,
      itemCount: toCount(row.ITEM_COUNT),
    }));
  },

  /**
   * Every item of every list of the user, with its instrument and newest quote. One pass over the
   * quotes: the newest row per instrument is picked with ROW_NUMBER (same order as
   * marketRepository.findLatestQuote), only for instruments that are on the user's lists.
   */
  async listItemsWithQuotes(connection, { userId, datasetId }) {
    const result = await connection.execute(
      `WITH mine AS (
              SELECT i.watchlist_id, i.instrument_id, i.sort_order, i.watchlist_item_id, i.created_at
                FROM bns_watchlist_item i
                JOIN bns_watchlist w ON w.watchlist_id = i.watchlist_id
               WHERE w.user_id = :userId),
            latest AS (
              SELECT q.instrument_id, q.last_price, q.observed_at, q.trading_status,
                     ROW_NUMBER() OVER (PARTITION BY q.instrument_id
                                        ORDER BY q.observed_at DESC, q.source_sequence DESC NULLS LAST, q.quote_id DESC) AS rn
                FROM bns_market_quote q
               WHERE q.dataset_id = :datasetId
                 AND q.instrument_id IN (SELECT instrument_id FROM mine))
       SELECT m.watchlist_id, m.instrument_id, m.sort_order, ${tsText('m.created_at')} AS added_at,
              ins.symbol, ins.name, ins.status,
              l.last_price, ${tsText('l.observed_at')} AS observed_at, l.trading_status
         FROM mine m
         JOIN bns_instrument ins ON ins.instrument_id = m.instrument_id
         LEFT JOIN latest l ON l.instrument_id = m.instrument_id AND l.rn = 1
        ORDER BY m.watchlist_id, m.sort_order, m.watchlist_item_id`,
      { userId, datasetId },
    );
    return result.rows.map((row) => ({
      watchlistId: toId(row.WATCHLIST_ID),
      instrumentId: toId(row.INSTRUMENT_ID),
      symbol: row.SYMBOL,
      name: row.NAME,
      status: row.STATUS,
      sortOrder: toCount(row.SORT_ORDER),
      addedAt: row.ADDED_AT,
      quote: row.OBSERVED_AT ? { lastPrice: normalizeDecimal(row.LAST_PRICE), observedAt: row.OBSERVED_AT, tradingStatus: row.TRADING_STATUS } : null,
    }));
  },

  /** Locks the user's row (for counting their lists before adding one). */
  async lockUser(connection, userId) {
    await connection.execute('SELECT user_id FROM bns_app_users WHERE user_id = :userId FOR UPDATE', { userId });
  },

  /** Locks one of the user's lists. Returns false when it does not exist or belongs to someone else. */
  async lockWatchlist(connection, { watchlistId, userId }) {
    const result = await connection.execute(
      'SELECT watchlist_id FROM bns_watchlist WHERE watchlist_id = :watchlistId AND user_id = :userId FOR UPDATE',
      { watchlistId, userId },
    );
    return result.rows.length === 1;
  },

  async countWatchlists(connection, userId) {
    const result = await connection.execute('SELECT COUNT(*) AS n FROM bns_watchlist WHERE user_id = :userId', { userId });
    return toCount(result.rows[0].N);
  },

  /** Returns the new list id. A duplicate name raises ORA-00001 (UQ_BNS_WATCHLIST_USER_ID_NAME). */
  async insertWatchlist(connection, { userId, name }) {
    const result = await connection.execute(
      'INSERT INTO bns_watchlist (user_id, name) VALUES (:userId, :name) RETURNING watchlist_id INTO :id',
      { userId, name, id: returningId() },
    );
    return toId(result.outBinds.id[0]);
  },

  async findWatchlist(connection, { watchlistId, userId }) {
    const result = await connection.execute(
      `SELECT watchlist_id, name, ${tsText('created_at')} AS created_at FROM bns_watchlist WHERE watchlist_id = :watchlistId AND user_id = :userId`,
      { watchlistId, userId },
    );
    const row = result.rows[0];
    return row ? { watchlistId: toId(row.WATCHLIST_ID), name: row.NAME, createdAt: row.CREATED_AT } : null;
  },

  /** Deletes a list and its items. Call with the list locked. */
  async deleteWatchlist(connection, watchlistId) {
    await connection.execute('DELETE FROM bns_watchlist_item WHERE watchlist_id = :watchlistId', { watchlistId });
    await connection.execute('DELETE FROM bns_watchlist WHERE watchlist_id = :watchlistId', { watchlistId });
  },

  /** Items in the list and the next free sort position. Call with the list locked. */
  async itemStats(connection, watchlistId) {
    const result = await connection.execute(
      'SELECT COUNT(*) AS n, NVL(MAX(sort_order), 0) + 1 AS next_sort FROM bns_watchlist_item WHERE watchlist_id = :watchlistId',
      { watchlistId },
    );
    return { count: toCount(result.rows[0].N), nextSortOrder: toCount(result.rows[0].NEXT_SORT) };
  },

  async findItem(connection, { watchlistId, instrumentId }) {
    const result = await connection.execute(
      `SELECT sort_order, ${tsText('created_at')} AS added_at FROM bns_watchlist_item WHERE watchlist_id = :watchlistId AND instrument_id = :instrumentId`,
      { watchlistId, instrumentId },
    );
    const row = result.rows[0];
    return row ? { instrumentId, sortOrder: toCount(row.SORT_ORDER), addedAt: row.ADDED_AT } : null;
  },

  async insertItem(connection, { watchlistId, instrumentId, sortOrder }) {
    await connection.execute(
      'INSERT INTO bns_watchlist_item (watchlist_id, instrument_id, sort_order) VALUES (:watchlistId, :instrumentId, :sortOrder)',
      { watchlistId, instrumentId, sortOrder },
    );
  },

  /** Returns true when a row was removed. */
  async deleteItem(connection, { watchlistId, instrumentId }) {
    const result = await connection.execute(
      'DELETE FROM bns_watchlist_item WHERE watchlist_id = :watchlistId AND instrument_id = :instrumentId',
      { watchlistId, instrumentId },
    );
    return result.rowsAffected === 1;
  },
};
