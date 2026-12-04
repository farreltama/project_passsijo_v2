/**
 * Checks a deep link for the signed-in user (slice E1).
 *
 * The app keeps a link it was opened with until sign-in is done, then asks here before it
 * navigates. The answer says whether the link is on the allowlist (else 400) and whether this
 * user may see what it points at. The ownership checks are the normal read rules of each module,
 * so a link can never show more than the screen itself would.
 */
import { AppError, badRequest } from '../../shared/errors.js';
import { parseDeepLink } from '../../shared/deepLinks.js';

/**
 * @param {object} deps the services that own each kind of resource
 */
export function createDeepLinksService({ trading, accounts, documents, support, community, research }) {
  /** route -> a read that throws 404/403 when the user may not see the resource. */
  const OWNERSHIP = {
    order: ({ userId }, p) => trading.getOrder({ userId, orderId: p.orderId }),
    account: ({ userId }, p) => accounts.getMyAccount(userId, p.accountId),
    document: ({ userId }, p) => documents.getDocument({ userId, documentId: p.documentId }),
    supportCase: ({ userId, role }, p) => support.getMyCase({ userId, role, caseId: p.caseId }),
    post: ({ userId }, p) => community.getPost({ userId, postId: p.postId }),
    research: ({ userId, role }, p) => research.get({ userId, role, documentId: p.documentId }),
  };

  return {
    /**
     * @returns {Promise<{ link: string, route: string, params: object, allowed: boolean }>}
     * @throws 400 DEEP_LINK_NOT_ALLOWED for a link that is not on the list
     */
    async check({ userId, role, link }) {
      const parsed = parseDeepLink(link);
      if (!parsed) throw badRequest('DEEP_LINK_NOT_ALLOWED', 'This link cannot be opened in the app.');
      const read = OWNERSHIP[parsed.route];
      let allowed = true;
      if (read) {
        try {
          await read({ userId, role }, parsed.params);
        } catch (error) {
          // Not found or not allowed: the app shows "not available" instead of the screen.
          if (!(error instanceof AppError) || ![403, 404].includes(error.status)) throw error;
          allowed = false;
        }
      }
      return { link, route: parsed.route, params: parsed.params, allowed };
    },
  };
}
