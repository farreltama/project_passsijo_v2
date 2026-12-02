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
import { notFound, serviceUnavailable } from '../../shared/errors.js';
import { toOffset } from '../../shared/pagination.js';
import { jakartaDate, toDbTimestamp } from '../../shared/time.js';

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
