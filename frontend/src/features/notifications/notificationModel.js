import { translate } from '../../i18n/translate.js';
import { resolveDeepLink } from '../../utils/deepLink.js';
import { NOTIFICATION_MESSAGES } from './messages.js';

/**
 * Pure rules of the notification screens (Batch 17c). No React, no network, no store. Every word comes from a field of the contract (utils/notificationContract.js); nothing is made up.
 */
const CATEGORIES = Object.freeze(['ACCOUNT', 'ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SECURITY', 'SUPPORT', 'MARKETING']);

/**
 * @param {ReturnType<typeof import('../../utils/notificationContract.js').normalizeNotification>} notification
 * @returns {{ id: number, title: string, body: string, categoryLabel: string, createdAt: string, unread: boolean, destination: { to: string, label: string } | null, hadLink: boolean }}
 *   `destination` is where the app may open the link (utils/deepLink.js), or null: a link the app may not open is shown as plain text (`hadLink` says there was one), never as a link.
 */
export function describeNotification(notification, language = 'id') {
  return {
    id: notification.notificationId,
    title: notification.title,
    body: notification.body,
    categoryLabel: translate(NOTIFICATION_MESSAGES, language, `category.${CATEGORIES.includes(notification.category) ? notification.category : 'other'}`),
    createdAt: notification.createdAt,
    unread: notification.readAt === null,
    destination: resolveDeepLink(notification.deepLink, language),
    hadLink: notification.deepLink !== null,
  };
}

/** Whether a read-back of a page of notifications proves what a write that was not answered did: 'read', 'unread', 'absent' (not on that page: nothing is proved) or 'unknown' (no read-back). */
export function stateIn(items, notificationId) {
  if (!Array.isArray(items)) return 'unknown';
  const found = items.find((item) => item.notificationId === notificationId);
  if (!found) return 'absent';
  return found.readAt === null ? 'unread' : 'read';
}

/** Words for a failed write. A string, never the server's own text. `kind`: 'read' | 'readAll'. */
export function describeWriteError(error, kind, language = 'id') {
  const status = error?.status ?? null;
  const code = error?.code ?? '';
  const say = (key) => translate(NOTIFICATION_MESSAGES, language, `error.${key}`);
  if (code === 'NOTIFICATION_NOT_FOUND' || status === 404) return say('notFound');
  if (code === 'TOKEN_EXPIRED' || code === 'INVALID_RESPONSE') return say(code);
  if (status === 429) return say('429');
  if (status === 401 || status === 403) return say('denied');
  return say(kind === 'readAll' ? 'readAll' : 'read');
}

/** The badge text for an unread count: the number up to 99, then "99+". */
export const badgeText = (count) => (count > 99 ? '99+' : String(count));
