/**
 * Consent rules (developer guide 14.3): only the newest decision counts, only GRANT/ACCEPT on the
 * CURRENT policy version permits a use, and no policy or no decision means "no".
 */
import { consentStanding, isActionAllowed } from '../../src/modules/consent/consent.rules.js';

const current = { policyId: 8, purposeCode: 'PORTFOLIO_AI', version: 2 };
const decision = (action, policyId = 8) => ({ policyId, action });

describe('consentStanding', () => {
  test('no policy or no decision is never permitted', () => {
    expect(consentStanding(null, decision('GRANT'))).toEqual({ status: 'NO_DECISION', permitted: false });
    expect(consentStanding(current, null)).toEqual({ status: 'NO_DECISION', permitted: false });
  });

  test('a grant on an older version does not carry over to a changed policy', () => {
    expect(consentStanding(current, decision('GRANT', 1))).toEqual({ status: 'OUTDATED', permitted: false });
  });

  test('GRANT and ACCEPT permit; REVOKE and DECLINE do not', () => {
    expect(consentStanding(current, decision('GRANT'))).toEqual({ status: 'GRANTED', permitted: true });
    expect(consentStanding(current, decision('ACCEPT'))).toEqual({ status: 'ACCEPTED', permitted: true });
    expect(consentStanding(current, decision('REVOKE'))).toEqual({ status: 'REVOKED', permitted: false });
    expect(consentStanding(current, decision('DECLINE'))).toEqual({ status: 'DECLINED', permitted: false });
  });
});

describe('isActionAllowed', () => {
  test('terms are accepted or declined, consents granted or revoked, notices acknowledged', () => {
    expect(isActionAllowed('TERMS', 'ACCEPT')).toBe(true);
    expect(isActionAllowed('TERMS', 'GRANT')).toBe(false);
    expect(isActionAllowed('CONSENT', 'REVOKE')).toBe(true);
    expect(isActionAllowed('CONSENT', 'ACCEPT')).toBe(false);
    expect(isActionAllowed('NOTICE', 'ACCEPT')).toBe(true);
    expect(isActionAllowed('NOTICE', 'DECLINE')).toBe(false);
    expect(isActionAllowed('UNKNOWN', 'ACCEPT')).toBe(false);
  });
});
