import { translate } from '../../i18n/translate.js';
import { PORTFOLIO_MESSAGES } from './messages.js';

const NUMBER = new Intl.NumberFormat('id-ID');

/**
 * A quantity of SHARES in lots when it is a whole number of lots ("10 lot"), else in shares ("150 lembar"); never a rounded lot. `lotSize` null = not known: shares. `null` for a quantity
 * that cannot be right. Display only: nothing is derived from it. (The same rule as the order screens; each feature keeps its own formatter, see findings PORT-02.)
 */
export function formatHolding(shares, lotSize, language = 'id') {
  if (!Number.isSafeInteger(shares) || shares < 0) return null;
  if (Number.isSafeInteger(lotSize) && lotSize > 0 && shares % lotSize === 0) return translate(PORTFOLIO_MESSAGES, language, 'lots', { count: NUMBER.format(shares / lotSize) });
  return translate(PORTFOLIO_MESSAGES, language, 'shares', { count: NUMBER.format(shares) });
}

/** A share of the whole as the prototype writes it ("47,6%"), from a number given with its tenths; null when it is not a number from 0 to 100. */
export function formatShare(share) {
  if (typeof share !== 'number' || !Number.isFinite(share) || share < 0 || share > 100) return null;
  return `${share.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
}

/** The colours of the ring and its legend, in order (the words carry the meaning, the colour only helps). */
export const SWATCHES = ['text-teal-deep', 'text-brand-teal', 'text-orange', 'text-proposal'];

/** Whether the slices can be drawn as one whole: every share a number from 0 to 100, and together 100 (within a rounding of a tenth each). A picture of a wrong whole is never drawn. */
export function canDrawSlices(slices) {
  if (!Array.isArray(slices) || slices.length === 0 || slices.length > SWATCHES.length) return false;
  if (slices.some((slice) => formatShare(slice.share) === null)) return false;
  return Math.abs(slices.reduce((sum, slice) => sum + slice.share, 0) - 100) <= 0.1 * slices.length;
}
