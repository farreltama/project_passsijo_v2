import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { getRunCreationApi, getRunCreationRecoveryApi, isRunResetEnabled } from '../../services/orderTransport.js';
import { getDashboardApi, getPortfolioApi } from '../../services/readTransport.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore.js';
import { runName } from '../../utils/runs.js';
import { newRunContextOf } from './newRunContext.js';
import { createNewRunController } from './newRunController.js';
import { RETRYABLE_RUN_REJECTIONS, RUN_STATUS } from './newRunModel.js';
import { applyRunSyncPlan } from './runSync.js';

/**
 * "Mulai run baru" on the Portfolio page (wired after Batch 15; the rules of an attempt are newRunController.js's). Switched by VITE_ENABLE_RUN_RESET: off, the hook says so and nothing can be opened or sent.
 *
 * ONE controller for the app, so an attempt keeps its state when the customer leaves the page and comes back. Its context is the session, the account and the run the workspace has selected.
 *
 * Moving the workspace to the new run (RUN-14): once a run is CREATED, the controller reads the account's runs again and says whether the move is verified (runSync.js). The move is applied when the customer CLOSES the result, not before:
 * applying it changes the selected run, and so the context, and the result would vanish under the customer's eyes. A plan that is not verified moves nothing (the workspace stays on the run it shows, which is now archived).
 * What stays open (batch-15-cancellation-reset.md): the blocker details are not shown (RUN-11), and an uncertain attempt is checked only when the customer asks.
 */

function readContext() {
  const { generation } = useAuthStore.getState();
  const { accountId, runId } = useWorkspaceStore.getState();
  return newRunContextOf({ authGeneration: generation, accountId, runId });
}

let controller = null;
function getController() {
  controller ??= createNewRunController({ api: getRunCreationApi(), recovery: getRunCreationRecoveryApi(), readContext });
  return controller;
}

/** Tests only: forget every attempt in memory, as loading the page again does. */
export function resetNewRunForTests() {
  controller = null;
}

const subscribe = (listener) => {
  const stops = [getController().subscribe(listener), useAuthStore.subscribe(listener), useWorkspaceStore.subscribe(listener)];
  return () => stops.forEach((stop) => stop());
};
const getState = () => getController().getState();

const UNRESOLVED = [RUN_STATUS.CREATING, RUN_STATUS.OUTCOME_UNCERTAIN, RUN_STATUS.RECOVERING];
const canRetryOf = (state) => state.status === RUN_STATUS.AUTH_REQUIRED || (state.status === RUN_STATUS.REJECTED && RETRYABLE_RUN_REJECTIONS.includes(state.outcome?.category));

/**
 * The account and the run on screen, as `open` wants them. The workspace knows the run from the account's `activeRun`, which carries no status, and the model never assumes ACTIVE: so the account's runs are READ (GET only) when the
 * customer asks, and the run on screen is taken from that answer, with its status. A read that fails, or a screen that moved meanwhile, opens nothing.
 */
async function onScreen() {
  const before = useWorkspaceStore.getState();
  const account = before.accounts.find((item) => item.accountId === before.accountId) ?? null;
  if (!account || before.runId === null) return null;
  let answer;
  try {
    answer = await getPortfolioApi().getAccountRuns({ accountId: account.accountId });
  } catch {
    return null;
  }
  const now = useWorkspaceStore.getState();
  if (now.accountId !== before.accountId || now.runId !== before.runId) return null;
  const run = answer.runs.find((item) => item.paperRunId === now.runId) ?? null;
  return run ? { account, run, runs: answer.runs } : null;
}

/** The runs of an account, read (GET) for their numbers; null when the read fails. */
const readRuns = (accountId) => getPortfolioApi().getAccountRuns({ accountId }).catch(() => null);

