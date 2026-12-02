/**
 * Current state of each service switch (order submission, transfers, AI, ...).
 *
 * A service is OFF when its newest event is DISABLE and that event has not expired yet.
 * A service with no events is ON. Later slices will check these switches before acting
 * (for example, no new orders while ORDER_SUBMISSION is off).
 */
import { serviceUnavailable } from '../../shared/errors.js';
import { toDbTimestamp } from '../../shared/time.js';

// Same list as the CHECK constraint on BNS_SERVICE_CONTROL_EVENT.SERVICE_CODE.
export const SERVICE_CODES = ['ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA'];

/** True when the newest event switches the service off and has not expired yet. */
const isDisabled = (event, now) => event?.action === 'DISABLE' && (!event.expiresAt || new Date(event.expiresAt) > now);

export function createServiceControlsService({ db, repository, clock, environment }) {
  return {
    async getCurrentStates() {
      const now = clock.now();
      const events = await db.withConnection((connection) =>
        repository.findLatestEvents(connection, { environment, now: toDbTimestamp(now) }),
      );
      const byService = new Map(events.map((event) => [event.serviceCode, event]));

      return SERVICE_CODES.map((serviceCode) => {
        const event = byService.get(serviceCode);
        return {
          serviceCode,
          enabled: !isDisabled(event, now),
          lastChange: event ? { action: event.action, effectiveAt: event.effectiveAt, expiresAt: event.expiresAt, reason: event.reason } : null,
        };
      });
    },

    /**
     * Stops an action while operations has switched its service off (for example during an
     * incident). Read fresh inside the caller's transaction, never cached, so a switch works at once.
     * Throws 503 SERVICE_PAUSED.
     */
    async isEnabled(connection, serviceCode) {
      const now = clock.now();
      const events = await repository.findLatestEvents(connection, { environment, now: toDbTimestamp(now) });
      return !isDisabled(events.find((event) => event.serviceCode === serviceCode), now);
    },

    async assertEnabled(connection, serviceCode) {
      const now = clock.now();
      const events = await repository.findLatestEvents(connection, { environment, now: toDbTimestamp(now) });
      if (isDisabled(events.find((event) => event.serviceCode === serviceCode), now)) {
        throw serviceUnavailable('SERVICE_PAUSED', 'This service is paused for maintenance. Please try again later.');
      }
    },
  };
}
