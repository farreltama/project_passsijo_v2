/**
 * Market data rules.
 *
 * - All prices are synthetic (simulated). Responses say so with `synthetic: true`.
 * - A quote older than the active simulator rule `max_quote_age_seconds` is marked `isStale`.
 *   The app shows it with a "stale" label; it must never be used to execute an order.
 * - "Today" is the calendar date in Jakarta, because the venue trades in Asia/Jakarta time.
 * - A missing calendar day is a setup problem, so it returns 503 CALENDAR_NOT_AVAILABLE instead of
 *   guessing.
 */
import { badRequest, notFound, serviceUnavailable } from '../../shared/errors.js';
import { toOffset } from '../../shared/pagination.js';
import { jakartaDate, toDbTimestamp } from '../../shared/time.js';

const DEFAULT_BAR_DAYS = 30;
const MAX_BAR_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from one YYYY-MM-DD date to another (negative when `to` is earlier). */
const daysBetween = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);

/** A YYYY-MM-DD date moved by a number of calendar days. */
const shiftDate = (date, days) => new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);

export function createMarketService({ db, repository, clock, marketConfig }) {
  return {
    async listInstruments(page) {
      const now = toDbTimestamp(clock.now());
      return db.withConnection(async (connection) => {
        const total = await repository.countInstruments(connection);
        const data = await repository.listInstruments(connection, { ...toOffset(page), now });
        return { data, total };
      });
    },

    async getInstrument(instrumentId) {
      const now = toDbTimestamp(clock.now());
      const instrument = await db.withConnection((connection) => repository.findInstrument(connection, { instrumentId, now }));
      if (!instrument) throw notFound('INSTRUMENT_NOT_FOUND', 'Instrument not found.');
      return instrument;
    },

    async getLatestQuote(instrumentId) {
      const now = clock.now();
      return db.withConnection(async (connection) => {
        const instrument = await repository.findInstrument(connection, { instrumentId, now: toDbTimestamp(now) });
        if (!instrument) throw notFound('INSTRUMENT_NOT_FOUND', 'Instrument not found.');
        const quote = await repository.findLatestQuote(connection, { instrumentId, datasetId: marketConfig.datasetId });
        if (!quote) throw notFound('QUOTE_NOT_FOUND', 'No price is available for this instrument yet.');
        const policy = await repository.findActiveSimulationPolicy(connection);

        const ageSeconds = Math.max(0, Math.floor((now.getTime() - new Date(quote.observedAt).getTime()) / 1000));
        // Without an active policy we cannot judge freshness, so we play safe and call it stale.
        const isStale = policy ? ageSeconds > policy.maxQuoteAgeSeconds : true;
        return {
          instrumentId: instrument.instrumentId,
          symbol: instrument.symbol,
          ...quote,
          synthetic: quote.dataMode === 'SYNTHETIC',
          ageSeconds,
          isStale,
          maxQuoteAgeSeconds: policy?.maxQuoteAgeSeconds ?? null,
          asOf: now.toISOString(),
        };
      });
    },

    /**
     * Daily bars of an instrument (dates are Jakarta calendar dates, both inclusive).
     * Default: the 30 days up to today. At most 366 days per request, so one call stays cheap.
     */
    async getBars(instrumentId, { from, to } = {}) {
      const now = clock.now();
      const toDate = to ?? jakartaDate(now);
      const fromDate = from ?? shiftDate(toDate, -(DEFAULT_BAR_DAYS - 1));
      const span = daysBetween(fromDate, toDate);
      if (span < 0) {
        throw badRequest('VALIDATION_FAILED', '`from` must not be after `to`.', [
          { location: 'query', field: 'from', issue: 'AFTER_TO', message: 'Choose a start date on or before the end date.' },
        ]);
      }
      if (span >= MAX_BAR_DAYS) {
        throw badRequest('VALIDATION_FAILED', `Ask for at most ${MAX_BAR_DAYS} days at a time.`, [
          { location: 'query', field: 'from', issue: 'RANGE_TOO_LONG', message: `The range has ${span + 1} days; the limit is ${MAX_BAR_DAYS}.` },
        ]);
      }
      return db.withConnection(async (connection) => {
        const instrument = await repository.findInstrument(connection, { instrumentId, now: toDbTimestamp(now) });
        if (!instrument) throw notFound('INSTRUMENT_NOT_FOUND', 'Instrument not found.');
        const data = await repository.listDailyBars(connection, { instrumentId, datasetId: marketConfig.datasetId, from: fromDate, to: toDate });
        return { instrumentId, symbol: instrument.symbol, synthetic: true, from: fromDate, to: toDate, data, asOf: now.toISOString() };
      });
    },

    /**
     * The newest level of every index. Nothing produces new index levels yet (the schema has no
     * list of member stocks), so a level is marked `isStale` when it is older than the newest
     * day that has stock prices. A stale level is shown as it is, never recalculated or guessed.
     */
    async listIndices() {
      const now = clock.now();
      const { newestMarketSessionDate, indices } = await db.withConnection((connection) =>
        repository.listIndexLevels(connection, { datasetId: marketConfig.datasetId }),
      );
      return {
        synthetic: true,
        newestMarketSessionDate,
        data: indices.map((index) => ({
          ...index,
          isStale: index.sessionDate === null || (newestMarketSessionDate !== null && index.sessionDate < newestMarketSessionDate),
        })),
        asOf: now.toISOString(),
      };
    },

    async getTodaySession() {
      const now = clock.now();
      const sessionDate = jakartaDate(now);
      return db.withConnection(async (connection) => {
        const session = await repository.findSession(connection, { venueId: marketConfig.venueId, sessionDate });
        if (!session) {
          throw serviceUnavailable('CALENDAR_NOT_AVAILABLE', 'The trading calendar does not cover today. Operations has been asked to fix it.');
        }
        const phases = await repository.listPhases(connection, session.sessionId);
        const nowMs = now.getTime();
        const current = phases.find((phase) => new Date(phase.startsAt).getTime() <= nowMs && nowMs < new Date(phase.endsAt).getTime());
        return {
          ...session,
          isTradingDay: session.opensAt !== null,
          currentPhase: current?.phaseCode ?? null,
          phases,
          asOf: now.toISOString(),
        };
      });
    },
  };
}