export function useNewRun() {
  const enabled = isRunResetEnabled();
  const state = useSyncExternalStore(subscribe, getState);
  const [shown, setShown] = useState(false);
  const [refusal, setRefusal] = useState(null);
  const [checking, setChecking] = useState(false);
  const plan = useRef(null); // the promise of the sync plan of a CREATED run
  const numbered = useRef(null); // the promise of the account's runs, read once the run was CREATED
  const closing = useRef(false);

  // The dialogs call a run by the account's own number ("Run 2"), and the server's answer to the request has ids only: the numbers come from the account's runs, as the workspace and the last read here know them.
  const storeRuns = useWorkspaceStore((workspace) => workspace.runs);
  const [seenRuns, setSeenRuns] = useState([]);
  const nameOf = useMemo(() => {
    const numbers = new Map([...storeRuns, ...seenRuns].filter((run) => run.runNumber).map((run) => [run.paperRunId, run.runNumber]));
    return (paperRunId) => runName({ runNumber: numbers.get(paperRunId) });
  }, [storeRuns, seenRuns]);

  const created = state.status === RUN_STATUS.CREATED;
  const observedRunId = state.outcome?.observation?.activeRunId ?? null;
  const attemptAccountId = state.attempt?.accountId ?? null;
  useEffect(() => {
    if (created) plan.current = getController().syncPlan();
    if (attemptAccountId === null || (!created && observedRunId === null)) return;
    const reading = readRuns(attemptAccountId);
    if (created) numbered.current = reading;
    reading.then((answer) => { if (answer) setSeenRuns(answer.runs); });
  }, [created, observedRunId, attemptAccountId]);

  const start = useCallback(async ({ stale = false } = {}) => {
    if (!isRunResetEnabled() || checking) return;
    setChecking(true);
    const seen = await onScreen();
    setChecking(false);
    if (seen) setSeenRuns(seen.runs);
    const result = seen ? getController().open(seen.account, seen.run, { stale }) : { opened: false };
    setRefusal(result.opened ? null : stale ? 'stale' : seen?.run.status === 'ARCHIVED' ? 'archived' : 'notNow');
  }, [checking]);

  const retry = useCallback(async () => {
    if (getController().getState().status === RUN_STATUS.AUTH_REQUIRED) {
      try {
        await getDashboardApi().listAccounts({}); // a READ renews an expired sign-in; a new run is never replayed by the transport
      } catch {
        // the answer does not matter here
      }
    }
    await getController().retry();
  }, []);

  const close = useCallback(async () => {
    if (closing.current) return;
    if (getController().getState().status !== RUN_STATUS.CREATED) {
      getController().dismiss(); // refused while unresolved: the attempt stays, only the panel goes
      setShown(false);
      return;
    }
    closing.current = true;
    try {
      const verdict = (await plan.current) ?? (await getController().syncPlan());
      getController().dismiss();
      setShown(false);
      if (applyRunSyncPlan(verdict, useWorkspaceStore.getState()).applied) {
        // the plan carries ids, statuses and times only: the runs that were read for their numbers ("Run 3") follow it, read again if that failed. Without them the run is named "Run" until a screen reads the runs. setRuns ignores an account that is no longer selected
        const answer = (await numbered.current) ?? (await readRuns(verdict.accountId));
        if (answer) useWorkspaceStore.getState().setRuns(answer.accountId, answer.runs);
      }
    } finally {
      closing.current = false;
      plan.current = null;
      numbered.current = null;
    }
  }, []);

  const confirming = state.status === RUN_STATUS.CONFIRMING && state.draft !== null;
  const resultOpen = shown && state.status !== RUN_STATUS.IDLE && !confirming;

  return {
    /** Whether "Mulai run baru" is switched on (VITE_ENABLE_RUN_RESET). */
    enabled,
    state,
    /** What the dialogs call a run: "Run 2" by the account's own number, "Run" when it is not known. */
    nameOf,
    /** An attempt whose outcome is not known yet: the page offers to see its status instead of a new request. */
    pending: UNRESOLVED.includes(state.status),
    /** Why the last request was not opened: 'stale', 'archived' (the run on screen was already replaced) or 'notNow'; null otherwise. */
    refusal,
    /** The runs are being read before the confirmation opens. */
    checking,
    start,
    showStatus: useCallback(() => setShown(true), []),
    dialog: confirming
      ? {
          draft: state.draft,
          onConfirm: () => {
            setShown(true);
            getController().confirm();
          },
          onBack: () => getController().close(),
        }
      : null,
    result: resultOpen
      ? {
          state,
          canRetry: canRetryOf(state),
          onRecover: () => { getController().recover(); },
          onRetry: () => { retry(); },
          onClose: () => { close(); },
        }
      : null,
  };
}
