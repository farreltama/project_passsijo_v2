/**
 * Portfolio valuation (developer guide 9.9, acceptance case VALUE-01). Pure: no database, no clock.
 *
 *   marketValue        = sum(totalQuantity x valuation price)        (owned shares, settled or not)
 *   totalEquity        = settledCash + unsettledSellReceivables - unsettledBuyPayables + marketValue
 *   netContributions   = starting cash + top-ups - withdrawals       (the SEED_OFFSET ledger account)
 *   netProfitLoss      = totalEquity - netContributions
 *   realizedProfitLoss = the REALIZED_PNL ledger account
 *   unrealizedProfitLoss = marketValue - carrying cost of the shares still owned (INVESTMENT_COST)
 *
 * Why these never disagree: the six run accounts always sum to zero (double entry), so
 *   settledCash + receivables - payables = netContributions + realized - carryingCost
 * and therefore netProfitLoss = realized + unrealized, to the sen.
 *
 * Rules from the guide:
 * - Holds for open buy orders and pending withdrawals are NOT subtracted: a hold limits what can be
 *   spent, it does not destroy money.
 * - Money paid in is not profit: top-ups raise netContributions as much as equity.
 * - A holding with no price at all makes the valuation incomplete. Market value, equity and the
 *   profit figures are then null; a missing price is never treated as zero (that would show a
 *   made-up loss). A price that is only old is used, but marked stale.
 * - No percentage return: it needs an approved method for money paid in and out over time.
 */

/** Value of `quantity` shares at `priceMinor` (sen per share), in sen. */
const valueOf = (quantity, priceMinor) => BigInt(quantity) * priceMinor;

/**
 * @param {object} input
 * @param {object} input.ledger net balances (debits minus credits) of the run accounts, in sen:
 *   settledCashNet, receivableNet, payableNet, investmentCostNet, realizedPnlNet, seedOffsetNet
 * @param {{ instrumentId: number, totalQuantity: number, costBasisMinor: bigint,
 *           priceMinor: bigint|null, isStale?: boolean }[]} input.holdings
 *   one entry per position; `priceMinor` is null when there is no price for the instrument
 */
/**
 * Simple return of a run, in percent with 2 decimals ("3.25", "-1.10"), or null when it cannot be
 * known: netProfitLoss / netContributions x 100, rounded half away from zero. Method RET-SIMPLE-1:
 * money paid in or out during the run counts in full from the start (not time-weighted).
 * @param {bigint|null} netProfitLossMinor  null when the valuation is incomplete
 * @param {bigint} netContributionsMinor
 */
export function simpleReturnPercent(netProfitLossMinor, netContributionsMinor) {
  if (netProfitLossMinor === null || netContributionsMinor <= 0n) return null;
  // basis points of a percent (1/10000), rounded half away from zero
  const scaled = netProfitLossMinor * 20000n;
  const hundredths = (scaled + (scaled >= 0n ? netContributionsMinor : -netContributionsMinor)) / (2n * netContributionsMinor);
  const sign = hundredths < 0n ? '-' : '';
  const abs = hundredths < 0n ? -hundredths : hundredths;
  return `${sign}${abs / 100n}.${String(abs % 100n).padStart(2, '0')}`;
}

export function computeValuation({ ledger, holdings }) {
  const owned = holdings.filter((holding) => holding.totalQuantity > 0);
  const valued = owned.map((holding) => {
    const marketValueMinor = holding.priceMinor === null ? null : valueOf(holding.totalQuantity, holding.priceMinor);
    return {
      ...holding,
      marketValueMinor,
      unrealizedMinor: marketValueMinor === null ? null : marketValueMinor - holding.costBasisMinor,
    };
  });

  const missingPrices = valued.filter((holding) => holding.marketValueMinor === null).map((holding) => holding.instrumentId);
  const complete = missingPrices.length === 0;
  const marketValueMinor = complete ? valued.reduce((sum, holding) => sum + holding.marketValueMinor, 0n) : null;

  const settledCash = ledger.settledCashNet;
  const unsettledSellReceivables = ledger.receivableNet;
  const unsettledBuyPayables = -ledger.payableNet; // PAYABLE grows with a credit
  const carryingCost = ledger.investmentCostNet;
  const netContributions = -ledger.seedOffsetNet; // SEED_OFFSET grows with a credit
  const realized = -ledger.realizedPnlNet; // REALIZED_PNL: a profit is a credit

  const totalEquity = complete ? settledCash + unsettledSellReceivables - unsettledBuyPayables + marketValueMinor : null;
  return {
    valuationComplete: complete,
    valuationStale: valued.some((holding) => holding.isStale),
    missingPriceInstrumentIds: missingPrices,
    settledCash,
    unsettledSellReceivables,
    unsettledBuyPayables,
    carryingCost,
    marketValue: marketValueMinor,
    totalEquity,
    netContributions,
    netProfitLoss: complete ? totalEquity - netContributions : null,
    realizedProfitLoss: realized,
    unrealizedProfitLoss: complete ? marketValueMinor - carryingCost : null,
    holdings: valued,
  };
}
