import { markCancelled, withCancellation } from './cancelledOrders.js';
import { findOrder, orders } from './data/index.js';
import { MOCK_NOW } from './data/anchor.js';
import { errorResponse, jsonResponse, notFound } from './http.js';
import { findPlacedOrder, placedOrders } from './orderPlacement.js';
import { elapsedMs, simulateOrder } from './orderSimulation.js';

/**
 * Cancelling an order against the mock API (POST /orders/{orderId}/cancel) and its stored outcomes (GET /requests/{key}?operation=CANCEL_ORDER), in memory of THIS page.
 *
 * WHERE EACH BEHAVIOUR COMES FROM (the same sources as the isolated test mock src/test/cancelMock.js; nothing here proves how the real server behaves):
 *  - OpenAPI: the `Idempotency-Key` header, the optional strict body `{ expectedVersion }`, 200 with the Order, 404 ORDER_NOT_FOUND, 409 ORDER_NOT_CANCELABLE and 409 VERSION_CONFLICT (stored and replayed with `Idempotency-Replayed`), the same key
 *    with another request giving 409 IDEMPOTENCY_KEY_REUSED, and the temporary 409 ORDER_STATUS_UNCERTAIN that is NOT stored;
 *  - backend code (read, never run): the open statuses, a finished order refused whatever the version, an UNKNOWN order refused for now, a PENDING_ACK order acknowledged first (version + 2), the fills stay, `terminalReasonCode` CUSTOMER_CANCEL.
 * ASUMSI: the seeded orders' cash reservations are fixed numbers of the dataset and do not move when a seeded order is cancelled; a cancelled order that was placed in this page releases what it held (src/mocks/orderPlacement.js).
 */

const OPEN = Object.freeze(['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED']);
const FINAL = Object.freeze(['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED']);

let outcomes = new Map(); // the customer's Idempotency-Key (trading.slot) -> { fingerprint, status, body, orderId }

/** Forgets every stored cancel outcome (tests and the developer controls). The cancelled orders themselves are in src/mocks/cancelledOrders.js. */
export function resetOrderCancellation() {
  outcomes = new Map();
}

const nowIso = () => new Date(Date.parse(MOCK_NOW) + elapsedMs()).toISOString();

/** An order as the API shows it now: seeded (moved on by the simulation) or placed in this page, and cancelled if it was. Null when there is no such order, or when it is not on an account of `trading` (handlers/tradingScope.js). */
export function currentOrder(orderId, trading) {
  const seeded = findOrder(orderId);
  const order = seeded ? simulateOrder(seeded) : findPlacedOrder(orderId);
  return order && trading.ownsAccount(order.accountId) ? withCancellation(order) : null;
}

/** Every order of a run as the API shows it now, newest first is the caller's choice. */
export const ordersOfRun = (paperRunId) => [
  ...orders.filter((order) => order.paperRunId === paperRunId).map((order) => withCancellation(simulateOrder(order))),
  ...placedOrders(paperRunId).map(withCancellation),
];

/** How many orders of a run are still open (a cancel or a fill can still change them). */
export const openOrderCount = (paperRunId) => ordersOfRun(paperRunId).filter((order) => OPEN.includes(order.status)).length;

const fingerprintOf = (orderId, body) => JSON.stringify(['CANCEL_ORDER', orderId, body.expectedVersion ?? null]);
const isCancelBody = (body) =>
  body !== null && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).every((name) => name === 'expectedVersion') && (body.expectedVersion === undefined || (Number.isSafeInteger(body.expectedVersion) && body.expectedVersion >= 0));

/** POST /orders/{orderId}/cancel */
export function cancelAnswer(key, orderId, body, trading) {
  if (!key) return errorResponse({ status: 400, code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Send an Idempotency-Key header (a UUID) with this request.' });
  if (!isCancelBody(body)) return errorResponse({ status: 400, code: 'VALIDATION_FAILED', message: 'Please check the highlighted fields.' });
  const fingerprint = fingerprintOf(orderId, body);
  const slot = trading.slot(key);
  const earlier = outcomes.get(slot);
  if (earlier) {
    if (earlier.fingerprint !== fingerprint) return errorResponse({ status: 409, code: 'IDEMPOTENCY_KEY_REUSED', message: 'This Idempotency-Key was already used for a different request.' });
    return jsonResponse(earlier.body, { status: earlier.status, headers: { 'Idempotency-Replayed': 'true' } });
  }
  const order = currentOrder(orderId, trading);
  if (!order) return notFound('ORDER_NOT_FOUND', 'The order was not found.');
  const refuse = (code, message) => {
    outcomes.set(slot, { fingerprint, status: 409, body: { error: { code, message, details: [], requestId: 'mock-stored' } }, orderId });
    return errorResponse({ status: 409, code, message });
  };
  if (FINAL.includes(order.status)) return refuse('ORDER_NOT_CANCELABLE', 'This order can no longer be cancelled.');
  if (order.status === 'UNKNOWN') return errorResponse({ status: 409, code: 'ORDER_STATUS_UNCERTAIN', message: 'We are still confirming this order.' }); // temporary: not stored
  if (!OPEN.includes(order.status)) return refuse('ORDER_NOT_CANCELABLE', 'This order can no longer be cancelled.');
  if (body.expectedVersion !== undefined && body.expectedVersion !== order.version) return refuse('VERSION_CONFLICT', 'The order changed in the meantime.');

  const version = order.version + (order.status === 'PENDING_ACK' ? 2 : 1); // acknowledged first, then cancelled
  markCancelled(orderId, { version, filledQuantity: order.filledQuantity, cancelRequestedAt: nowIso() });
  const answer = withCancellation(order);
  outcomes.set(slot, { fingerprint, status: 200, body: answer, orderId });
  return jsonResponse(answer);
}

/** GET /requests/{key}?operation=CANCEL_ORDER */
export function cancelOutcomeAnswer(key, trading) {
  const found = outcomes.get(trading.slot(key));
  if (!found) return notFound('REQUEST_NOT_FOUND', 'No finished request with this key yet.');
  const done = found.status === 200;
  return jsonResponse({
    operation: 'CANCEL_ORDER', idempotencyKey: key, outcome: done ? 'COMPLETED' : 'REJECTED', httpStatus: found.status, response: found.body,
    resourceType: done ? 'trade_order' : null, resourceKey: done ? String(found.orderId) : null, completedAt: MOCK_NOW,
  });
}
