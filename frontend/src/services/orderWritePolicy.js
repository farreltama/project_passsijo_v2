import { isIdempotencyKey } from '../utils/idempotencyKey.js';
import { AppError, ERROR_CODES } from './appError.js';

/**
 * The boundary of the ORDER write (Batch 17b-PM, PM-01 and PM-02). The order submission service gets a `post` that is wrapped here, so even code that held the service could not do anything but ONE verified operation:
 *
 *   POST /orders     (OpenAPI `POST /api/v1/orders`, header Idempotency-Key)
 *
 * What this refuses, before anything is sent:
 *  - everything while order submission is switched OFF (`isEnabled()`; VITE_ENABLE_ORDER_SUBMISSION, src/config.js): the code ORDER_SUBMISSION_DISABLED. The same switch is checked by the ticket (no review, no send) and by the controller;
 *    this is the one nearest to the network, so a screen or a test that skipped the others still can not post an order;
 *  - any path other than `/orders` (no cancellation, no new run, no funding, no recovery, no other domain);
 *  - a call without the authentication generation it started under (a whole number): an order is never sent for "whatever session is current";
 *  - any option other than auth 'bearer', replay 'never', generation, signal, and the one header Idempotency-Key (a UUID): no Authorization header of the caller's own, no other header.
 * It makes no key, never sends twice and keeps nothing. The method is fixed by what it wraps: it is `post` only.
 *
 * The same boundary, with its own switch and its own ONE path, wraps the two other customer trading writes (wired after Batch 15):
 *
 *   POST /orders/{orderId}/cancel     ("Batalkan order"; VITE_ENABLE_ORDER_CANCEL, code ORDER_CANCEL_DISABLED)
 *   POST /accounts/{accountId}/runs   ("Mulai run baru"; VITE_ENABLE_RUN_RESET, code RUN_RESET_DISABLED)
 *
 * No React, no store, no network of its own.
 */
export const ORDER_WRITE_PATH = '/orders';
export const ORDER_SUBMISSION_DISABLED = 'ORDER_SUBMISSION_DISABLED';
export const ORDER_CANCEL_DISABLED = 'ORDER_CANCEL_DISABLED';
export const RUN_RESET_DISABLED = 'RUN_RESET_DISABLED';
export const TRANSFERS_DISABLED = 'TRANSFERS_DISABLED';
const CANCEL_PATH = /^\/orders\/[1-9]\d{0,15}\/cancel$/;
const RUN_PATH = /^\/accounts\/[1-9]\d{0,15}\/runs$/;
const TRANSFER_PATH = /^\/accounts\/[1-9]\d{0,15}\/transfers$/;

const ALLOWED_OPTIONS = new Set(['auth', 'replay', 'headers', 'generation', 'signal']);
const invalid = (message) => new AppError(message, { code: ERROR_CODES.INVALID_REQUEST });
const isPlain = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * @param {(path: string, body: unknown, options: object) => Promise<unknown>} post the app transport's post
 * @param {{ isEnabled: () => boolean }} gate
 */
/** One customer trading write: its switch, the one path it may post to, and the code of "switched off". */
function guardWrite(post, { isEnabled, allows, disabled, what }) {
  if (typeof post !== 'function') throw new TypeError(`The ${what} guard needs a post function.`);
  if (typeof isEnabled !== 'function') throw new TypeError(`The ${what} guard needs isEnabled.`);
  return async (path, body, options) => {
    if (!isEnabled()) throw new AppError(`The ${what} is switched off in this build.`, { code: disabled });
    if (typeof path !== 'string' || !allows(path)) throw invalid(`This transport sends the ${what} only.`);
    if (!isPlain(options)) throw invalid('An order is sent with options that name its authentication generation.');
    if (Object.keys(options).some((name) => !ALLOWED_OPTIONS.has(name))) throw invalid('An order accepts only auth, replay, headers, generation and signal.');
    if (options.auth !== 'bearer' || options.replay !== 'never') throw invalid('An order is sent as bearer and never replayed.');
    if (!Number.isInteger(options.generation) || options.generation < 0) throw invalid('An order needs the authentication generation it started under.');
    const names = isPlain(options.headers) ? Object.keys(options.headers) : null;
    if (names === null || names.length !== 1 || names[0] !== 'Idempotency-Key' || !isIdempotencyKey(options.headers['Idempotency-Key'])) {
      throw invalid('An order carries exactly one header, its Idempotency-Key.');
    }
    return post(path, body, options);
  };
}

export function guardOrderPost(post, { isEnabled }) {
  return guardWrite(post, { isEnabled, allows: (path) => path === ORDER_WRITE_PATH, disabled: ORDER_SUBMISSION_DISABLED, what: 'order submission' });
}

export function guardCancelPost(post, { isEnabled }) {
  return guardWrite(post, { isEnabled, allows: (path) => CANCEL_PATH.test(path), disabled: ORDER_CANCEL_DISABLED, what: 'order cancellation' });
}

export function guardRunPost(post, { isEnabled }) {
  return guardWrite(post, { isEnabled, allows: (path) => RUN_PATH.test(path), disabled: RUN_RESET_DISABLED, what: 'new simulation run' });
}

/** A virtual top-up or withdrawal (POST /accounts/{id}/transfers), switched by VITE_ENABLE_TRANSFERS. */
export function guardTransferPost(post, { isEnabled }) {
  return guardWrite(post, { isEnabled, allows: (path) => TRANSFER_PATH.test(path), disabled: TRANSFERS_DISABLED, what: 'virtual transfer' });
}
