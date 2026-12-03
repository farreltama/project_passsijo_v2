/**
 * Consent rules (developer guide 14.3). Pure functions, no database.
 *
 * - Every policy has a kind. TERMS are accepted or declined, CONSENT is granted or revoked, a
 *   NOTICE can only be acknowledged (ACCEPT).
 * - Decisions are append-only events. The user's current decision for a purpose is their NEWEST
 *   event for that purpose (highest sequence number, then highest event id).
 * - Only GRANT or ACCEPT permits a use, and only for the CURRENT version of the policy. A decision
 *   on an older version does not carry over to a changed policy: the user must decide again.
 * - No policy, or no decision, means "not permitted" (deny by default).
 */

/** Which actions a user may take for each kind of policy. */
export const ACTIONS_BY_KIND = Object.freeze({
  TERMS: Object.freeze(['ACCEPT', 'DECLINE']),
  CONSENT: Object.freeze(['GRANT', 'REVOKE']),
  NOTICE: Object.freeze(['ACCEPT']),
});

/** The actions that permit the use the policy describes. */
const PERMITTING_ACTIONS = new Set(['GRANT', 'ACCEPT']);

/** Every purpose code the database allows (BNS_CONSENT_POLICY.purpose_code). */
export const PURPOSE_CODES = Object.freeze([
  'PORTFOLIO_AI',
  'ACCOUNT_LINK',
  'OPTIONAL_ANALYTICS',
  'WONDR_IDENTITY_SHARE',
  'WONDR_PORTFOLIO_DISPLAY',
  'TERMS_ACCEPTANCE',
  'MARKETING_COMMUNICATIONS',
]);

export const CONSENT_ACTIONS = Object.freeze(['GRANT', 'REVOKE', 'ACCEPT', 'DECLINE']);

/** True when `action` is allowed for a policy of this kind. */
export const isActionAllowed = (policyKind, action) => (ACTIONS_BY_KIND[policyKind] ?? []).includes(action);

/**
 * The user's standing for one purpose.
 *
 * @param {object|null} policy    the current policy version ({ policyId, ... }) or null
 * @param {object|null} decision  the user's newest decision for the purpose ({ policyId, action, ... }) or null
 * @returns {{ status: string, permitted: boolean }}
 *   status: NO_DECISION    the user never decided for this purpose
 *           OUTDATED       the newest decision was for an older version; ask again
 *           GRANTED / REVOKED / ACCEPTED / DECLINED   the decision on the current version
 */
export function consentStanding(policy, decision) {
  if (!policy || !decision) return { status: 'NO_DECISION', permitted: false };
  if (decision.policyId !== policy.policyId) return { status: 'OUTDATED', permitted: false };
  const status = { GRANT: 'GRANTED', REVOKE: 'REVOKED', ACCEPT: 'ACCEPTED', DECLINE: 'DECLINED' }[decision.action];
  return { status, permitted: PERMITTING_ACTIONS.has(decision.action) };
}
