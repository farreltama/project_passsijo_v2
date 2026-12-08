/**
 * Pure order rules (no database, no HTTP, no clock). All money is in sen as BigInt.
 *
 * Rules come from the versioned instrument rule (BNS_INSTRUMENT_RULE) and fee schedule
 * (BNS_FEE_SCHEDULE) stored in the database, for example:
 *   price steps  {"bands": [{"below": 200, "tick": 1}, ..., {"below": 5000, "tick": 10}, {"tick": 25}]}
 *   price limits {"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}
 *   fees         {"buy": {"BROKER": 0.0012, "EXCHANGE": 0.0003}, "sell": {..., "TAX": 0.001}}
 *                a fee may also have a minimum and a cap: {"BROKER": {"rate": 0.0012, "min": 10000}}
 * Prices, band edges and fee minimums/caps in these rules are rupiah.
 */

/** Orders that can still trade (and can be canceled). UNKNOWN is open too, but cannot be canceled. */
export const OPEN_ORDER_STATES = Object.freeze(['QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED']);
/** Orders that will never change again. */
export const FINAL_ORDER_STATES = Object.freeze(['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED']);

const RUPIAH = 100n; // sen per rupiah

/** Picks the first band whose `below` is above `valueMinor` (the last band has no `below`). */
function bandFor(valueMinor, bands) {
  if (!Array.isArray(bands) || bands.length === 0) throw new Error('RULE_BANDS_MISSING');
  return bands.find((band) => band.below === undefined || valueMinor < BigInt(band.below) * RUPIAH) ?? bands[bands.length - 1];
}

/** The price step (tick) that applies at a price. Example: 5,400 -> 25 rupiah. */
export const tickFor = (priceMinor, stepRules) => BigInt(bandFor(priceMinor, stepRules.bands).tick) * RUPIAH;

/** True when the price is a whole multiple of its price step. */
export const isOnPriceStep = (priceMinor, stepRules) => priceMinor % tickFor(priceMinor, stepRules) === 0n;

/**
 * Turns a decimal number from a rule ("0.0012", 7.5, 20) into an exact fraction.
 * Exponent forms such as 1e-7 are refused, because they hide precision mistakes in rule data.
 */
export function toFraction(value) {
  const text = String(value);
  const match = /^(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) throw new Error(`BAD_RULE_NUMBER:${text}`);
  const decimals = match[2] ?? '';
  return { numerator: BigInt(match[1] + decimals), denominator: 10n ** BigInt(decimals.length) };
}

/**
 * Lowest and highest allowed limit price for one trading day ("auto reject" limits).
 * The percentage comes from the band of the REFERENCE price. The upper limit is rounded down and
 * the lower limit up to a valid price step, so both limits are prices you can actually order at.
 *
 * @param {object} options
 * @param {bigint} options.referenceMinor  reference price (previous close or last price)
 * @param {'TABLE_BY_PRICE_BAND'|'PERCENT_OF_REFERENCE'} options.method
 * @param {object} options.parameters      {"bands": [...]} or {"pct": 20}
 * @param {object} options.stepRules       price step bands
 */
export function priceLimits({ referenceMinor, method, parameters, stepRules }) {
  const pct = method === 'PERCENT_OF_REFERENCE' ? parameters.pct : bandFor(referenceMinor, parameters.bands).pct;
  const { numerator, denominator } = toFraction(pct);
  const hundred = 100n * denominator;
  const rawUpper = (referenceMinor * (hundred + numerator)) / hundred; // rounded down
  const rawLower = (referenceMinor * (hundred - numerator) + hundred - 1n) / hundred; // rounded up

  const upperMinor = rawUpper - (rawUpper % tickFor(rawUpper, stepRules));
  const lowerTick = tickFor(rawLower, stepRules);
  let lowerMinor = rawLower % lowerTick === 0n ? rawLower : rawLower + lowerTick - (rawLower % lowerTick);
  if (lowerMinor < lowerTick) lowerMinor = lowerTick; // a price is never zero
  return { lowerMinor, upperMinor };
}

/** A rupiah amount from a rule ("10000", "2500.50", 10000) -> sen. Refuses fractions of a sen. */
function ruleRupiahToMinor(value) {
  const { numerator, denominator } = toFraction(value);
  if ((numerator * RUPIAH) % denominator !== 0n) throw new Error(`BAD_RULE_AMOUNT:${value}`);
  return (numerator * RUPIAH) / denominator;
}

/**
 * Fee components for a trade value, each rounded half-up to whole sen (rule "HALF_UP_2").
 * Example: 540,000.00 buy at BROKER 0.0012 + EXCHANGE 0.0003 -> 648.00 + 162.00.
 *
 * A component is either a plain rate (0.0012) or an object with an optional minimum and cap in
 * rupiah, applied to each fill on its own (acceptance case TRADE-12):
 *   {"BROKER": {"rate": 0.0012, "min": 10000, "max": 500000}}
 * So a big order filled in many small parts can pay the minimum several times. The matching job
 * therefore checks, before every fill, that the real cost plus the hold for the rest still fits.
 *
 * @param {bigint} grossMinor quantity x price
 * @param {Record<string, number|string|{rate: number|string, min?: number|string, max?: number|string}>} rates for one side
 * @returns {{ code: string, amountMinor: bigint, rate: string, limit: 'MIN'|'MAX'|null }[]}
 */
