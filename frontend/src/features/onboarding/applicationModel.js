import { translate } from '../../i18n/translate.js';
import { PENDING_APPLICATION_STATUSES } from '../../utils/onboardingContract.js';
import { ONBOARDING_MESSAGES } from './messages.js';

const wordsOf = (language) => (key, values) => translate(ONBOARDING_MESSAGES, language, key, values);

/**
 * The application and activation steps as PURE functions (Batch 18d, FigCraft s12/s13). The balance, the run number and the account are only ever what the SERVER said: nothing here invents, converts or defaults a figure (D-10).
 */
const STATUSES = Object.freeze(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'APPROVED', 'REJECTED', 'WITHDRAWN']);
/** The word for a status the server sent. */
export const describeApplicationStatus = (status, language = 'id') => wordsOf(language)(STATUSES.includes(status) ? `app.${status}` : 'app.unknown');
export const isPendingApplication = (application) => application !== null && PENDING_APPLICATION_STATUSES.includes(application.status);

/**
 * May the customer submit the application NOW? Each reason is written for the screen; the first one that holds is shown. The backend stays the final authority (it answers 403 TERMS_NOT_ACCEPTED, RISK_PROFILE_*, 409 ACCOUNT_ALREADY_EXISTS).
 * @param {{ terms: object | null, assessment: object | null, hasAccount: boolean, sessionValid: boolean, status: string }} input status: the local application status
 * @returns {{ allowed: boolean, reason: string | null }}
 */
export function describeEligibility({ terms, assessment, hasAccount, sessionValid, status }, language = 'id') {
  const no = (key) => ({ allowed: false, reason: wordsOf(language)(`eligible.${key}`) });
  if (!sessionValid) return no('session');
  if (hasAccount) return no('hasAccount');
  if (terms === null || terms.permitted !== true) return no('terms');
  if (assessment === null || assessment.status !== 'CURRENT') return no('risk');
  if (status === 'submitting') return no('submitting');
  if (status === 'uncertain') return no('uncertain');
  return { allowed: true, reason: null };
}

/** The text of a definite refusal of the application. Unknown server errors are NOT worded as "not created": they are uncertain and reach the hook as such. */
export function describeApplicationError(error, language = 'id') {
  const code = typeof error?.code === 'string' ? error.code : '';
  const say = wordsOf(language);
  if (error?.status === 403 && ['TERMS_NOT_ACCEPTED', 'RISK_PROFILE_REQUIRED', 'RISK_PROFILE_EXPIRED'].includes(code)) return say(`apply.${code}`);
  if (error?.status === 409 && ['ACCOUNT_ALREADY_EXISTS', 'IDEMPOTENCY_KEY_REUSED'].includes(code)) return say(`apply.${code}`);
  if (error?.status === 400 || error?.status === 401) return say(`apply.${error.status}`);
  if (error?.status === 429) return say('tooMany');
  return say('apply.failed');
}
