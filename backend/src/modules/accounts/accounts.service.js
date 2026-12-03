/**
 * Account rules.
 *
 * - Ownership: a customer only sees their own accounts. Asking for someone else's account id gives
 *   the same 404 as an id that does not exist, so the response never confirms that it exists.
 * - Opening an account creates, in ONE transaction: the PAPER account, its first simulation run,
 *   the run's cash account and ledger accounts, and the starting cash (a SEED journal, amount from
 *   the active simulator rules: Rp100,000,000 in SIM-RULES-1.2). It is idempotent, so a retried
 *   request never gives a second starting balance.
 * - One open account per customer.
 * - Terms first (guide 12.1): the customer's newest decision on the CURRENT terms
 *   (TERMS_ACCEPTANCE) must be ACCEPT, checked inside the same transaction. Otherwise
 *   403 TERMS_NOT_ACCEPTED. A 403 is not stored for the Idempotency-Key, so after accepting the
 *   terms the same request can simply be sent again.
 * - Reset starts a fresh run with fresh starting cash. It is refused while the old run still has
 *   open orders, reservations, unsettled trades or pending transfers. The old run is archived,
 *   never deleted.
 */
import { randomInt } from 'node:crypto';
import { conflict, forbidden, notFound, serviceUnavailable } from '../../shared/errors.js';
import { minorToMoney } from '../../shared/money.js';
import { toDbTimestamp } from '../../shared/time.js';
import { cashInLines, computeCashView } from '../ledger/ledger.rules.js';
import { findOwnedRun, lockActiveRun } from './runContext.js';

/** Version label of the simulator engine recorded on new runs (the engine itself arrives in slice B2). */
export const ENGINE_VERSION = 'SIM-ENGINE-1.2';
const DEFAULT_LABEL = 'Akun Simulasi';

/** Turns every BigInt of the cash view into a money string. */
const cashViewToResponse = (view) => Object.fromEntries(Object.entries(view).map(([key, value]) => [key, minorToMoney(value)]));

