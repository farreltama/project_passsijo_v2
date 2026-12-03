/**
 * Worker job `email_delivery`: sends up to `perTick` due e-mails per tick (see email.service.js).
 * Only added to the worker when EMAIL_ENABLED=true.
 */
export function createEmailDeliveryJob({ service, perTick = 5 }) {
  return {
    name: 'email_delivery',
    async run() {
      let emailsSent = 0;
      let emailsFailed = 0;
      for (let i = 0; i < perTick; i += 1) {
        const result = await service.sendNext();
        if (!result) break;
        if (result.sent) emailsSent += 1;
        else emailsFailed += 1;
      }
      return { emailsSent, emailsFailed };
    },
  };
}
