/**
 * Pure rules of the customer Support screens (Batch 19b). No React, no network, no store. Every word comes from a field of the contract (utils/supportContract.js); nothing is made up.
 *
 * The statuses are the four of the contract. The customer can change none of them (there is no such operation): OPEN and ASSIGNED are "ongoing", RESOLVED and CLOSED are "finished". CLOSED exists in the schema
 * but the backend does not set it yet; it is worded as finished without inventing how a case gets there.
 */
import { translate } from '../../i18n/translate.js';
import { MAX_OPEN_CASES, MESSAGE_LIMITS, SUBJECT_LIMITS, SUPPORT_CUSTOMER_CATEGORIES, supportTextProblem } from '../../utils/supportContract.js';

import { SUPPORT_MESSAGES } from './messages.js';

export const SUPPORT_PAGE_SIZE = 10;

const wordsOf = (language) => (key, values) => translate(SUPPORT_MESSAGES, language, key, values);

/** The categories that have words (category.<CATEGORY> of messages.js). */
export const CATEGORIES = Object.freeze(['ACCOUNT', 'TRADING', 'FUNDING', 'TECHNICAL', 'AI', 'COMMUNITY', 'APPEAL', 'OTHER']);
export const categoryLabel = (category, language = 'id') => wordsOf(language)(`category.${CATEGORIES.includes(category) ? category : 'OTHER'}`);

/** status -> the words, the badge tone, whether the case is still ongoing, and one sentence of what it means for the customer. */
export const STATUS_INFO = Object.freeze({
  OPEN: { tone: 'menunggu', ongoing: true },
  ASSIGNED: { tone: 'aktif', ongoing: true },
  RESOLVED: { tone: 'netral', ongoing: false },
  CLOSED: { tone: 'netral', ongoing: false }, // the words: status.<STATUS> and status.<STATUS>.hint of messages.js
});

// The characters that can make text read differently from what it is (bidirectional overrides and isolates, the invisible joiners the server also removes). The server removes them; this does not rely on that.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** Text of a case as it is DRAWN: the same text without the characters above. Line breaks stay; nothing is parsed as HTML, Markdown or a link. */
export const displayText = (text) => String(text).replace(/\r\n?/g, '\n').replace(UNSAFE, '');

const statusOf = (status, language) => {
  const say = wordsOf(language);
  if (!Object.hasOwn(STATUS_INFO, status ?? '')) return { label: say('status.unknown'), tone: 'netral', ongoing: false, hint: '' };
  return { ...STATUS_INFO[status], label: say(`status.${status}`), hint: say(`status.${status}.hint`) };
};

/** @param {ReturnType<typeof import('../../utils/supportContract.js').normalizeSupportCase>} supportCase */
export function describeCase(supportCase, language = 'id') {
  const status = statusOf(supportCase.status, language);
  return {
    id: supportCase.caseId,
    number: supportCase.caseNumber,
    subject: displayText(supportCase.subject),
    categoryLabel: categoryLabel(supportCase.category, language),
    status: supportCase.status,
    statusLabel: status.label,
    statusTone: status.tone,
    statusHint: status.hint,
    ongoing: status.ongoing,
    openedAt: supportCase.openedAt,
    firstRespondedAt: supportCase.firstRespondedAt,
    resolvedAt: supportCase.resolvedAt,
    orderId: supportCase.orderId,
    paperTransferId: supportCase.paperTransferId,
  };
}

/** The message history of a case: the customer's own words and the team's, told apart by WORDS (not only by colour or side). */
export function describeMessages(messages, language = 'id') {
  return messages.map((message) => ({
    id: message.messageId,
    fromCustomer: message.authorType === 'CUSTOMER',
    authorLabel: wordsOf(language)(message.authorType === 'CUSTOMER' ? 'author.you' : 'author.team'),
    body: displayText(message.body),
    createdAt: message.createdAt,
  }));
}

export const describeCaseDetail = (supportCase, language = 'id') => ({ ...describeCase(supportCase, language), messages: describeMessages(supportCase.messages, language) });

/** The words of a failed read of the list or of one case. A 404 is the same for a case that does not exist and for the case of another customer. */
export function describeSupportError(error, language = 'id') {
  const status = error?.status ?? null;
  const code = error?.code ?? '';
  const say = wordsOf(language);
  if (code === 'INVALID_RESPONSE') return say('error.INVALID_RESPONSE');
  if (status === 403 || status === 429) return say(`error.${status}`);
  return say('error.failed');
}

