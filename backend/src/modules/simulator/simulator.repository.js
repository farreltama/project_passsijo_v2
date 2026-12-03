/**
 * SQL used by the background worker: quotes and daily bars, orders to process, fills, positions
 * and settlements. Repository rules as everywhere: connection from the caller, bind variables
 * only, no commits. Money is written as whole sen (`:xSen / 100`).
 */
import { returningId } from '../../db/oracle.js';
import { marketRepository } from '../market/market.repository.js';
import { dbToMinor, minorToBind } from '../../shared/money.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

const parseJson = (text) => (text ? JSON.parse(text) : null);

/** Columns that identify an order and the run it belongs to (what the lock order needs). */
const ORDER_REF_COLUMNS = `o.order_id, o.account_id, a.user_id, o.paper_run_id, o.instrument_id, o.side, o.status,
  o.session_id, ${tsText('o.expires_at')} AS expires_at`;

function mapOrderRef(row) {
  return {
    orderId: toId(row.ORDER_ID),
    accountId: toId(row.ACCOUNT_ID),
    userId: toId(row.USER_ID),
    paperRunId: toId(row.PAPER_RUN_ID),
    instrumentId: toId(row.INSTRUMENT_ID),
    side: row.SIDE,
    status: row.STATUS,
    sessionId: toId(row.SESSION_ID),
    expiresAt: row.EXPIRES_AT,
  };
}

