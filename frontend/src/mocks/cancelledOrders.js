/**
 * The orders cancelled through the mock API (POST /orders/{orderId}/cancel, src/mocks/orderCancellation.js) in this page: one record per order, applied to every reading of that order (the list, the detail, the cash that a
 * placed order holds). A cancelled order stays as it was at that moment: what was filled stays filled, and the time that passes no longer moves it. In memory only; it imports nothing, so every mock module may read it.
 */

let cancelled = new Map(); // orderId -> { version, filledQuantity, cancelRequestedAt }

/** Forgets every cancellation (tests and the developer controls). */
export function resetCancelledOrders() {
  cancelled = new Map();
}

export const isCancelled = (orderId) => cancelled.has(orderId);

export function markCancelled(orderId, { version, filledQuantity, cancelRequestedAt }) {
  cancelled.set(orderId, Object.freeze({ version, filledQuantity, cancelRequestedAt }));
}

/** The order as it reads now: CANCELED, with the version, the fills and the time of the cancel, when it was cancelled here; else unchanged. */
export function withCancellation(order) {
  const change = order ? cancelled.get(order.orderId) : undefined;
  if (!change) return order;
  return { ...order, status: 'CANCELED', version: change.version, filledQuantity: change.filledQuantity, cancelRequestedAt: change.cancelRequestedAt, terminalReasonCode: 'CUSTOMER_CANCEL' };
}
