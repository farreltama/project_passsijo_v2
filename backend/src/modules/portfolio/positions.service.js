/**
 * Holdings of a run.
 *
 * Three different quantities matter (developer guide 9.2):
 * - totalQuantity:   shares owned, including bought shares that have not settled yet;
 * - settledQuantity: shares that have settled (T+2) and may be sold;
 * - sellableQuantity = settled - held by open SELL orders. Only these can be sold now.
 * pendingSettlements says when the rest settles: BUY rows are owned shares that are not sellable
 * yet, SELL rows are sale money that is not spendable yet, each with its due time.
 * averageCost is the cost basis (which includes buy fees) divided by the shares owned, rounded
 * half-up to the sen. Market value and profit/loss are in performance.service.js.
 */
import { minorToMoney, moneyToMinor } from '../../shared/money.js';
import { findOwnedRun } from '../accounts/runContext.js';

/** costBasis / quantity, rounded half-up to whole sen. */
function averageCost(costBasis, quantity) {
  if (quantity <= 0) return null;
  const cost = moneyToMinor(costBasis);
  const shares = BigInt(quantity);
  return minorToMoney((cost * 2n + shares) / (2n * shares));
}

export function createPositionsService({ db, repository, accountsRepository }) {
  return {
    async listPositions({ userId, accountId, paperRunId }) {
      return db.withReadOnlySnapshot(async (connection) => {
        const run = await findOwnedRun(connection, accountsRepository, { userId, accountId, paperRunId });
        const positions = await repository.listPositions(connection, run.paperRunId);
        const pending = await repository.listPendingSettlements(connection, run.paperRunId);
        return {
          accountId: run.accountId,
          paperRunId: run.paperRunId,
          data: positions.map((position) => ({
            ...position,
            sellableQuantity: Math.max(position.settledQuantity - position.reservedForSell, 0),
            averageCost: averageCost(position.costBasis, position.totalQuantity),
            pendingSettlements: pending
              .filter((item) => item.instrumentId === position.instrumentId)
              .map(({ side, quantity, grossValue, dueAt }) => ({ side, quantity, grossValue, dueAt })),
          })),
        };
      });
    },
  };
}
