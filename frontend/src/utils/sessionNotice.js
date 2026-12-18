import { translate } from '../i18n/translate.js';
import { SESSION_NOTICE_MESSAGES } from './sessionNoticeMessages.js';

// Only allowlisted codes and application copy can enter the store. The store keeps the Indonesian text; a screen asks noticeMessage for its language.
const ENDED = ['REFRESH_TOKEN_INVALID', 'SESSION_EXPIRED', 'SESSION_ENDED', 'TOKEN_INVALID', 'TOKEN_EXPIRED', 'AUTH_REQUIRED'];
const keyOf = (reason) => (ENDED.includes(reason) ? 'ended' : reason);
const messages = Object.freeze(Object.fromEntries([...ENDED, ...Object.keys(SESSION_NOTICE_MESSAGES.id).filter((key) => key !== 'ended')].map((reason) => [reason, translate(SESSION_NOTICE_MESSAGES, 'id', keyOf(reason))])));

/** The words of a notice in a language; null for a notice that has none. */
export const noticeMessage = (notice, language = 'id') => (typeof notice?.reason === 'string' && Object.hasOwn(messages, notice.reason) ? translate(SESSION_NOTICE_MESSAGES, language, keyOf(notice.reason)) : null);

export function createSessionNotice(reason, generation, { explicitSignOut = false } = {}) {
  if (typeof reason !== 'string' || !Object.hasOwn(messages, reason)) return null;
  let kind = 'sessionEnded';
  if (reason === 'SIGN_OUT_UNCONFIRMED') kind = 'signOutUnconfirmed';
  else if (reason === 'SIGNED_OUT' || explicitSignOut) kind = 'signedOut';
  return Object.freeze({ kind, reason, message: messages[reason], generation });
}
