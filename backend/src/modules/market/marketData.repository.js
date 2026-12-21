/**
 * SQL for the simulated market data the worker produces and reads (developer guide 3.3: the market
 * module owns instruments, quotes and daily bars): tradable instruments with their rule, the active
 * simulation policy, quotes and daily bars. The API's read-only market queries are in
 * market.repository.js. Repository rules as everywhere: connection from the caller, bind
 * variables only, no commits. Money is written as whole sen (`:xSen / 100`).
 */
import { returningId } from '../../db/oracle.js';
import { dbToMinor, minorToBind } from '../../shared/money.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

const parseJson = (text) => (text ? JSON.parse(text) : null);

export const marketDataRepository = {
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

  /**
   * Locks today's bar of one instrument. The market feed takes this lock before it reads the
   * newest quote, so two workers cannot both write the next quote of the same instrument: the
   * second waits, then sees the first one's quote and finds it too soon for another.
   */
  async lockDailyBar(connection, dailyBarId) {
    await connection.execute('SELECT market_daily_bar_id FROM bns_market_daily_bar WHERE market_daily_bar_id = :dailyBarId FOR UPDATE', { dailyBarId });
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

  /**
   * Every index with its members on one session date (BNS_INDEX_CONSTITUENT rows valid that day).
   * Indices without members are left out.
   */
  async listIndexMembers(connection, { sessionDate }) {
    const result = await connection.execute(
      `SELECT x.index_id, x.code, c.instrument_id, c.index_shares
         FROM bns_market_index x
         JOIN bns_index_constituent c ON c.index_id = x.index_id
        WHERE c.valid_from <= TO_DATE(:sessionDate, 'YYYY-MM-DD')
          AND (c.valid_to IS NULL OR c.valid_to > TO_DATE(:sessionDate, 'YYYY-MM-DD'))
        ORDER BY x.code, c.instrument_id`,
      { sessionDate },
    );
    const indices = new Map();
    for (const row of result.rows) {
      const indexId = toId(row.INDEX_ID);
      if (!indices.has(indexId)) indices.set(indexId, { indexId, code: row.CODE, members: [] });
      indices.get(indexId).members.push({ instrumentId: toId(row.INSTRUMENT_ID), indexShares: Number(row.INDEX_SHARES) });
    }
    return [...indices.values()];
  },

  /** The close level of an index on the newest day before `sessionDate` that has one, or null. */
  async findPreviousIndexClose(connection, { indexId, datasetId, sessionDate }) {
    const result = await connection.execute(
      `SELECT b.close_level
         FROM bns_index_daily_bar b
         JOIN bns_trading_session s ON s.session_id = b.session_id
        WHERE b.index_id = :indexId AND b.dataset_id = :datasetId AND b.close_level IS NOT NULL
          AND s.session_date < TO_DATE(:sessionDate, 'YYYY-MM-DD')
        ORDER BY s.session_date DESC, b.revision_no DESC
        FETCH FIRST 1 ROWS ONLY`,
      { indexId, datasetId, sessionDate },
    );
    return result.rows[0] ? Number(result.rows[0].CLOSE_LEVEL) : null;
  },

  /** Today's bars (newest revision) of some stocks: open, last price (close) and previous close, as strings. */
  async listMemberBars(connection, { instrumentIds, datasetId, sessionId }) {
    if (instrumentIds.length === 0) return new Map();
    const binds = Object.fromEntries(instrumentIds.map((id, i) => [`id${i}`, id]));
    const result = await connection.execute(
      `SELECT b.instrument_id, b.open_price, b.close_price, b.previous_close
         FROM bns_market_daily_bar b
        WHERE b.dataset_id = :datasetId AND b.session_id = :sessionId
          AND b.instrument_id IN (${instrumentIds.map((_, i) => `:id${i}`).join(', ')})
          AND b.revision_no = (SELECT MAX(b2.revision_no) FROM bns_market_daily_bar b2
                                WHERE b2.instrument_id = b.instrument_id AND b2.dataset_id = b.dataset_id AND b2.session_id = b.session_id)`,
      { datasetId, sessionId, ...binds },
    );
    const text = (value) => (value === null ? null : String(value));
    return new Map(
      result.rows.map((row) => [toId(row.INSTRUMENT_ID), { open: text(row.OPEN_PRICE), close: text(row.CLOSE_PRICE), previousClose: text(row.PREVIOUS_CLOSE) }]),
    );
  },

  /** Today's index bar (newest revision), locked for the update, or null. */
  async lockIndexBar(connection, { indexId, datasetId, sessionId }) {
    const result = await connection.execute(
      `SELECT index_daily_bar_id FROM bns_index_daily_bar
        WHERE index_daily_bar_id = (SELECT index_daily_bar_id FROM bns_index_daily_bar
                                     WHERE index_id = :indexId AND dataset_id = :datasetId AND session_id = :sessionId
                                     ORDER BY revision_no DESC FETCH FIRST 1 ROWS ONLY)
          FOR UPDATE`,
      { indexId, datasetId, sessionId },
    );
    return result.rows[0] ? { indexDailyBarId: toId(result.rows[0].INDEX_DAILY_BAR_ID) } : null;
  },

  /** Opens today's index bar (revision 1). */
  async insertIndexBar(connection, { indexId, datasetId, sessionId, open, close, previousClose, now }) {
    await connection.execute(
      `INSERT INTO bns_index_daily_bar (index_id, dataset_id, session_id, revision_no, open_level, high_level, low_level,
                                        close_level, previous_close, available_at)
       VALUES (:indexId, :datasetId, :sessionId, 1, :openLevel, GREATEST(:openLevel, :closeLevel), LEAST(:openLevel, :closeLevel),
               :closeLevel, :previousClose, ${tsParam('now')})`,
      { indexId, datasetId, sessionId, openLevel: open, closeLevel: close, previousClose, now },
    );
  },

  /** Moves today's index level: new close, high and low widened to include it. */
  async updateIndexBar(connection, { indexDailyBarId, close }) {
    await connection.execute(
      `UPDATE bns_index_daily_bar
          SET close_level = :closeLevel,
              high_level = GREATEST(NVL(high_level, :closeLevel), :closeLevel),
              low_level = LEAST(NVL(low_level, :closeLevel), :closeLevel)
        WHERE index_daily_bar_id = :indexDailyBarId`,
      { indexDailyBarId, closeLevel: close },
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
};