export const simulatorRepository = {
  // ───────────────────────── market data ─────────────────────────

  /** Active, not suspended instruments of a venue, with the rule in force. */
  async listTradableInstruments(connection, { venueId, now }) {
    const result = await connection.execute(
      `SELECT i.instrument_id, i.symbol, r.instrument_rule_id, r.price_step_rules, r.price_limit_method, r.price_limit_parameters
         FROM bns_instrument i
         JOIN bns_instrument_rule r
           ON r.instrument_id = i.instrument_id
          AND r.effective_from <= ${tsParam('now')}
          AND (r.effective_to IS NULL OR r.effective_to > ${tsParam('now')})
        WHERE i.venue_id = :venueId AND i.status = 'ACTIVE'
          AND NOT EXISTS (SELECT 1 FROM bns_instrument_suspension su
                           WHERE su.instrument_id = i.instrument_id AND su.starts_at <= ${tsParam('now')}
                             AND (su.ends_at IS NULL OR su.ends_at > ${tsParam('now')}))
        ORDER BY i.instrument_id`,
      { venueId, now },
    );
    return result.rows.map((row) => ({
      instrumentId: toId(row.INSTRUMENT_ID),
      symbol: row.SYMBOL,
      instrumentRuleId: toId(row.INSTRUMENT_RULE_ID),
      stepRules: parseJson(row.PRICE_STEP_RULES),
      limitMethod: row.PRICE_LIMIT_METHOD,
      limitParameters: parseJson(row.PRICE_LIMIT_PARAMETERS),
    }));
  },

  /** The ACTIVE simulator rules with everything the worker needs, or null. */
  async findActivePolicy(connection) {
    const result = await connection.execute(
      `SELECT version_code, quote_interval_seconds, max_quote_age_seconds, min_lots_per_tick, max_lots_per_tick, price_model
         FROM bns_simulation_policy WHERE status = 'ACTIVE'`,
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      versionCode: row.VERSION_CODE,
      quoteIntervalSeconds: toCount(row.QUOTE_INTERVAL_SECONDS),
      maxQuoteAgeSeconds: toCount(row.MAX_QUOTE_AGE_SECONDS),
      minLotsPerTick: toCount(row.MIN_LOTS_PER_TICK),
      maxLotsPerTick: toCount(row.MAX_LOTS_PER_TICK),
      priceModel: parseJson(row.PRICE_MODEL) ?? {},
    };
  },

  /**
   * Newest quote of an instrument observed at or before `now`. Looks in `datasetId` first; when
   * that dataset has no quote yet, any dataset is used (only as a starting price).
   * Quotes stamped after `now` are ignored, so a test clock set in the past never sees them.
   */
  async findLatestQuote(connection, { instrumentId, datasetId, now }) {
    const result = await connection.execute(
      `SELECT quote_id, dataset_id, ${tsText('observed_at')} AS observed_at, last_price, bid_price, ask_price, trading_status, source_sequence
         FROM bns_market_quote
        WHERE instrument_id = :instrumentId AND observed_at <= ${tsParam('now')}
        ORDER BY CASE WHEN dataset_id = :datasetId THEN 0 ELSE 1 END, observed_at DESC, source_sequence DESC NULLS LAST, quote_id DESC
        FETCH FIRST 1 ROWS ONLY`,
      { instrumentId, datasetId, now },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      quoteId: toId(row.QUOTE_ID),
      datasetId: toId(row.DATASET_ID),
      observedAt: row.OBSERVED_AT,
      lastMinor: dbToMinor(row.LAST_PRICE),
      bidMinor: row.BID_PRICE === null ? null : dbToMinor(row.BID_PRICE),
      askMinor: row.ASK_PRICE === null ? null : dbToMinor(row.ASK_PRICE),
      tradingStatus: row.TRADING_STATUS,
      sourceSequence: row.SOURCE_SEQUENCE === null ? 0 : toCount(row.SOURCE_SEQUENCE),
    };
  },

  async insertQuote(connection, quote) {
    const result = await connection.execute(
      `INSERT INTO bns_market_quote (dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price,
                                     session_phase_id, trading_status, source_sequence)
       VALUES (:datasetId, :instrumentId, :sourceEventKey, ${tsParam('observedAt')}, ${tsParam('observedAt')}, :lastSen / 100, :bidSen / 100,
               :askSen / 100, :sessionPhaseId, 'TRADING', :sourceSequence)
       RETURNING quote_id INTO :id`,
      {
        datasetId: quote.datasetId,
        instrumentId: quote.instrumentId,
        sourceEventKey: quote.sourceEventKey,
        observedAt: quote.observedAt,
        lastSen: minorToBind(quote.lastMinor),
        bidSen: minorToBind(quote.bidMinor),
        askSen: minorToBind(quote.askMinor),
        sessionPhaseId: quote.sessionPhaseId,
        sourceSequence: quote.sourceSequence,
        id: returningId(),
      },
    );
    return toId(result.outBinds.id[0]);
  },

  /** Today's daily bar (newest revision) with its reference price and limits, or null. */
  async findDailyBar(connection, { instrumentId, datasetId, sessionId }) {
    const result = await connection.execute(
      `SELECT market_daily_bar_id, NVL(limit_reference_price, previous_close) AS reference_price, upper_limit, lower_limit
         FROM bns_market_daily_bar
        WHERE instrument_id = :instrumentId AND dataset_id = :datasetId AND session_id = :sessionId
        ORDER BY revision_no DESC
        FETCH FIRST 1 ROWS ONLY`,
      { instrumentId, datasetId, sessionId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      dailyBarId: toId(row.MARKET_DAILY_BAR_ID),
      referenceMinor: row.REFERENCE_PRICE === null ? null : dbToMinor(row.REFERENCE_PRICE),
      upperMinor: row.UPPER_LIMIT === null ? null : dbToMinor(row.UPPER_LIMIT),
      lowerMinor: row.LOWER_LIMIT === null ? null : dbToMinor(row.LOWER_LIMIT),
    };
  },

  /** Opens today's bar: previous close, reference price and the day's price limits. */
  async insertDailyBar(connection, { instrumentId, datasetId, sessionId, instrumentRuleId, referenceMinor, upperMinor, lowerMinor, now }) {
    await connection.execute(
      `INSERT INTO bns_market_daily_bar (instrument_id, dataset_id, session_id, revision_no, previous_close, limit_reference_price,
                                         upper_limit, lower_limit, volume, instrument_rule_id, is_final, available_at)
       VALUES (:instrumentId, :datasetId, :sessionId, 1, :refSen / 100, :refSen / 100, :upperSen / 100, :lowerSen / 100, 0,
               :instrumentRuleId, 0, ${tsParam('now')})`,
      {
        instrumentId,
        datasetId,
        sessionId,
        refSen: minorToBind(referenceMinor),
        upperSen: minorToBind(upperMinor),
        lowerSen: minorToBind(lowerMinor),
        instrumentRuleId,
        now,
      },
    );
  },

  /**
   * Marks the daily bars of every session that has closed as final (`is_final = 1`): their prices
   * can no longer change. Catches up on older sessions too (for example after a weekend with the
   * worker off). Returns how many bars changed.
   */
  async finalizeClosedBars(connection, { datasetId, now }) {
    const result = await connection.execute(
      `UPDATE bns_market_daily_bar b
          SET b.is_final = 1
        WHERE b.dataset_id = :datasetId
          AND b.is_final = 0
          AND EXISTS (SELECT 1 FROM bns_trading_session s
                       WHERE s.session_id = b.session_id AND s.closes_at <= ${tsParam('now')})`,
      { datasetId, now },
    );
    return result.rowsAffected ?? 0;
  },

  /** Updates open / high / low / close of today's bar with a new last price. */
  async updateDailyBarPrice(connection, { dailyBarId, priceMinor }) {
    await connection.execute(
      `UPDATE bns_market_daily_bar
          SET open_price = NVL(open_price, :priceSen / 100),
              high_price = GREATEST(NVL(high_price, :priceSen / 100), :priceSen / 100),
              low_price = LEAST(NVL(low_price, :priceSen / 100), :priceSen / 100),
              close_price = :priceSen / 100
        WHERE market_daily_bar_id = :dailyBarId`,
      { dailyBarId, priceSen: minorToBind(priceMinor) },
    );
  },

  /** Adds traded shares and value to today's bar (after a fill). */
  async addDailyBarVolume(connection, { instrumentId, datasetId, sessionId, quantity, valueMinor }) {
    await connection.execute(
      `UPDATE bns_market_daily_bar
          SET volume = NVL(volume, 0) + :quantity, frequency = NVL(frequency, 0) + 1,
              turnover = NVL(turnover, 0) + :valueSen / 100
        WHERE instrument_id = :instrumentId AND dataset_id = :datasetId AND session_id = :sessionId`,
      { instrumentId, datasetId, sessionId, quantity, valueSen: minorToBind(valueMinor) },
    );
  },

  // ───────────────────────── orders ─────────────────────────

  /** Orders in the given states, optionally only for one session, oldest first (UNKNOWN included when asked). */
  async listOrders(connection, { statuses, sessionId, limit, onlyAccountId = null }) {
    const binds = Object.fromEntries(statuses.map((status, i) => [`s${i}`, status]));
    const result = await connection.execute(
      `SELECT ${ORDER_REF_COLUMNS}
         FROM bns_trade_order o JOIN bns_investment_account a ON a.account_id = o.account_id
        WHERE o.status IN (${statuses.map((_, i) => `:s${i}`).join(', ')})
          AND (:sessionId IS NULL OR o.session_id = :sessionId)
          AND (:onlyAccountId IS NULL OR o.account_id = :onlyAccountId)
        ORDER BY o.submitted_at, o.order_id
        FETCH FIRST :limit ROWS ONLY`,
      { ...binds, sessionId: sessionId ?? null, limit, onlyAccountId },
    );
    return result.rows.map(mapOrderRef);
  },

  /** Open orders whose DAY validity has ended. */
  async listExpiredOrders(connection, { now, limit, onlyAccountId = null }) {
    const result = await connection.execute(
      `SELECT ${ORDER_REF_COLUMNS}
         FROM bns_trade_order o JOIN bns_investment_account a ON a.account_id = o.account_id
        WHERE o.status IN ('QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED')
          AND o.expires_at <= ${tsParam('now')}
          AND (:onlyAccountId IS NULL OR o.account_id = :onlyAccountId)
        ORDER BY o.expires_at, o.order_id
        FETCH FIRST :limit ROWS ONLY`,
      { now, limit, onlyAccountId },
    );
    return result.rows.map(mapOrderRef);
  },

  /**
   * Locks one order (lock order step 4) and returns everything the worker needs: amounts, filled
   * quantity, its session date, the settlement days of its rule and its frozen fee schedule.
   */
  async lockOrder(connection, orderId) {
    const result = await connection.execute(
      `SELECT o.order_id, o.status, o.version, o.side, o.quantity, o.limit_price, o.instrument_id, o.paper_run_id,
              o.client_order_key, TO_CHAR(s.session_date, 'YYYY-MM-DD') AS session_date, ${tsText('o.expires_at')} AS expires_at,
              i.venue_id, r.settlement_days, r.lot_size, fs.rules AS fee_rules,
              (SELECT NVL(SUM(f.quantity), 0) FROM bns_execution_fill f WHERE f.order_id = o.order_id) AS filled_quantity
         FROM bns_trade_order o
         JOIN bns_trading_session s ON s.session_id = o.session_id
         JOIN bns_instrument i ON i.instrument_id = o.instrument_id
         JOIN bns_instrument_rule r ON r.instrument_rule_id = o.instrument_rule_id
         JOIN bns_fee_schedule fs ON fs.fee_schedule_id = o.fee_schedule_id
        WHERE o.order_id = :orderId
          FOR UPDATE OF o.status`,
      { orderId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      orderId: toId(row.ORDER_ID),
      status: row.STATUS,
      version: toCount(row.VERSION),
      side: row.SIDE,
      quantity: toCount(row.QUANTITY),
      limitPriceMinor: dbToMinor(row.LIMIT_PRICE),
      instrumentId: toId(row.INSTRUMENT_ID),
      paperRunId: toId(row.PAPER_RUN_ID),
      sessionDate: row.SESSION_DATE,
      expiresAt: row.EXPIRES_AT,
      venueId: toId(row.VENUE_ID),
      settlementDays: toCount(row.SETTLEMENT_DAYS),
      lotSize: toCount(row.LOT_SIZE),
      feeRules: parseJson(row.FEE_RULES),
      filledQuantity: toCount(row.FILLED_QUANTITY),
    };
  },

  /**
   * Moves an order to a new status. Only works when the version still matches, so a change made
   * in between is never overwritten. Returns true on success.
   */
  async updateOrderStatus(connection, { orderId, expectedVersion, status, terminalReasonCode = null }) {
    const result = await connection.execute(
      `UPDATE bns_trade_order
          SET status = :status, version = version + 1,
              terminal_reason_code = NVL(:terminalReasonCode, terminal_reason_code)
        WHERE order_id = :orderId AND version = :expectedVersion`,
      { orderId, expectedVersion, status, terminalReasonCode },
    );
    return result.rowsAffected === 1;
  },

  async fillExists(connection, { orderId, executionKey }) {
    const result = await connection.execute(
      'SELECT COUNT(*) AS n FROM bns_execution_fill WHERE order_id = :orderId AND execution_key = :executionKey',
      { orderId, executionKey },
    );
    return toCount(result.rows[0].N) > 0;
  },

  /** Locks an order's reservation (lock order step 5). */
  async lockReservation(connection, orderId) {
    const result = await connection.execute(
      `SELECT order_reservation_id, reserved_cash, reserved_quantity, status
         FROM bns_order_reservation WHERE order_id = :orderId FOR UPDATE`,
      { orderId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      reservationId: toId(row.ORDER_RESERVATION_ID),
      reservedCashMinor: dbToMinor(row.RESERVED_CASH),
      reservedQuantity: toCount(row.RESERVED_QUANTITY),
      status: row.STATUS,
    };
  },

  /** Sets what the reservation still holds; RELEASED when nothing is held any more. */
  async updateReservation(connection, { reservationId, reservedCashMinor, reservedQuantity }) {
    const released = reservedCashMinor === 0n && reservedQuantity === 0;
    await connection.execute(
      `UPDATE bns_order_reservation
          SET reserved_cash = :cashSen / 100, reserved_quantity = :reservedQuantity,
              status = :status, version = version + 1
        WHERE order_reservation_id = :reservationId`,
      { reservationId, cashSen: minorToBind(reservedCashMinor), reservedQuantity, status: released ? 'RELEASED' : 'ACTIVE' },
    );
  },

  // ───────────────────────── fills and positions ─────────────────────────

  async insertFill(connection, { orderId, executionKey, quantity, priceMinor, executedAt, quoteId }) {
    const result = await connection.execute(
      `INSERT INTO bns_execution_fill (order_id, execution_key, quantity, price, executed_at, quote_id)
       VALUES (:orderId, :executionKey, :quantity, :priceSen / 100, ${tsParam('executedAt')}, :quoteId)
       RETURNING fill_id INTO :id`,
      { orderId, executionKey, quantity, priceSen: minorToBind(priceMinor), executedAt, quoteId, id: returningId() },
    );
    return toId(result.outBinds.id[0]);
  },

  async setFillJournal(connection, { fillId, journalId }) {
    await connection.execute('UPDATE bns_execution_fill SET trade_journal_id = :journalId WHERE fill_id = :fillId', { fillId, journalId });
  },

  async insertFillCharge(connection, { fillId, code, amountMinor, detail }) {
    await connection.execute(
      `INSERT INTO bns_fill_charge (fill_id, charge_code, currency, amount, calculation_detail)
       VALUES (:fillId, :code, 'IDR', :amountSen / 100, :detail)`,
      { fillId, code, amountSen: minorToBind(amountMinor), detail: JSON.stringify(detail) },
    );
  },

  /** Locks a position with its cost figures (lock order step 3). Returns null if none. */
  async lockPosition(connection, { paperRunId, instrumentId }) {
    const result = await connection.execute(
      `SELECT position_id, total_quantity, settled_quantity, cost_basis, realized_pnl
         FROM bns_position WHERE paper_run_id = :paperRunId AND instrument_id = :instrumentId FOR UPDATE`,
      { paperRunId, instrumentId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      positionId: toId(row.POSITION_ID),
      totalQuantity: toCount(row.TOTAL_QUANTITY),
      settledQuantity: toCount(row.SETTLED_QUANTITY),
      costBasisMinor: dbToMinor(row.COST_BASIS),
      realizedPnlMinor: dbToMinor(row.REALIZED_PNL),
    };
  },

  async insertPosition(connection, { paperRunId, instrumentId, totalQuantity, settledQuantity, costBasisMinor, now }) {
    await connection.execute(
      `INSERT INTO bns_position (paper_run_id, instrument_id, total_quantity, settled_quantity, cost_basis, realized_pnl, as_of)
       VALUES (:paperRunId, :instrumentId, :totalQuantity, :settledQuantity, :costSen / 100, 0, ${tsParam('now')})`,
      { paperRunId, instrumentId, totalQuantity, settledQuantity, costSen: minorToBind(costBasisMinor), now },
    );
  },

  async updatePosition(connection, { positionId, totalQuantity, settledQuantity, costBasisMinor, realizedPnlMinor, now }) {
    await connection.execute(
      `UPDATE bns_position
          SET total_quantity = :totalQuantity, settled_quantity = :settledQuantity, cost_basis = :costSen / 100,
              realized_pnl = :pnlSen / 100, version = version + 1, as_of = ${tsParam('now')}
        WHERE position_id = :positionId`,
      {
        positionId,
        totalQuantity,
        settledQuantity,
        costSen: minorToBind(costBasisMinor),
        pnlSen: minorToBind(realizedPnlMinor),
        now,
      },
    );
  },

  // ───────────────────────── settlement ─────────────────────────

  /** The due trading day of a trade, or null (same query the order checks use; see market.repository.js). */
  findDueSession: (connection, options) => marketRepository.findDueSession(connection, options),

  async insertSettlement(connection, { fillId, dueSessionId, dueAt }) {
    await connection.execute(
      `INSERT INTO bns_trade_settlement (fill_id, due_session_id, due_at, status)
       VALUES (:fillId, :dueSessionId, ${tsParam('dueAt')}, 'PENDING')`,
      { fillId, dueSessionId, dueAt },
    );
  },

  /** PENDING settlements that are due, with what is needed to lock their run. Oldest first. */
  async listDueSettlements(connection, { now, limit, onlyAccountId = null }) {
    const result = await connection.execute(
      `SELECT st.trade_settlement_id, f.fill_id, f.quantity, f.trade_journal_id, o.order_id, o.side, o.instrument_id,
              o.paper_run_id, o.account_id, a.user_id
         FROM bns_trade_settlement st
         JOIN bns_execution_fill f ON f.fill_id = st.fill_id
         JOIN bns_trade_order o ON o.order_id = f.order_id
         JOIN bns_investment_account a ON a.account_id = o.account_id
        WHERE st.status = 'PENDING' AND st.due_at <= ${tsParam('now')}
          AND (:onlyAccountId IS NULL OR o.account_id = :onlyAccountId)
        ORDER BY st.due_at, st.trade_settlement_id
        FETCH FIRST :limit ROWS ONLY`,
      { now, limit, onlyAccountId },
    );
    return result.rows.map((row) => ({
      settlementId: toId(row.TRADE_SETTLEMENT_ID),
      fillId: toId(row.FILL_ID),
      quantity: toCount(row.QUANTITY),
      tradeJournalId: toId(row.TRADE_JOURNAL_ID),
      orderId: toId(row.ORDER_ID),
      side: row.SIDE,
      instrumentId: toId(row.INSTRUMENT_ID),
      paperRunId: toId(row.PAPER_RUN_ID),
      accountId: toId(row.ACCOUNT_ID),
      userId: toId(row.USER_ID),
    }));
  },

  /** Locks a settlement and returns its status (lock order: after the run and position). */
  async lockSettlement(connection, settlementId) {
    const result = await connection.execute(
      'SELECT status FROM bns_trade_settlement WHERE trade_settlement_id = :settlementId FOR UPDATE',
      { settlementId },
    );
    return result.rows[0]?.STATUS ?? null;
  },

  /** The amount of one line of a posted journal (for example the PAYABLE line of a buy fill). */
  async journalLineAmount(connection, { journalId, code }) {
    const result = await connection.execute(
      `SELECT e.amount FROM bns_ledger_entry e JOIN bns_ledger_account la ON la.ledger_account_id = e.ledger_account_id
        WHERE e.journal_id = :journalId AND la.code = :code`,
      { journalId, code },
    );
    return result.rows[0] ? dbToMinor(result.rows[0].AMOUNT) : null;
  },

  async markSettled(connection, { settlementId, journalId, now }) {
    await connection.execute(
      `UPDATE bns_trade_settlement
          SET status = 'SETTLED', settled_at = ${tsParam('now')}, settlement_journal_id = :journalId
        WHERE trade_settlement_id = :settlementId AND status = 'PENDING'`,
      { settlementId, journalId, now },
    );
  },
};
