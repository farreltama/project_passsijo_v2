/**
 * Rules for onboarding (slice C3): the risk questionnaire, its scoring, and the account application.
 * Pure functions, no database.
 *
 * - The questionnaire lives here in code, with a version. The database keeps only the version, the
 *   option codes the user chose ({"q1": "B", ...}), the score and the band; never free text. When the
 *   questions or the scoring change, both versions change, so old results stay explainable.
 * - This is a simulation: the band does not prove that a real investment suits anyone, and it does
 *   not limit trading. A current (unexpired) result is needed to apply for a paper account.
 * - An application is decided at once by the system (no staff review): approval only means
 *   "may use the simulator".
 */
import { randomInt } from 'node:crypto';

export const QUESTIONNAIRE_VERSION = 'SIM-RQ-3';
export const SCORING_VERSION = 'SIM-RS-3';

/** How long a result stays valid. After that the customer answers again before a new application. */
export const VALIDITY_MONTHS = 12;

export const DISCLAIMER =
  'Simulasi: profil risiko ini hanya untuk latihan di BIONS dan bukan penilaian kesesuaian investasi yang resmi.';

/**
 * The questions shown to the customer, in order. Each option has a fixed number of points.
 * Keep the ids stable ("q1" ...) because answers are stored by id.
 */
export const QUESTIONS = Object.freeze([
  {
    id: 'q1',
    text: 'Apa tujuan utama Anda berinvestasi?',
    options: [
      { code: 'A', text: 'Menjaga nilai uang, tidak mau rugi', points: 0 },
      { code: 'B', text: 'Pertumbuhan yang seimbang', points: 1 },
      { code: 'C', text: 'Pertumbuhan setinggi mungkin', points: 2 },
    ],
  },
  {
    id: 'q2',
    text: 'Berapa lama Anda berencana menyimpan investasi?',
    options: [
      { code: 'A', text: 'Kurang dari 1 tahun', points: 0 },
      { code: 'B', text: '1 sampai 5 tahun', points: 1 },
      { code: 'C', text: 'Lebih dari 5 tahun', points: 2 },
    ],
  },
  {
    id: 'q3',
    text: 'Jika nilai portofolio Anda turun 20% dalam sebulan, apa yang Anda lakukan?',
    options: [
      { code: 'A', text: 'Menjual semuanya', points: 0 },
      { code: 'B', text: 'Menunggu dan tidak melakukan apa-apa', points: 1 },
      { code: 'C', text: 'Membeli lagi selagi harga turun', points: 2 },
    ],
  },
  {
    id: 'q4',
    text: 'Seberapa berpengalaman Anda dengan saham?',
    options: [
      { code: 'A', text: 'Belum pernah', points: 0 },
      { code: 'B', text: 'Kurang dari 2 tahun', points: 1 },
      { code: 'C', text: '2 tahun atau lebih', points: 2 },
    ],
  },
  {
    id: 'q5',
    text: 'Berapa bagian dari tabungan Anda yang siap ditaruh di saham?',
    options: [
      { code: 'A', text: 'Kurang dari 10%', points: 0 },
      { code: 'B', text: '10% sampai 30%', points: 1 },
      { code: 'C', text: 'Lebih dari 30%', points: 2 },
    ],
  },
]);

const MAX_POINTS = QUESTIONS.reduce((sum, q) => sum + Math.max(...q.options.map((o) => o.points)), 0);

/** The questionnaire as the API shows it (no points, so the answers cannot be steered by them). */
export function questionnaireView() {
  return {
    questionnaireVersion: QUESTIONNAIRE_VERSION,
    scoringVersion: SCORING_VERSION,
    validityMonths: VALIDITY_MONTHS,
    disclaimer: DISCLAIMER,
    questions: QUESTIONS.map((q) => ({ id: q.id, text: q.text, options: q.options.map(({ code, text }) => ({ code, text })) })),
  };
}

/**
 * Checks that every question has exactly one known option and nothing else was sent.
 * @param {Record<string, string>} answers
 * @returns {{ field: string, issue: string }[]} problems; empty when the answers are complete
 */
export function answerProblems(answers) {
  const problems = [];
  const known = new Set(QUESTIONS.map((q) => q.id));
  for (const key of Object.keys(answers)) {
    if (!known.has(key)) problems.push({ field: `answers.${key}`, issue: 'UNKNOWN_QUESTION' });
  }
  for (const q of QUESTIONS) {
    const value = answers[q.id];
    if (value === undefined) problems.push({ field: `answers.${q.id}`, issue: 'MISSING' });
    else if (!q.options.some((o) => o.code === value)) problems.push({ field: `answers.${q.id}`, issue: 'UNKNOWN_OPTION' });
  }
  return problems;
}

/** The band for a score from 0 to 100. */
export function bandFor(score) {
  if (score < 40) return 'CONSERVATIVE';
  if (score < 70) return 'MODERATE';
  return 'AGGRESSIVE';
}

/**
 * Scores complete answers (check them with answerProblems first).
 * @returns {{ score: number, riskBand: string, answers: Record<string, string> }} score from 0 to
 *          100 with at most two decimals; answers in question order, ready to store
 */
export function scoreAnswers(answers) {
  let points = 0;
  const ordered = {};
  for (const q of QUESTIONS) {
    ordered[q.id] = answers[q.id];
    points += q.options.find((o) => o.code === answers[q.id]).points;
  }
  const score = Math.round((points / MAX_POINTS) * 10_000) / 100;
  return { score, riskBand: bandFor(score), answers: ordered };
}

/** The end of validity: the same moment VALIDITY_MONTHS later (UTC; 31 Jan + 1 month gives 3 Mar). */
export function validUntil(completedAt) {
  const end = new Date(completedAt.getTime());
  end.setUTCMonth(end.getUTCMonth() + VALIDITY_MONTHS);
  return end;
}

/**
 * Where an assessment stands: CURRENT (newest and not expired), EXPIRED (newest but too old) or
 * SUPERSEDED (a newer one exists).
 */
export function assessmentStatus(assessment, { newest, now }) {
  if (!newest) return 'SUPERSEDED';
  if (assessment.validUntil && new Date(assessment.validUntil) <= now) return 'EXPIRED';
  return 'CURRENT';
}

const NUMBER_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O or 1/I, easy to read out

/** A customer-visible application number, for example "APP-20261204-7K3QX9". */
export function newApplicationNumber(now) {
  const day = now.toISOString().slice(0, 10).replaceAll('-', '');
  let suffix = '';
  for (let i = 0; i < 6; i++) suffix += NUMBER_ALPHABET[randomInt(NUMBER_ALPHABET.length)];
  return `APP-${day}-${suffix}`;
}

/** The text stored with the system's approval (and shown to the customer). */
export const APPROVAL_REASON = 'Disetujui otomatis untuk simulasi: syarat layanan diterima dan profil risiko masih berlaku.';
