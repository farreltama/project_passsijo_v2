/**
 * Pure accounting rules (no database, no time, no HTTP). Easy to unit-test.
 *
 * Double-entry basics used here:
 * - Every journal has at least two lines, and total DEBIT equals total CREDIT.
 * - SETTLED_CASH, RECEIVABLE and INVESTMENT_COST grow with a DEBIT.
 *   PAYABLE, REALIZED_PNL and SEED_OFFSET grow with a CREDIT.
 * - Cash is never typed in. It is always the sum of posted ledger lines.
 */

/** The six accounts every simulation run has, with the side that increases them. */
export const RUN_LEDGER_ACCOUNTS = Object.freeze([
  { code: 'SETTLED_CASH', normalSide: 'DEBIT' },
  { code: 'RECEIVABLE', normalSide: 'DEBIT' },
  { code: 'PAYABLE', normalSide: 'CREDIT' },
  { code: 'INVESTMENT_COST', normalSide: 'DEBIT' },
  { code: 'REALIZED_PNL', normalSide: 'CREDIT' },
  { code: 'SEED_OFFSET', normalSide: 'CREDIT' },
]);

/**
 * Checks a journal before it is written. Throws when it would break the books.
 * @param {{ code: string, side: 'DEBIT'|'CREDIT', amountMinor: bigint }[]} lines
 */
export function assertBalanced(lines) {
  if (!Array.isArray(lines) || lines.length < 2) throw new Error('JOURNAL_NEEDS_TWO_LINES');
  let debit = 0n;
  let credit = 0n;
  for (const line of lines) {
    if (typeof line.amountMinor !== 'bigint' || line.amountMinor <= 0n) throw new Error('JOURNAL_LINE_NOT_POSITIVE');
    if (line.side === 'DEBIT') debit += line.amountMinor;
    else if (line.side === 'CREDIT') credit += line.amountMinor;
    else throw new Error('JOURNAL_LINE_BAD_SIDE');
  }
  if (debit !== credit) throw new Error('JOURNAL_NOT_BALANCED');
}

/**
 * The lines that cancel a posted journal: the same accounts and amounts with DEBIT and CREDIT
 * swapped. A posted journal is never edited (the database refuses it); this is how a mistake is
 * undone (developer guide 9.1, acceptance case LEDGER-02).
 */
export function reversalLines(lines) {
  assertBalanced(lines);
  return lines.map((line) => ({ ...line, side: line.side === 'DEBIT' ? 'CREDIT' : 'DEBIT' }));
}

/** Journal lines for virtual money coming in (starting cash or a top-up). */
export const cashInLines = (amountMinor) => [
  { code: 'SETTLED_CASH', side: 'DEBIT', amountMinor },
  { code: 'SEED_OFFSET', side: 'CREDIT', amountMinor },
];

/** Journal lines for a virtual withdrawal: it gives back part of the virtual funding. */
export const cashOutLines = (amountMinor) => [
  { code: 'SEED_OFFSET', side: 'DEBIT', amountMinor },
  { code: 'SETTLED_CASH', side: 'CREDIT', amountMinor },
];

/**
 * The cash view of a run, under the SETTLED_ONLY policy (developer guide 9.1):
 *
 *   buyingPower = settledCash - activeBuyReservations - unsettledBuyPayables - pendingWithdrawals
 *
 * Money from sales that have not settled yet (receivables) is shown, but can never be spent or
 * withdrawn. Withdrawable cash equals buying power.
 *
 * @param {object} parts every value in sen (BigInt)
 * @param {bigint} parts.settledCashNet   SETTLED_CASH balance (debits minus credits)
 * @param {bigint} parts.payableNet       PAYABLE as debits minus credits (so a debt is negative)
 * @param {bigint} parts.receivableNet    RECEIVABLE balance (debits minus credits)
 * @param {bigint} parts.reservedForBuys  sum of ACTIVE cash reservations
 * @param {bigint} parts.pendingWithdrawals sum of REQUESTED withdrawals
 */
export function computeCashView({ settledCashNet, payableNet, receivableNet, reservedForBuys, pendingWithdrawals }) {
  const unsettledBuyPayables = -payableNet;
  const buyingPower = settledCashNet - reservedForBuys - unsettledBuyPayables - pendingWithdrawals;
  return {
    settledCash: settledCashNet,
    reservedForBuyOrders: reservedForBuys,
    unsettledBuyPayables,
    unsettledSellReceivables: receivableNet,
    pendingWithdrawals,
    buyingPower,
    withdrawableCash: buyingPower,
  };
}
