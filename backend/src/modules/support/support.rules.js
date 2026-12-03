/**
 * Support case rules. Pure functions, no database.
 *
 * Life of a case:
 *   OPEN      the customer opened it; nobody works on it yet (it is in the staff queue)
 *   ASSIGNED  a support agent took it; only that agent replies and resolves
 *   RESOLVED  the agent answered and closed the question (a resolved case takes no more replies;
 *             the customer opens a new case)
 *   CLOSED    exists in the schema for later use (for example auto-close); not set in slice C1
 *
 * Service levels (SLA_POLICY_VERSION) by priority: when the first answer and the resolution are
 * due. Every case is opened as NORMAL; staff tools to change the priority come later.
 */
import { randomInt } from 'node:crypto';
import { jakartaDate } from '../../shared/time.js';

export const SLA_POLICY_VERSION = 'SIM-SLA-1';
export const MAX_OPEN_CASES_PER_CUSTOMER = 5;

/** Categories a customer may choose. APPEAL needs a moderation action and comes with moderation. */
export const CUSTOMER_CATEGORIES = Object.freeze(['ACCOUNT', 'TRADING', 'FUNDING', 'TECHNICAL', 'AI', 'COMMUNITY', 'OTHER']);

const HOUR_MS = 60 * 60 * 1000;
const SLA_HOURS = Object.freeze({
  URGENT: { firstResponse: 1, resolution: 24 },
  HIGH: { firstResponse: 4, resolution: 48 },
  NORMAL: { firstResponse: 24, resolution: 120 },
  LOW: { firstResponse: 72, resolution: 240 },
});

/** When the first answer and the resolution are due for a case opened at `openedAt`. */
export function slaDeadlines(priority, openedAt) {
  const hours = SLA_HOURS[priority] ?? SLA_HOURS.NORMAL;
  return {
    firstResponseDueAt: new Date(openedAt.getTime() + hours.firstResponse * HOUR_MS),
    resolutionDueAt: new Date(openedAt.getTime() + hours.resolution * HOUR_MS),
  };
}

// No 0/O or 1/I, so a customer can read the number out on the phone without mistakes.
const CASE_NUMBER_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A new case number such as "SUP-20261203-7KQ2MX" (Jakarta date + 6 random characters). */
export function newCaseNumber(now, pick = (n) => randomInt(n)) {
  const suffix = Array.from({ length: 6 }, () => CASE_NUMBER_LETTERS[pick(CASE_NUMBER_LETTERS.length)]).join('');
  return `SUP-${jakartaDate(now).replaceAll('-', '')}-${suffix}`;
}

/** Can the customer still write on a case with this status? */
export const customerCanReply = (status) => status === 'OPEN' || status === 'ASSIGNED';

/**
 * What a staff member may do with a case, given who is assigned.
 * @returns {{ canView: boolean, canAssign: boolean, canWork: boolean }}
 *   canView    unassigned cases (to pick one up) and the agent's own cases; ADMIN sees every case
 *   canAssign  only an OPEN case nobody has taken
 *   canWork    reply and resolve: only the assigned agent, while ASSIGNED
 */
export function staffAccess(supportCase, { userId, roles }) {
  const unassigned = supportCase.status === 'OPEN' && supportCase.assignedUserId === null;
  const mine = supportCase.assignedUserId === userId;
  return {
    canView: unassigned || mine || roles.includes('ADMIN'),
    canAssign: unassigned,
    canWork: mine && supportCase.status === 'ASSIGNED',
  };
}