export function createAccountsService({ db, repository, ledgerRepository, outboxRepository, auditRepository, idempotency, clock, marketConfig, consent }) {
  /**
   * Starts a run inside the caller's transaction: run + cash account + ledger accounts + starting cash.
   * @returns {Promise<{ paperRunId: number, cashAccountId: number, startedAt: string }>}
   */
  async function startRun(connection, { accountId, policy, now }) {
    const startedAt = toDbTimestamp(now);
    const { paperRunId, cashAccountId } = await ledgerRepository.createRunWithLedger(connection, {
      accountId,
      datasetId: marketConfig.datasetId,
      engineVersion: ENGINE_VERSION,
      policy,
      // Random seed for the simulator's random draws; stored so a run can be replayed.
      seed: randomInt(1, 2_147_483_647),
      startedAt,
    });
    if (policy.startingCashMinor > 0n) {
      await ledgerRepository.postJournal(connection, {
        paperRunId,
        eventKey: `seed:run:${paperRunId}`,
        eventType: 'SEED',
        effectiveAt: startedAt,
        lines: cashInLines(policy.startingCashMinor),
      });
    }
    return { paperRunId, cashAccountId, startedAt };
  }

  async function requireActivePolicy(connection) {
    const policy = await repository.findActivePolicy(connection);
    if (!policy) throw serviceUnavailable('SIMULATION_RULES_MISSING', 'The simulator is not configured. Please try again later.');
    return policy;
  }

  return {
    listMyAccounts(userId) {
      return db.withConnection((connection) => repository.listAccountsForUser(connection, userId));
    },

    async getMyAccount(userId, accountId) {
      return db.withConnection(async (connection) => {
        const account = await repository.findAccountForUser(connection, { accountId, userId });
        if (!account) throw notFound('ACCOUNT_NOT_FOUND', 'Account not found.');
        const runs = await repository.listRunsForAccount(connection, accountId);
        return { ...account, runs };
      });
    },

    /** POST /accounts. Customers only; idempotent. */
    async openAccount({ userId, userRole, idempotencyKey, label }) {
      if (userRole !== 'CUSTOMER') throw forbidden('CUSTOMERS_ONLY', 'Only customers can open a paper account.');
      const accountLabel = label ?? DEFAULT_LABEL;
      return idempotency.run({
        userId,
        operation: 'OPEN_ACCOUNT',
        idempotencyKey,
        request: { route: 'POST /accounts', body: { label: accountLabel } },
        work: async (connection) => {
          const now = clock.now();
          await repository.lockUser(connection, userId);
          if (!(await consent.isPermitted(connection, { userId, purposeCode: 'TERMS_ACCEPTANCE' }))) {
            throw forbidden('TERMS_NOT_ACCEPTED', 'Please accept the current terms before opening a paper account.');
          }
          if ((await repository.countOpenAccounts(connection, userId)) > 0) {
            throw conflict('ACCOUNT_ALREADY_EXISTS', 'You already have a paper account.');
          }
          const policy = await requireActivePolicy(connection);
          const accountId = await repository.createAccount(connection, { userId, label: accountLabel });
          const run = await startRun(connection, { accountId, policy, now });
          await outboxRepository.addEvent(connection, {
            aggregateType: 'investment_account',
            aggregateKey: accountId,
            eventType: 'account.opened',
            dedupeKey: `account.opened:${accountId}`,
            payload: { accountId, paperRunId: run.paperRunId },
            availableAt: run.startedAt,
          });
          return {
            httpStatus: 201,
            resourceType: 'investment_account',
            resourceKey: String(accountId),
            accountId,
            paperRunId: run.paperRunId,
            body: {
              accountId,
              label: accountLabel,
              mode: 'PAPER',
              currency: 'IDR',
              status: 'ACTIVE',
              startingCash: minorToMoney(policy.startingCashMinor),
              activeRun: { paperRunId: run.paperRunId, startedAt: run.startedAt, rulesVersion: policy.versionCode, cashAvailabilityPolicy: 'SETTLED_ONLY' },
            },
          };
        },
      });
    },

    /** GET /accounts/{id}/cash. All parts come from one consistent database snapshot. */
    async getCash({ userId, accountId, paperRunId }) {
      return db.withReadOnlySnapshot(async (connection) => {
        const run = await findOwnedRun(connection, repository, { userId, accountId, paperRunId });
        const parts = await ledgerRepository.readCashParts(connection, run);
        return {
          accountId: run.accountId,
          paperRunId: run.paperRunId,
          runStatus: run.runStatus,
          currency: 'IDR',
          ...cashViewToResponse(computeCashView(parts)),
          asOf: clock.now().toISOString(),
        };
      });
    },

    /** POST /accounts/{id}/runs: archive the active run and start a fresh one. Idempotent. */
    async resetRun({ userId, accountId, idempotencyKey, expectedPaperRunId, requestId = 'no-request-id' }) {
      return idempotency.run({
        userId,
        operation: 'RESET_RUN',
        idempotencyKey,
        request: { route: 'POST /accounts/{accountId}/runs', accountId, paperRunId: expectedPaperRunId },
        work: async (connection) => {
          const now = clock.now();
          const current = await lockActiveRun(connection, repository, { userId, accountId, paperRunId: expectedPaperRunId });
          const blockers = await repository.countResetBlockers(connection, current);
          const open = Object.entries(blockers).filter(([, count]) => count > 0);
          if (open.length > 0) {
            throw conflict(
              'RUN_RESET_BLOCKED',
              'Finish or cancel open orders, transfers and settlements before resetting.',
              open.map(([blocker, count]) => ({ blocker, count })),
            );
          }
          const policy = await requireActivePolicy(connection);
          await repository.archiveRun(connection, { paperRunId: current.paperRunId, endedAt: toDbTimestamp(now) });
          const run = await startRun(connection, { accountId, policy, now });
          await outboxRepository.addEvent(connection, {
            aggregateType: 'paper_run',
            aggregateKey: run.paperRunId,
            eventType: 'run.reset',
            dedupeKey: `run.reset:${run.paperRunId}`,
            payload: { accountId, previousPaperRunId: current.paperRunId, paperRunId: run.paperRunId },
            availableAt: run.startedAt,
          });
          // Reset is an audited action (guide 9.8): the old run is kept, never deleted.
          await auditRepository.addEvent(connection, {
            actorUserId: userId,
            action: 'PAPER_RUN_RESET',
            resourceType: 'paper_run',
            resourceKey: current.paperRunId,
            correlationId: requestId,
            occurredAt: toDbTimestamp(now),
            metadata: { accountId, previousPaperRunId: current.paperRunId, paperRunId: run.paperRunId, rulesVersion: policy.versionCode },
          });
          return {
            httpStatus: 201,
            resourceType: 'paper_run',
            resourceKey: String(run.paperRunId),
            accountId,
            paperRunId: run.paperRunId,
            body: {
              accountId,
              previousPaperRunId: current.paperRunId,
              paperRunId: run.paperRunId,
              startedAt: run.startedAt,
              rulesVersion: policy.versionCode,
              startingCash: minorToMoney(policy.startingCashMinor),
            },
          };
        },
      });
    },
  };
}
