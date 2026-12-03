/**
 * E-mail delivery of notifications (worker side, slice C2).
 *
 * `bns_notification_delivery` keeps one row per send attempt: (notification, EMAIL, attempt_no).
 *   1. When the worker creates an in-app notification whose type allows EMAIL, it also queues
 *      attempt 1 (QUEUED) if the user can get e-mail right now (see queueEmail in the
 *      notification service).
 *   2. `sendNext()` locks one due QUEUED row (SKIP LOCKED) and checks everything again right before
 *      sending: the user is ACTIVE, the address is verified, the type still allows EMAIL, and the
 *      user's EMAIL switch and consent still allow it. If not, the attempt ends FAILED and nothing
 *      is sent (the log says why).
 *   3. It sends, then marks the row SENT with the server's message id, in the same transaction.
 *      A temporary error ends the attempt FAILED and queues the next one (it waits 1, 2, 4 …
 *      minutes); a permanent error, or the last allowed attempt, ends it FAILED for good.
 *
 * Caveat (acceptance case JOB-02): an SMTP server cannot take part in our database transaction. If
 * the process dies after the server accepted the e-mail but before the commit, the row is still
 * QUEUED and the e-mail is sent again later. Both copies carry the same Message-ID, so mail
 * programs can recognise the duplicate. In-app notifications never have this problem (unique key).
 */
import { toDbTimestamp } from '../../shared/time.js';
import { classifyMailError, emailMessageId, MAX_EMAIL_ATTEMPTS, renderEmail } from './email.rules.js';
import { shouldDeliver } from './notification.rules.js';

/**
 * Can this user get this type of notification by e-mail now? Returns null when yes, otherwise the
 * reason (for logs and tests). Used when queueing and again right before sending.
 */
export async function emailBlocker(connection, { repository, consent, userId, type }) {
  if (!type.allowedChannels.includes('EMAIL')) return 'CHANNEL_NOT_ALLOWED';
  const contact = await repository.emailContact(connection, userId);
  if (!contact || contact.status !== 'ACTIVE') return 'USER_NOT_ACTIVE';
  if (!contact.email || !contact.verified) return 'EMAIL_NOT_VERIFIED';
  const saved = (await repository.listPreferences(connection, userId)).get(`${type.category}:EMAIL`) ?? null;
  const consentGiven = type.requiredConsentPurpose ? await consent.isPermitted(connection, { userId, purposeCode: type.requiredConsentPurpose }) : true;
  if (!shouldDeliver(type, saved, consentGiven, 'EMAIL')) return 'SWITCHED_OFF';
  return null;
}

/**
 * @param {object} deps
 * @param {object} deps.db
 * @param {object} deps.repository   notification.repository.js
 * @param {object} deps.consent      consent service (isPermitted)
 * @param {object} deps.mailer       shared/mailer.js, or a fake in tests
 * @param {object} deps.clock
 * @param {object} [deps.logger]
 * @param {number} [deps.onlyUserId] tests only: send this user's e-mails only
 */
export function createEmailDeliveryService({ db, repository, consent, mailer, clock, logger, onlyUserId = null }) {
  return {
    /**
     * Sends the next due e-mail. Returns null when nothing is due, otherwise
     * { deliveryId, sent: boolean, reason?, retry? }.
     */
    async sendNext() {
      return db.withTransaction(async (connection) => {
        const now = toDbTimestamp(clock.now());
        const attempt = await repository.lockNextEmail(connection, { now, onlyUserId });
        if (!attempt) return null;
        const { deliveryId, notificationId, attemptNo, userId, type } = attempt;
        const log = { deliveryId, notificationId, attemptNo, type: type.code };

        const blocker = await emailBlocker(connection, { repository, consent, userId, type });
        if (blocker) {
          await repository.finishDelivery(connection, { deliveryId, status: 'FAILED' });
          logger?.info({ event: 'email_not_sent', ...log, reason: blocker });
          return { deliveryId, sent: false, reason: blocker };
        }

        const contact = await repository.emailContact(connection, userId);
        const language = await repository.findLanguage(connection, userId);
        const { subject, text } = renderEmail({ ...attempt, language });
        let accepted;
        try {
          accepted = await mailer.send({ to: contact.email, subject, text, messageId: emailMessageId(notificationId) });
        } catch (error) {
          const kind = classifyMailError(error);
          const retry = kind === 'TRANSIENT' && attemptNo < MAX_EMAIL_ATTEMPTS;
          await repository.finishDelivery(connection, { deliveryId, status: 'FAILED' });
          if (retry) await repository.queueDelivery(connection, { notificationId, channel: 'EMAIL', attemptNo: attemptNo + 1, createdAt: now });
          // The address is personal data: it is never logged.
          logger?.warn({ event: 'email_failed', ...log, kind, retry, code: error.code, responseCode: error.responseCode });
          return { deliveryId, sent: false, reason: kind, retry };
        }
        await repository.finishDelivery(connection, {
          deliveryId,
          status: 'SENT',
          providerMessageId: String(accepted.messageId ?? '').slice(0, 120) || null,
          sentAt: now,
        });
        logger?.info({ event: 'email_sent', ...log });
        return { deliveryId, sent: true };
      });
    },
  };
}
