/**
 * Current state of each service switch (order submission, transfers, AI, ...).
 *
 * A service is OFF when its newest event is DISABLE and that event has not expired yet.
 * A service with no events is ON. Later slices will check these switches before acting
 * (for example, no new orders while ORDER_SUBMISSION is off).
 */
import { toDbTimestamp } from '../../shared/time.js';

// Same list as the CHECK constraint on BNS_SERVICE_CONTROL_EVENT.SERVICE_CODE.
export const SERVICE_CODES = ['ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA'];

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
        const disabled = event?.action === 'DISABLE' && (!event.expiresAt || new Date(event.expiresAt) > now);
        return {
          serviceCode,
          enabled: !disabled,
          lastChange: event ? { action: event.action, effectiveAt: event.effectiveAt, expiresAt: event.expiresAt, reason: event.reason } : null,
        };
      });
    },
  };
}
