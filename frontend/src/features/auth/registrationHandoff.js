import { translate } from '../../i18n/translate.js';
import { USERNAME_PATTERN } from '../../utils/registerContract.js';
import { AUTH_MESSAGES } from './messages.js';

/**
 * What /register hands to /login (Batch 18b), as pure functions. The handoff is router state: `{ registered: boolean, username?: string }`. It carries the
 * user name only (not secret) and NEVER a password, a token or an address. It is read once, and the login route clears it.
 */

const noticeOf = (kind, language) => ({
  tone: kind === 'created' ? 'info' : 'warning',
  title: translate(AUTH_MESSAGES, language, `handoff.${kind}.title`),
  detail: translate(AUTH_MESSAGES, language, `handoff.${kind}.detail`),
});

/**
 * @param {unknown} state `location.state` of the login route
 * @returns {{ username: string, notice: { tone: 'info' | 'warning', title: string, detail: string } } | null} null when there is no (valid) handoff
 */
export function readRegistrationHandoff(state, language = 'id') {
  if (state === null || typeof state !== 'object' || Array.isArray(state)) return null;
  if (typeof state.registered !== 'boolean') return null;
  const username = typeof state.username === 'string' && USERNAME_PATTERN.test(state.username) ? state.username : '';
  return { username, notice: noticeOf(state.registered ? 'created' : 'uncertain', language) };
}
