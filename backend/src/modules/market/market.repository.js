/**
 * SQL for market reference data: instruments, quotes, the trading calendar and the active
 * simulator rules. Everything here is read-only.
 */
import { normalizeDecimal } from '../../shared/money.js';
import { toBoolean, toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

/** Parses JSON stored in VARCHAR2 columns. The database already checks it is valid JSON. */
const parseJson = (text) => (text ? JSON.parse(text) : null);

// The rule version that is in force at :now. LEFT JOIN, so an instrument without a rule still shows.
const INSTRUMENT_SELECT = `
  SELECT i.instrument_id, i.symbol, i.name, i.status, i.currency, i.asset_type, v.code AS venue_code,
         r.lot_size, r.settlement_days, r.price_step_rules, r.price_limit_method, r.price_limit_parameters
    FROM bns_instrument i
    JOIN bns_venue v ON v.venue_id = i.venue_id
    LEFT JOIN bns_instrument_rule r
      ON r.instrument_id = i.instrument_id
     AND r.effective_from <= ${tsParam('now')}
     AND (r.effective_to IS NULL OR r.effective_to > ${tsParam('now')})`;

function mapInstrument(row, { withRules }) {
  const instrument = {
    instrumentId: toId(row.INSTRUMENT_ID),
    symbol: row.SYMBOL,
    name: row.NAME,
    status: row.STATUS,
    assetType: row.ASSET_TYPE,
    currency: row.CURRENCY,
    venueCode: row.VENUE_CODE,
    lotSize: toCount(row.LOT_SIZE),
    settlementDays: toCount(row.SETTLEMENT_DAYS),
  };
  if (withRules) {
    instrument.priceStepRules = parseJson(row.PRICE_STEP_RULES);
    instrument.priceLimit = row.PRICE_LIMIT_METHOD
      ? { method: row.PRICE_LIMIT_METHOD, parameters: parseJson(row.PRICE_LIMIT_PARAMETERS) }
      : null;
  }
  return instrument;
}

export const marketRepository = {
  async countInstruments(connection) {
    const result = await connection.execute('SELECT COUNT(*) AS total FROM bns_instrument');
    return toCount(result.rows[0].TOTAL);
  },

  /** One page of instruments, sorted by symbol (instrument id breaks ties, so paging is stable). */
  async listInstruments(connection, { offset, limit, now }) {
    const result = await connection.execute(
      `${INSTRUMENT_SELECT}
        ORDER BY i.symbol, i.instrument_id
       OFFSET :offset ROWS FETCH NEXT :limit ROWS ONLY`,
      { offset, limit, now },
    );
    return result.rows.map((row) => mapInstrument(row, { withRules: false }));
  },

  async findInstrument(connection, { instrumentId, now }) {
    const result = await connection.execute(`${INSTRUMENT_SELECT} WHERE i.instrument_id = :instrumentId`, { instrumentId, now });
    return result.rows[0] ? mapInstrument(result.rows[0], { withRules: true }) : null;
  },

  /** The newest quote of an instrument in one dataset, or null. Prices are exact strings. */
  async findLatestQuote(connection, { instrumentId, datasetId }) {
    const result = await connection.execute(
      `SELECT q.quote_id, ${tsText('q.observed_at')} AS observed_at, q.last_price, q.bid_price, q.ask_price,
              q.trading_status, q.source_sequence, d.data_mode, d.name AS dataset_name
         FROM bns_market_quote q
         JOIN bns_market_dataset d ON d.dataset_id = q.dataset_id
        WHERE q.instrument_id = :instrumentId AND q.dataset_id = :datasetId
        ORDER BY q.observed_at DESC, q.source_sequence DESC NULLS LAST, q.quote_id DESC
        FETCH FIRST 1 ROWS ONLY`,
      { instrumentId, datasetId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      quoteId: toId(row.QUOTE_ID),
      observedAt: row.OBSERVED_AT,
      lastPrice: normalizeDecimal(row.LAST_PRICE),
      bidPrice: normalizeDecimal(row.BID_PRICE),
      askPrice: normalizeDecimal(row.ASK_PRICE),
      tradingStatus: row.TRADING_STATUS,
      sourceSequence: row.SOURCE_SEQUENCE === null ? null : toCount(row.SOURCE_SEQUENCE),
      dataMode: row.DATA_MODE,
      datasetName: row.DATASET_NAME,
    };
  },

  /** The ACTIVE simulator rules (BNS_SIMULATION_POLICY), or null if none is active. */
  async findActiveSimulationPolicy(connection) {
    const result = await connection.execute(
      `SELECT version_code, max_quote_age_seconds FROM bns_simulation_policy WHERE status = 'ACTIVE'`,
    );
    const row = result.rows[0];
    return row ? { versionCode: row.VERSION_CODE, maxQuoteAgeSeconds: toCount(row.MAX_QUOTE_AGE_SECONDS) } : null;
  },

  /**
   * The settlement (due) day of a trade: the Nth settlement day AFTER the trade date, counting
   * settlement days only, never calendar days (T+2 skips weekends and holidays).
   * Returns null when the calendar does not reach that far: the caller must then stop visibly,
   * never guess a date (developer guide 9.6, acceptance case TRADE-13).
   */
  async findDueSession(connection, { venueId, tradeDate, settlementDays }) {
    const result = await connection.execute(
      `SELECT session_id, TO_CHAR(session_date, 'YYYY-MM-DD') AS session_date
         FROM bns_trading_session
        WHERE venue_id = :venueId AND session_date > TO_DATE(:tradeDate, 'YYYY-MM-DD') AND is_settlement_day = 1
        ORDER BY session_date
       OFFSET :skip ROWS FETCH NEXT 1 ROWS ONLY`,
      { venueId, tradeDate, skip: Math.max(settlementDays - 1, 0) },
    );
    const row = result.rows[0];
    return row ? { sessionId: toId(row.SESSION_ID), sessionDate: row.SESSION_DATE } : null;
  },

  /** The trading-calendar row of a venue for a local date ("YYYY-MM-DD"), or null. */
  async findSession(connection, { venueId, sessionDate }) {
    const result = await connection.execute(
      `SELECT s.session_id, v.code AS venue_code, v.time_zone, TO_CHAR(s.session_date, 'YYYY-MM-DD') AS session_date,
              s.is_settlement_day, ${tsText('s.opens_at')} AS opens_at, ${tsText('s.closes_at')} AS closes_at
         FROM bns_trading_session s
         JOIN bns_venue v ON v.venue_id = s.venue_id
        WHERE s.venue_id = :venueId AND s.session_date = TO_DATE(:sessionDate, 'YYYY-MM-DD')`,
      { venueId, sessionDate },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      sessionId: toId(row.SESSION_ID),
      venueCode: row.VENUE_CODE,
      timeZone: row.TIME_ZONE,
      sessionDate: row.SESSION_DATE,
      isSettlementDay: toBoolean(row.IS_SETTLEMENT_DAY),
      opensAt: row.OPENS_AT,
      closesAt: row.CLOSES_AT,
    };
  },

  /** The intraday phases of a session, in order. */
  async listPhases(connection, sessionId) {
    const result = await connection.execute(
      `SELECT phase_code, sequence_no, ${tsText('starts_at')} AS starts_at, ${tsText('ends_at')} AS ends_at,
              accepts_orders, allows_matching
         FROM bns_session_phase
        WHERE session_id = :sessionId
        ORDER BY sequence_no`,
      { sessionId },
    );
    return result.rows.map((row) => ({
      phaseCode: row.PHASE_CODE,
      sequenceNo: toCount(row.SEQUENCE_NO),
      startsAt: row.STARTS_AT,
      endsAt: row.ENDS_AT,
      acceptsOrders: toBoolean(row.ACCEPTS_ORDERS),
      allowsMatching: toBoolean(row.ALLOWS_MATCHING),
    }));
  },
};
