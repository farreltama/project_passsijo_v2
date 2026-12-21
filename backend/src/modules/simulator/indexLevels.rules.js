/**
 * Index levels (pure, no database).
 *
 * Every index is value-weighted and chain-linked (BNS_INDEX_CONSTITUENT):
 *
 *   level today = level of the previous close x sum(price x index_shares) / sum(previous close x index_shares)
 *
 * summed over the members of the day. The open level uses each member's open price, the current
 * level its last price. A member whose bar has no price yet that day (not traded) counts as
 * unchanged: its previous close is used for both sums, so it never moves the index. A member with
 * no bar at all that day is left out of both sums. Chaining from the previous close level means a
 * change of members never makes the index jump.
 */

/** A level rounded to the 4 decimals the database keeps (NUMBER(12,4)). */
const round4 = (value) => Math.round(value * 10000) / 10000;

/**
 * @param {object} options
 * @param {number} options.baseLevel  the index close of the previous trading day
 * @param {{ indexShares: number, open: string|null, close: string|null, previousClose: string|null }[]} options.members
 * @returns {{ open: number, close: number } | null} null when no member has a previous close (nothing to compare with)
 */
export function indexLevels({ baseLevel, members }) {
  let before = 0;
  let open = 0;
  let close = 0;
  for (const member of members) {
    const previous = member.previousClose ?? member.close;
    if (previous === null || previous === undefined) continue;
    const weight = member.indexShares;
    before += Number(previous) * weight;
    open += Number(member.open ?? member.close ?? previous) * weight;
    close += Number(member.close ?? previous) * weight;
  }
  if (before === 0) return null;
  return { open: round4((baseLevel * open) / before), close: round4((baseLevel * close) / before) };
}
