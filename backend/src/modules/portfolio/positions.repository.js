/**
 * SQL for holdings (BNS_POSITION) of one run.
 * `reserved_for_sell` is the sum of shares held by open SELL orders on each position.
 */
import { normalizeDecimal } from '../../shared/money.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampText as tsText } from '../../shared/time.js';

export const positionsRepository = {
  async listPositions(connection, paperRunId) {
    const result = await connection.execute(
      `SELECT p.position_id, p.instrument_id, i.symbol, i.name, p.total_quantity, p.settled_quantity, p.cost_basis,
              p.realized_pnl, ${tsText('p.as_of')} AS as_of,
              (SELECT NVL(SUM(r.reserved_quantity), 0) FROM bns_order_reservation r
                WHERE r.position_id = p.position_id AND r.status = 'ACTIVE') AS reserved_for_sell
         FROM bns_position p
         JOIN bns_instrument i ON i.instrument_id = p.instrument_id
        WHERE p.paper_run_id = :paperRunId
        ORDER BY i.symbol, p.instrument_id`,
      { paperRunId },
    );
    return result.rows.map((row) => ({
      positionId: toId(row.POSITION_ID),
      instrumentId: toId(row.INSTRUMENT_ID),
      symbol: row.SYMBOL,
      name: row.NAME,
      totalQuantity: toCount(row.TOTAL_QUANTITY),
      settledQuantity: toCount(row.SETTLED_QUANTITY),
      reservedForSell: toCount(row.RESERVED_FOR_SELL),
      costBasis: normalizeDecimal(row.COST_BASIS),
      realizedPnl: normalizeDecimal(row.REALIZED_PNL),
      asOf: row.AS_OF,
    }));
  },

  /**
   * Trades of the run that have not settled yet, per instrument, side and due time (oldest first).
   * A BUY here is why owned shares are not sellable yet; a SELL is why sale money is not spendable.
   */
  async listPendingSettlements(connection, paperRunId) {
    const result = await connection.execute(
      `SELECT o.instrument_id, o.side, ${tsText('st.due_at')} AS due_at,
              SUM(f.quantity) AS quantity, SUM(f.quantity * f.price) AS gross_value
         FROM bns_trade_settlement st
         JOIN bns_execution_fill f ON f.fill_id = st.fill_id
         JOIN bns_trade_order o ON o.order_id = f.order_id
        WHERE o.paper_run_id = :paperRunId AND st.status = 'PENDING'
        GROUP BY o.instrument_id, o.side, st.due_at
        ORDER BY st.due_at, o.instrument_id, o.side`,
      { paperRunId },
    );
    return result.rows.map((row) => ({
      instrumentId: toId(row.INSTRUMENT_ID),
      side: row.SIDE,
      quantity: toCount(row.QUANTITY),
      grossValue: normalizeDecimal(row.GROSS_VALUE),
      dueAt: row.DUE_AT,
    }));
  },
};
