/**
 * Support rules: SLA deadlines, readable case numbers and who on the staff may do what.
 */
import { customerCanReply, newCaseNumber, slaDeadlines, staffAccess } from '../../src/modules/support/support.rules.js';

describe('slaDeadlines', () => {
  const opened = new Date('2026-12-03T02:00:00.000Z');

  test('NORMAL: first answer within 24 hours, resolution within 5 days', () => {
    expect(slaDeadlines('NORMAL', opened)).toEqual({
      firstResponseDueAt: new Date('2026-12-04T02:00:00.000Z'),
      resolutionDueAt: new Date('2026-12-08T02:00:00.000Z'),
    });
  });

  test('URGENT is faster; an unknown priority falls back to NORMAL', () => {
    expect(slaDeadlines('URGENT', opened).firstResponseDueAt).toEqual(new Date('2026-12-03T03:00:00.000Z'));
    expect(slaDeadlines('WHATEVER', opened)).toEqual(slaDeadlines('NORMAL', opened));
  });
});

describe('newCaseNumber', () => {
  test('Jakarta date plus six readable characters', () => {
    // 2026-12-03 20:00 UTC is already 2026-12-04 in Jakarta.
    expect(newCaseNumber(new Date('2026-12-03T20:00:00.000Z'), () => 0)).toBe('SUP-20261204-AAAAAA');
    expect(newCaseNumber(new Date())).toMatch(/^SUP-\d{8}-[A-HJ-NP-Z2-9]{6}$/);
  });
});

describe('staffAccess', () => {
  const agent = { userId: 7, roles: ['SUPPORT'] };
  const admin = { userId: 9, roles: ['ADMIN'] };

  test('an open case in the queue can be seen and taken, not worked on', () => {
    expect(staffAccess({ status: 'OPEN', assignedUserId: null }, agent)).toEqual({ canView: true, canAssign: true, canWork: false });
  });

  test("my assigned case can be worked on; someone else's is hidden (but not from ADMIN)", () => {
    expect(staffAccess({ status: 'ASSIGNED', assignedUserId: 7 }, agent)).toEqual({ canView: true, canAssign: false, canWork: true });
    expect(staffAccess({ status: 'ASSIGNED', assignedUserId: 8 }, agent)).toEqual({ canView: false, canAssign: false, canWork: false });
    expect(staffAccess({ status: 'ASSIGNED', assignedUserId: 8 }, admin).canView).toBe(true);
  });

  test('a resolved case takes no more work', () => {
    expect(staffAccess({ status: 'RESOLVED', assignedUserId: 7 }, agent).canWork).toBe(false);
    expect(customerCanReply('RESOLVED')).toBe(false);
    expect(customerCanReply('ASSIGNED')).toBe(true);
  });
});
