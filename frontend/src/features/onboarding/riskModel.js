/**
 * The risk questionnaire step as PURE functions (Batch 18d, FigCraft s11). Nothing here knows a question: the text, the options and the order come from GET /risk-questionnaire. Nothing here scores: the SERVER classifies the answers (riskBand).
 * Unsubmitted answers live only in the memory of the step (D-06): no storage.
 */

/** @param {Array<{ id: string }>} questions @param {Record<string, string>} answers */
import { translate } from '../../i18n/translate.js';
import { ONBOARDING_MESSAGES } from './messages.js';

const wordsOf = (language) => (key, values) => translate(ONBOARDING_MESSAGES, language, key, values);

export const answeredCount = (questions, answers) => questions.filter((question) => typeof answers[question.id] === 'string').length;

/** The ids of the questions that have no answer yet, in the server's order. */
export const missingQuestions = (questions, answers) => questions.filter((question) => typeof answers[question.id] !== 'string').map((question) => question.id);

/** The index of the first question without an answer, or -1 when every one has one. */
export const firstUnanswered = (questions, answers) => questions.findIndex((question) => typeof answers[question.id] !== 'string');

/** Keeps only the answers that are an option of a question of THIS questionnaire (a reloaded questionnaire may differ: an answer to a question or option that is gone is dropped, never carried over). */
export function keepValidAnswers(questions, answers) {
  const kept = {};
  for (const question of questions) {
    const value = answers[question.id];
    if (typeof value === 'string' && question.options.some((option) => option.code === value)) kept[question.id] = value;
  }
  return kept;
}

/** "Pertanyaan 2 dari 5": the position, 1-based, and the share for the bar. */
export const describeProgress = (index, total, language = 'id') => ({ label: wordsOf(language)('risk.progress', { n: index + 1, total }), percent: total === 0 ? 0 : Math.round(((index + 1) / total) * 100) });

const BANDS = Object.freeze(['CONSERVATIVE', 'MODERATE', 'AGGRESSIVE']);
/** The word for a band the server sent (the band itself is the server's). */
export const describeBand = (band, language = 'id') => wordsOf(language)(BANDS.includes(band) ? `band.${band}` : 'band.unknown');

/** The text of a definite refusal of the risk write. An uncertain outcome is worded by the hook. */
export function describeRiskError(error, language = 'id') {
  const code = typeof error?.code === 'string' ? error.code : '';
  const say = wordsOf(language);
  if (error?.status === 409 && code === 'QUESTIONNAIRE_OUTDATED') return say('risk.QUESTIONNAIRE_OUTDATED');
  if ([400, 401, 403].includes(error?.status)) return say(`risk.${error.status}`);
  if (error?.status === 429) return say('tooMany');
  return say('risk.failed');
}
