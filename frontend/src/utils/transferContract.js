import { parseUtcInstant } from './dates.js';
import { isValidId } from './identifiers.js';
import { isCanonicalMoney, isPositiveMoney } from './money.js';

/**
 * Virtual top-ups and withdrawals (openapi.yaml, tag Transfers):
 *
 *   GET  /accounts/{accountId}/transfers?paperRunId&page&pageSize   newest first, paged: { data: Transfer[], page, pageSize, total, paperRunId }
 *   POST /accounts/{accountId}/transfers   (Idempotency-Key)         body { paperRunId, direction: TOP_UP | WITHDRAW, amount }   -> 201 Transfer
 *
 * A transfer completes at once. A top-up above the daily limit (409 TOP_UP_LIMIT_REACHED, details { dailyLimit, usedToday, requested }) and a withdrawal above the withdrawable cash (409 INSUFFICIENT_FUNDS, details
 * { requested, available }) are refused AND kept in the list as FAILED. 503 SERVICE_PAUSED while the simulator's transfers are paused.
 */

export const TRANSFER_DIRECTIONS = Object.freeze(['TOP_UP', 'WITHDRAW']);
export const TRANSFER_STATUSES = Object.freeze(['REQUESTED', 'COMPLETED', 'FAILED']);

const isPlainObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value) && [Object.prototype, null].includes(Object.getPrototypeOf(value));

/** @returns {{ ok: true, request: { accountId: number, paperRunId: number, direction: string, amount: string } } | { ok: false, field: string }} */
export function buildTransferRequest(input) {
  if (!isPlainObject(input)) return { ok: false, field: 'input' };
  if (!isValidId(input.accountId)) return { ok: false, field: 'accountId' };
  if (!isValidId(input.paperRunId)) return { ok: false, field: 'paperRunId' };
  if (!TRANSFER_DIRECTIONS.includes(input.direction)) return { ok: false, field: 'direction' };
  if (!isCanonicalMoney(input.amount) || !isPositiveMoney(input.amount)) return { ok: false, field: 'amount' };
  return { ok: true, request: Object.freeze({ accountId: input.accountId, paperRunId: input.paperRunId, direction: input.direction, amount: input.amount }) };
}

/** Exactly a request as buildTransferRequest makes it, and nothing else. */
export function isTransferRequest(value) {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value).sort();
  if (keys.join() !== 'accountId,amount,direction,paperRunId') return false;
  return buildTransferRequest(value).ok;
}

export const transferPathOf = (accountId) => `/accounts/${encodeURIComponent(String(accountId))}/transfers`;

/** The JSON body on the wire: the account is in the path. A new object each time. */
export const transferBodyOf = (request) => ({ paperRunId: request.paperRunId, direction: request.direction, amount: request.amount });

/** What makes two attempts the SAME intent (and so the same Idempotency-Key when an answer was lost). */
export const transferFingerprintOf = (request) => JSON.stringify([request.accountId, request.paperRunId, request.direction, request.amount]);

function fail(message) {
  throw new TypeError(`Invalid transfer answer: ${message}`);
}

const optionalInstant = (value, name) => {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || parseUtcInstant(value) === null) fail(`${name} must be a UTC instant or null`);
  return value;
};
const optionalText = (value, name, max) => {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string' || value.length > max) fail(`${name} must be text`);
  return value;
};

/** One Transfer. Anything that cannot be right refuses the whole answer. */
export function normalizeTransfer(body) {
  if (!isPlainObject(body)) fail('not an object');
  if (!isValidId(body.transferId)) fail('transferId must be a positive whole number');
  if (!TRANSFER_DIRECTIONS.includes(body.direction)) fail('direction is not TOP_UP or WITHDRAW');
  if (!isCanonicalMoney(body.amount) || !isPositiveMoney(body.amount)) fail('amount must be positive money');
  if (!TRANSFER_STATUSES.includes(body.status)) fail('status is not known');
  const createdAt = optionalInstant(body.createdAt, 'createdAt');
  if (createdAt === null) fail('createdAt is required');
  return {
    transferId: body.transferId,
    direction: body.direction,
    amount: body.amount,
    status: body.status,
    bankLabel: optionalText(body.simulatedBankLabel, 'simulatedBankLabel', 120),
    failureCode: optionalText(body.failureCode, 'failureCode', 60),
    completedAt: optionalInstant(body.completedAt, 'completedAt'),
    failedAt: optionalInstant(body.failedAt, 'failedAt'),
    createdAt,
  };
}

/** GET /accounts/{id}/transfers. Each row is checked; a duplicate id refuses the answer. */
export function normalizeTransferPage(body) {
  if (!isPlainObject(body)) fail('not an object');
  if (!Array.isArray(body.data)) fail('data must be a list');
  for (const name of ['page', 'pageSize']) if (!Number.isSafeInteger(body[name]) || body[name] < 1) fail(`${name} must be a whole number of at least 1`);
  if (!Number.isSafeInteger(body.total) || body.total < 0) fail('total must be a whole number');
  if (!isValidId(body.paperRunId)) fail('paperRunId must be a positive whole number');
  const transfers = body.data.map(normalizeTransfer);
  if (new Set(transfers.map((row) => row.transferId)).size !== transfers.length) fail('a transfer is listed twice');
  return { transfers, page: body.page, pageSize: body.pageSize, total: body.total, paperRunId: body.paperRunId };
}
