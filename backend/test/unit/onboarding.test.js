/**
 * Onboarding rules (slice C3) without a database: the questionnaire, scoring, bands, validity and
 * application numbers.
 */
import {
  answerProblems,
  assessmentStatus,
  bandFor,
  newApplicationNumber,
  QUESTIONNAIRE_VERSION,
  QUESTIONS,
  questionnaireView,
  scoreAnswers,
  validUntil,
  VALIDITY_MONTHS,
} from '../../src/modules/onboarding/onboarding.rules.js';

const all = (code) => Object.fromEntries(QUESTIONS.map((q) => [q.id, code]));

describe('risk questionnaire', () => {
  test('the view has the versions and every question with its options, but no points', () => {
    const view = questionnaireView();
    expect(view).toMatchObject({ questionnaireVersion: QUESTIONNAIRE_VERSION, scoringVersion: expect.any(String), validityMonths: 12 });
    expect(view.disclaimer).toMatch(/Simulasi/);
    expect(view.questions.map((q) => q.id)).toEqual(['q1', 'q2', 'q3', 'q4', 'q5']);
    for (const q of view.questions) {
      expect(q.options.map((o) => o.code)).toEqual(['A', 'B', 'C']);
      expect(q.options.every((o) => !('points' in o))).toBe(true);
    }
  });

  test('answers must cover every question with a known option, and nothing else', () => {
    expect(answerProblems(all('A'))).toEqual([]);
    expect(answerProblems({ ...all('A'), q9: 'A' })).toEqual([{ field: 'answers.q9', issue: 'UNKNOWN_QUESTION' }]);
    const { q3: _dropped, ...missing } = all('B');
    expect(answerProblems(missing)).toEqual([{ field: 'answers.q3', issue: 'MISSING' }]);
    expect(answerProblems({ ...all('C'), q2: 'D' })).toEqual([{ field: 'answers.q2', issue: 'UNKNOWN_OPTION' }]);
  });

  test('scores run from 0 to 100 and give the bands; answers come back in question order', () => {
    expect(scoreAnswers(all('A'))).toMatchObject({ score: 0, riskBand: 'CONSERVATIVE' });
    expect(scoreAnswers(all('B'))).toMatchObject({ score: 50, riskBand: 'MODERATE' });
    expect(scoreAnswers(all('C'))).toMatchObject({ score: 100, riskBand: 'AGGRESSIVE' });
    // 7 of 10 points = 70: the first AGGRESSIVE score.
    expect(scoreAnswers({ q1: 'C', q2: 'C', q3: 'C', q4: 'B', q5: 'A' })).toMatchObject({ score: 70, riskBand: 'AGGRESSIVE' });
    // 3 of 10 points = 30.
    expect(scoreAnswers({ q5: 'B', q4: 'A', q3: 'A', q2: 'C', q1: 'A' })).toEqual({
      score: 30,
      riskBand: 'CONSERVATIVE',
      answers: { q1: 'A', q2: 'C', q3: 'A', q4: 'A', q5: 'B' },
    });
  });

  test('band edges: below 40 conservative, below 70 moderate', () => {
    expect([39.99, 40, 69.99, 70].map(bandFor)).toEqual(['CONSERVATIVE', 'MODERATE', 'MODERATE', 'AGGRESSIVE']);
  });
});

describe('validity and status', () => {
  test('a result is valid for 12 calendar months (UTC)', () => {
    expect(VALIDITY_MONTHS).toBe(12);
    expect(validUntil(new Date('2026-12-04T03:00:00.000Z')).toISOString()).toBe('2027-12-04T03:00:00.000Z');
    expect(validUntil(new Date('2028-02-29T00:00:00.000Z')).toISOString()).toBe('2029-03-01T00:00:00.000Z');
  });

  test('only the newest unexpired result is CURRENT', () => {
    const result = { validUntil: '2027-12-04T03:00:00.000Z' };
    expect(assessmentStatus(result, { newest: true, now: new Date('2027-12-04T02:59:59.999Z') })).toBe('CURRENT');
    expect(assessmentStatus(result, { newest: true, now: new Date('2027-12-04T03:00:00.000Z') })).toBe('EXPIRED');
    expect(assessmentStatus(result, { newest: false, now: new Date('2026-12-05T00:00:00.000Z') })).toBe('SUPERSEDED');
    expect(assessmentStatus({ validUntil: null }, { newest: true, now: new Date() })).toBe('CURRENT');
  });
});

describe('application numbers', () => {
  test('carry the UTC day and six easy-to-read characters', () => {
    const now = new Date('2026-12-04T23:30:00.000Z');
    const numbers = new Set(Array.from({ length: 200 }, () => newApplicationNumber(now)));
    expect(numbers.size).toBeGreaterThan(195);
    for (const number of numbers) expect(number).toMatch(/^APP-20261204-[2-9A-HJ-NP-Z]{6}$/);
  });
});
