/**
 * "Where are we in the trading day?" Shared by every worker job.
 *
 * Reads today's session (Jakarta date) of the configured venue, its phases and the phase at `now`.
 */
import { jakartaDate } from '../../shared/time.js';
import { phaseAt } from './simulator.rules.js';

/**
 * @returns {Promise<{ session, phases, phase, sessionDate } | null>} null when today is not a
 *          trading day (weekend, holiday, or missing from the calendar)
 */
export async function loadMarketDay(connection, { marketRepository, venueId, now }) {
  const sessionDate = jakartaDate(now);
  const session = await marketRepository.findSession(connection, { venueId, sessionDate });
  if (!session?.opensAt) return null;
  const phases = await marketRepository.listPhases(connection, session.sessionId);
  return { session, phases, phase: phaseAt(phases, now), sessionDate };
}

/** True once today's first phase (pre-opening) has started. */
export const dayHasStarted = (day, now) =>
  day.phases.length > 0 && now.getTime() >= Math.min(...day.phases.map((phase) => new Date(phase.startsAt).getTime()));