export function feeBreakdown(grossMinor, rates) {
  return Object.entries(rates ?? {}).map(([code, rule]) => {
    const { rate, min, max } = typeof rule === 'object' && rule !== null ? rule : { rate: rule };
    const { numerator, denominator } = toFraction(rate);
    let amountMinor = (grossMinor * numerator * 2n + denominator) / (2n * denominator);
    let limit = null;
    const minMinor = min === undefined ? null : ruleRupiahToMinor(min);
    const maxMinor = max === undefined ? null : ruleRupiahToMinor(max);
    if (minMinor !== null && maxMinor !== null && minMinor > maxMinor) throw new Error(`BAD_FEE_RULE:${code}:MIN_ABOVE_MAX`);
    if (minMinor !== null && amountMinor < minMinor) [amountMinor, limit] = [minMinor, 'MIN'];
    if (maxMinor !== null && amountMinor > maxMinor) [amountMinor, limit] = [maxMinor, 'MAX'];
    return { code, amountMinor, rate: String(rate), limit };
  });
}

export const sumMinor = (items) => items.reduce((total, item) => total + item.amountMinor, 0n);

/**
 * Cash held for a BUY order: its full value plus the estimated buy fees.
 * Example: 100 shares x 5,400.00 = 540,000.00 + 810.00 fees = 540,810.00.
 */
export function buyReservation({ quantity, limitPriceMinor, buyRates }) {
  const grossMinor = BigInt(quantity) * limitPriceMinor;
  const fees = feeBreakdown(grossMinor, buyRates);
  return { grossMinor, fees, reservedMinor: grossMinor + sumMinor(fees) };
}

/**
 * The largest BUY quantity (a whole number of lots) whose hold (value + estimated fees) fits the
 * buying power and whose value stays within the maximum order value. Used by the order preview
 * ("you can buy at most N lots"). Fees may have a minimum or a cap, so the hold is not a straight
 * line of the quantity; a binary search over lots stays exact with any fee rule.
 *
 * @param {object} options
 * @param {bigint} options.buyingPowerMinor
 * @param {bigint} options.limitPriceMinor
 * @param {number} options.lotSize
 * @param {object} options.buyRates
 * @param {bigint} [options.maxOrderValueMinor]
 * @returns {number} shares, 0 when not even one lot fits
 */
export function maxBuyQuantity({ buyingPowerMinor, limitPriceMinor, lotSize, buyRates, maxOrderValueMinor }) {
  if (buyingPowerMinor <= 0n || limitPriceMinor <= 0n || lotSize <= 0) return 0;
  const lotValue = limitPriceMinor * BigInt(lotSize);
  const valueCap = maxOrderValueMinor ?? null;
  const cap = valueCap !== null && valueCap < buyingPowerMinor ? valueCap : buyingPowerMinor;
  let low = 0n;
  let high = cap / lotValue; // fees only make the hold bigger, so this is an upper bound
  const fits = (lots) => {
    const value = buyReservation({ quantity: Number(lots) * lotSize, limitPriceMinor, buyRates });
    return value.reservedMinor <= buyingPowerMinor && (valueCap === null || value.grossMinor <= valueCap);
  };
  while (low < high) {
    const middle = (low + high + 1n) / 2n;
    if (fits(middle)) low = middle;
    else high = middle - 1n;
  }
  return Number(low) * lotSize;
}

/**
 * Decides which trading session a new order belongs to, and its first status.
 *
 * - Now inside a phase that accepts orders (pre-opening, session 1, break, session 2, pre-closing):
 *   today's session, status PENDING_ACK.
 * - Before today's first phase: today's session, status QUEUED (waits for the open).
 * - After the market stopped accepting orders today, or on a holiday/weekend: the NEXT trading
 *   session, status QUEUED.
 * Returns null when the calendar has no usable session (the caller reports 503).
 *
 * @param {object} options
 * @param {Date} options.now
 * @param {object|null} options.today      today's session (Jakarta date), with opensAt/closesAt
 * @param {object[]} options.todayPhases   today's phases with startsAt/endsAt/acceptsOrders
 * @param {object|null} options.next       the next session with a trading day after today
 */
export function chooseTargetSession({ now, today, todayPhases, next }) {
  const time = now.getTime();
  if (today?.opensAt) {
    const current = todayPhases.find((phase) => new Date(phase.startsAt).getTime() <= time && time < new Date(phase.endsAt).getTime());
    if (current?.acceptsOrders) return { session: today, status: 'PENDING_ACK' };
    const firstStart = todayPhases.length > 0 ? Math.min(...todayPhases.map((phase) => new Date(phase.startsAt).getTime())) : new Date(today.opensAt).getTime();
    if (!current && time < firstStart) return { session: today, status: 'QUEUED' };
  }
  return next ? { session: next, status: 'QUEUED' } : null;
}
