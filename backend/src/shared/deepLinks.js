/**
 * The in-app routes a link may open (slice E1, developer guide 13.3).
 *
 * Notifications and push messages carry a path such as "/orders/42". The app opens it only if it
 * matches this list exactly: no other paths, no query strings, no external URLs, and ids that are
 * plain positive numbers. A link never carries a secret. After sign-in the app asks the API
 * again (POST /me/deep-links/check), because a link that is well formed may still point at
 * something this user may not see.
 */

/** route name -> path pattern. ":name" is a numeric id. */
export const DEEP_LINK_ROUTES = Object.freeze({
  home: '/home',
  portfolio: '/portfolio',
  orders: '/orders',
  order: '/orders/:orderId',
  account: '/accounts/:accountId',
  document: '/documents/:documentId',
  supportCase: '/support/cases/:caseId',
  post: '/posts/:postId',
  research: '/research/:documentId',
  notifications: '/notifications',
  devices: '/settings/devices',
  security: '/security',
});

const MAX_LENGTH = 200;
const ID = /^[1-9][0-9]{0,14}$/;
// Lower-case words separated by single slashes: no "//", no "..", no "?", no "#", no scheme.
const SHAPE = /^(\/[a-z0-9-]+)+$/;

/**
 * Reads a link. Returns { route, params } when it is on the list, otherwise null.
 * @param {unknown} link e.g. "/orders/42"
 */
export function parseDeepLink(link) {
  if (typeof link !== 'string' || link.length > MAX_LENGTH || !SHAPE.test(link)) return null;
  const parts = link.split('/').slice(1);
  for (const [route, pattern] of Object.entries(DEEP_LINK_ROUTES)) {
    const expected = pattern.split('/').slice(1);
    if (expected.length !== parts.length) continue;
    const params = {};
    const matches = expected.every((segment, i) => {
      if (!segment.startsWith(':')) return segment === parts[i];
      if (!ID.test(parts[i])) return false;
      params[segment.slice(1)] = Number(parts[i]);
      return true;
    });
    if (matches) return { route, params };
  }
  return null;
}

/**
 * Builds a link for a route, e.g. deepLink('order', { orderId: 42 }) -> "/orders/42".
 * Throws for an unknown route or a bad id: that is a bug in the caller, never user input.
 */
export function deepLink(route, params = {}) {
  const pattern = DEEP_LINK_ROUTES[route];
  if (!pattern) throw new Error(`Unknown deep-link route: ${route}`);
  const link = pattern.replace(/:([a-zA-Z]+)/g, (_, name) => String(params[name]));
  if (!parseDeepLink(link)) throw new Error(`Deep link is not allowed: ${link}`);
  return link;
}