/** @returns {boolean} the server said "no such case" (a missing case and another customer's case look the same) */
export const isCaseMissing = (error) => error?.status === 404;

// ---------------------------------------------------------------------------------------------- the writes (Batch 19c)
/** The topics a customer may choose (D-S4): the seven of the contract, not APPEAL. The words are the customer's; the value is the contract's. */
/** The topics a customer may pick; their words are category.<TOPIC> of messages.js. */
export const TOPIC_CHOICES = Object.freeze(['ACCOUNT', 'TRADING', 'FUNDING', 'TECHNICAL', 'AI', 'COMMUNITY', 'OTHER']);

export const EMPTY_OPEN_DRAFT = Object.freeze({ category: '', subject: '', message: '' });


/** The problems of what the customer typed, in words, by field. Nothing is changed: the text that is sent is the text that was typed. */
export function checkOpenDraft(draft, language = 'id') {
  const say = wordsOf(language);
  const errors = {};
  if (!SUPPORT_CUSTOMER_CATEGORIES.includes(draft.category)) errors.category = say('problem.category');
  const subject = supportTextProblem(draft.subject, SUBJECT_LIMITS);
  if (subject) errors.subject = say(`problem.subject.${subject}`);
  const message = supportTextProblem(draft.message, MESSAGE_LIMITS);
  if (message) errors.message = say(`problem.message.${message}`);
  return errors;
}

export function checkReplyDraft(text, language = 'id') {
  const problem = supportTextProblem(text, MESSAGE_LIMITS);
  return problem ? { body: wordsOf(language)(`problem.body.${problem}`) } : {};
}

/** What a failed write says, as words and as a KIND: 'uncertain' (the server may have done it), 'limit', 'closed', 'missing', 'session', 'invalid', 'forbidden', 'busy' or 'failed'. Raw server text is never shown. */
export function describeWriteFailure(error, { what }, language = 'id') {
  const status = error?.status ?? null;
  const code = error?.code ?? '';
  const say = wordsOf(language);
  const which = what === 'reply' ? 'reply' : 'open';
  if (code === 'REQUEST_ABORTED') return { kind: 'session', text: say('write.session') };
  if (error?.outcomeUncertain === true || (status !== null && status >= 500)) return { kind: 'uncertain', text: say(`write.uncertain.${which}`) };
  if (status === 409 && code === 'TOO_MANY_OPEN_CASES') return { kind: 'limit', text: say('write.limit', { max: MAX_OPEN_CASES }) };
  if (status === 409 && code === 'CASE_CLOSED') return { kind: 'closed', text: say('write.closed') };
  if (status === 404) return { kind: 'missing', text: say(`write.missing.${which}`) };
  if (status === 401) return { kind: 'session', text: say('write.401') };
  if (status === 403) return { kind: 'forbidden', text: say('write.403') };
  if (status === 429) return { kind: 'busy', text: say('write.429') };
  if (status === 400) return { kind: 'invalid', text: say('write.400') };
  return { kind: 'failed', text: say(`write.failed.${which}`) };
}

const normal = (text) => displayText(text).normalize('NFC').trim();

/**
 * EVIDENCE, not proof, after an unclear "open": the cases on the first page that have the same subject and topic and are still ongoing, opened within ten minutes of the attempt. The contract gives no key that ties a case to a request, so
 * a case that matches may be another one with the same words. The customer decides; nothing is opened for them.
 * @returns {Array<ReturnType<typeof describeCase>>}
 */
export function findPossibleCases(cases, { subject, category, attemptedAt }, language = 'id') {
  const wanted = normal(subject);
  return cases.filter((item) => item.category === category && normal(item.subject) === wanted && (item.status === 'OPEN' || item.status === 'ASSIGNED')
    && Math.abs(Date.parse(item.openedAt) - attemptedAt) <= 10 * 60_000).map((item) => describeCase(item, language));
}

/** After an unclear reply: whether the thread shows a message of the customer with the same text. Same words are NOT proof that this send made it (the customer may have written the same twice). */
export function hasSameCustomerMessage(messages, text) {
  const wanted = normal(text);
  return messages.some((message) => message.authorType === 'CUSTOMER' && normal(message.body) === wanted);
}
