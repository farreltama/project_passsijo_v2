/**
 * Virtual top-ups and withdrawals.
 *
 * Rules:
 * - Only simulated money; the other side is always the "wondr demo wallet" label.
 * - A transfer completes immediately: the ledger journal and the transfer row are written in one
 *   transaction (TOP_UP: Dr SETTLED_CASH / Cr SEED_OFFSET; WITHDRAW: the reverse).
 * - Top-ups per Jakarta business day are limited by the run's simulator rules
 *   (max_top_up_per_day, Rp100,000,000 in SIM-RULES-1.2).
 * - A withdrawal may not exceed withdrawable cash (settled cash minus reservations, unpaid buys and
 *   pending withdrawals). This is checked while the run is locked, so a withdrawal and a buy order
 *   at the same moment cannot both spend the same money.
 * - A refused transfer is stored as FAILED with its reason, and the refusal is stored as the
 *   request's receipt, so retrying the same key gives the same answer.
 * - Paused when operations switches SIMULATED_TRANSFERS off.
 */
import { conflict } from '../../shared/errors.js';
import { minorToMoney, positiveMoneyToMinor } from '../../shared/money.js';
import { toOffset } from '../../shared/pagination.js';
import { jakartaDayRange, toDbTimestamp } from '../../shared/time.js';
import { cashInLines, cashOutLines, computeCashView } from '../ledger/ledger.rules.js';
import { findOwnedRun, lockActiveRun } from '../accounts/runContext.js';

const RECORDED_FAILURES = new Set(['TOP_UP_LIMIT_REACHED', 'INSUFFICIENT_FUNDS']);

export function createTransfersService({
  db,
  repository,
  accountsRepository,
  ledgerRepository,
  outboxRepository,
  serviceControls,
  idempotency,
  clock,
}) {
  return {
    /** POST /accounts/{id}/transfers. Idempotent. */
    async createTransfer({ userId, accountId, paperRunId, direction, amount, idempotencyKey }) {
      const amountMinor = positiveMoneyToMinor(amount);

      return idempotency.run({
        userId,
        operation: direction === 'TOP_UP' ? 'TOP_UP' : 'WITHDRAW',
        idempotencyKey,
        request: { route: 'POST /accounts/{accountId}/transfers', accountId, paperRunId, body: { direction, amount } },

        work: async (connection) => {
          await serviceControls.assertEnabled(connection, 'SIMULATED_TRANSFERS');
          const run = await lockActiveRun(connection, accountsRepository, { userId, accountId, paperRunId });
          const now = clock.now();

          if (direction === 'TOP_UP') {
            const { start, end } = jakartaDayRange(now);
            const usedToday = await repository.sumCompletedTopUps(connection, {
              cashAccountId: run.cashAccountId,
              from: toDbTimestamp(start),
              to: toDbTimestamp(end),
            });
            if (usedToday + amountMinor > run.policy.maxTopUpPerDayMinor) {
              throw conflict('TOP_UP_LIMIT_REACHED', 'This top-up is above the daily limit for virtual money.', {
                dailyLimit: minorToMoney(run.policy.maxTopUpPerDayMinor),
                usedToday: minorToMoney(usedToday),
                requested: minorToMoney(amountMinor),
              });
            }
          } else {
            const view = computeCashView(await ledgerRepository.readCashParts(connection, run));
            if (amountMinor > view.withdrawableCash) {
              throw conflict('INSUFFICIENT_FUNDS', 'The withdrawable virtual cash is not enough for this withdrawal.', {
                requested: minorToMoney(amountMinor),
                available: minorToMoney(view.withdrawableCash),
              });
            }
          }

          const nowText = toDbTimestamp(now);
          const journalId = await ledgerRepository.postJournal(connection, {
            paperRunId: run.paperRunId,
            eventKey: `transfer:${idempotencyKey}`,
            eventType: 'TRANSFER',
            effectiveAt: nowText,
            lines: direction === 'TOP_UP' ? cashInLines(amountMinor) : cashOutLines(amountMinor),
          });
          const transfer = await repository.insertTransfer(connection, {
            cashAccountId: run.cashAccountId,
            idempotencyKey,
            direction,
            amountMinor,
            status: 'COMPLETED',
            journalId,
            now: nowText,
          });
          await outboxRepository.addEvent(connection, {
            aggregateType: 'paper_transfer',
            aggregateKey: transfer.transferId,
            eventType: 'transfer.completed',
            dedupeKey: `transfer.completed:${transfer.transferId}`,
            payload: { transferId: transfer.transferId, accountId, paperRunId: run.paperRunId, direction },
            availableAt: nowText,
          });
          return {
            httpStatus: 201,
            resourceType: 'paper_transfer',
            resourceKey: String(transfer.transferId),
            accountId,
            paperRunId: run.paperRunId,
            body: { ...transfer, accountId, paperRunId: run.paperRunId },
          };
        },

        // A refused top-up or withdrawal is kept as a FAILED transfer, so the customer sees it in the list.
        onReject: async (connection, error) => {
          if (!RECORDED_FAILURES.has(error.code)) return;
          const run = await accountsRepository.findRunContext(connection, { userId, accountId, paperRunId });
          if (!run) return;
          await repository.insertTransfer(connection, {
            cashAccountId: run.cashAccountId,
            idempotencyKey,
            direction,
            amountMinor,
            status: 'FAILED',
            failureCode: error.code,
            failureMessage: error.message,
            now: toDbTimestamp(clock.now()),
          });
        },
      });
    },

    /** GET /accounts/{id}/transfers: newest first, paged. */
    async listTransfers({ userId, accountId, paperRunId, page }) {
      return db.withConnection(async (connection) => {
        const run = await findOwnedRun(connection, accountsRepository, { userId, accountId, paperRunId });
        const total = await repository.countTransfers(connection, run.cashAccountId);
        const data = await repository.listTransfers(connection, { cashAccountId: run.cashAccountId, ...toOffset(page) });
        return { data, total, paperRunId: run.paperRunId };
      });
    },
  };
}
