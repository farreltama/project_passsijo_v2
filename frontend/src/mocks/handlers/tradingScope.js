import { ACCOUNT_ID, MOCK_NOW, STARTING_CASH } from '../data/anchor.js';
import { STARTING_CASH_FIXTURE, ownAccountRead, ownRun, ownsAccount, startOwnRun } from '../onboardingState.js';
import { cashWithPlaced, positionsWithPlaced } from '../orderPlacement.js';
import { elapsedMs } from '../orderSimulation.js';
import { activeRunNow, findRunNow, replaceRun } from '../runState.js';
import { isIsolatedCaller, ownerOf } from './owner.js';

/**
 * WHOSE account a trading request is about: the accounts the caller owns, and the runs, cash and positions of such an account. The orders (handlers/orders.js), the virtual transfers (handlers/transfers.js) and "Mulai run baru"
 * (handlers/accounts.js) ask this instead of assuming the demo account, so a customer who registered trades on the account their own application opened, sees only what is theirs, and never reads or changes the demo customer's (or
 * another customer's), whatever id they send. Every caller who did not register is the demo customer, as everywhere in the mock (handlers/owner.js, A40).
 *
 * @typedef {object} TradingScope
 * @property {(key: string) => string} slot where the outcome of an Idempotency-Key is stored: a key belongs to one customer
 * @property {(accountId: number) => boolean} ownsAccount
 * @property {(accountId: number, paperRunId: number | null) => object | null} run the run of an account the caller owns; null asks for the active one
 * @property {(accountId: number, paperRunId: number) => object} cash with what the open BUY orders hold
 * @property {(accountId: number, paperRunId: number) => object[]} positions with what the open SELL orders hold
 * @property {string} startingCash what a new run starts with
 * @property {(accountId: number, run: object, at: string) => object} startRun archives `run` and makes a new, empty, active one
 * @property {() => string} now the clock of the account's own events: the demo account lives at the snapshot moment, an account opened in this page at the real time (its application was too)
 */

/** @type {TradingScope} */
export const DEMO_TRADING = Object.freeze({
  slot: (key) => `demo ${key}`,
  ownsAccount: (accountId) => accountId === ACCOUNT_ID,
  run: (accountId, paperRunId) => (paperRunId === null ? activeRunNow() : findRunNow(paperRunId)),
  cash: (accountId, paperRunId) => cashWithPlaced(paperRunId),
  positions: (accountId, paperRunId) => positionsWithPlaced(paperRunId),
  startingCash: STARTING_CASH,
  startRun: (accountId, run, at) => replaceRun(run, at),
  now: () => new Date(Date.parse(MOCK_NOW) + elapsedMs()).toISOString(),
});

/** @returns {TradingScope} */
const customerTrading = (userId) => ({
  slot: (key) => `customer-${userId} ${key}`,
  ownsAccount: (accountId) => ownsAccount(userId, accountId),
  run: (accountId, paperRunId) => ownRun(userId, accountId, paperRunId),
  cash: (accountId, paperRunId) => ownAccountRead(userId, accountId, 'cash', { paperRunId }).body,
  positions: (accountId, paperRunId) => ownAccountRead(userId, accountId, 'positions', { paperRunId }).body.data,
  startingCash: STARTING_CASH_FIXTURE,
  startRun: (accountId, run, at) => startOwnRun(userId, accountId, at),
  now: () => new Date().toISOString(),
});

/** @returns {TradingScope} */
export const tradingScopeOf = (request) => (isIsolatedCaller(request) ? customerTrading(ownerOf(request)) : DEMO_TRADING);
