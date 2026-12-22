import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getOrderCancelApi, getOrderCancelRecoveryApi, isOrderCancelEnabled } from '../../services/orderTransport.js';
import { getOrderApi } from '../../services/readTransport.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore.js';
import { cancellationContextOf } from './cancelContext.js';
import { createCancelController } from './cancelController.js';
import { CANCEL_STATUS, INITIAL_CANCELLATION, RETRYABLE_CANCEL_REJECTIONS } from './cancelModel.js';

/**
 * "Batalkan order" on the order page (wired after Batch 15; the rules of an attempt are cancelController.js's). Switched by VITE_ENABLE_ORDER_CANCEL: off, the hook says so and nothing can be opened or sent.
 *
 * ONE controller for the app, so an attempt keeps its state when the customer leaves the order and comes back. Its context is the session, the account, the run and the order ON SCREEN: the page says which order that is while it is
 * mounted (`screenOrderId`), and until it has said so this hook shows nothing of any attempt. Nothing here ever sends by itself: open, confirm, retry, check and review are each a click of the customer.
 *
 * What the controller does NOT settle stays open (batch-15-cancellation-reset.md): a VERSION_CONFLICT is shown as "the order changed" and asks for a new confirmation (CAN-03), and an uncertain attempt is checked only when the customer asks.
 */

let screenOrderId = null;
const screenListeners = new Set();
const announceScreen = () => screenListeners.forEach((listener) => listener());

function readContext() {
  const { generation } = useAuthStore.getState();
  const { accountId, runId } = useWorkspaceStore.getState();
  return cancellationContextOf({ authGeneration: generation, accountId, runId, orderId: screenOrderId });
}

let controller = null;
function getController() {
  controller ??= createCancelController({ api: getOrderCancelApi(), recovery: getOrderCancelRecoveryApi(), readContext });
  return controller;
}

/** Tests only: forget every attempt in memory, as loading the page again does. */
export function resetOrderCancelForTests() {
  controller = null;
  screenOrderId = null;
}

const subscribe = (listener) => {
  screenListeners.add(listener);
  const stops = [getController().subscribe(listener), useAuthStore.subscribe(listener), useWorkspaceStore.subscribe(listener)];
  return () => {
    screenListeners.delete(listener);
    stops.forEach((stop) => stop());
  };
};

const UNRESOLVED = [CANCEL_STATUS.CANCELLING, CANCEL_STATUS.OUTCOME_UNCERTAIN, CANCEL_STATUS.RECOVERING];
const canRetryOf = (state) => state.status === CANCEL_STATUS.AUTH_REQUIRED || (state.status === CANCEL_STATUS.REJECTED && RETRYABLE_CANCEL_REJECTIONS.includes(state.outcome?.category));

/**
 * @param {number} orderId the order on screen
 * @param {{ onCanceled?: () => void }} [options] called once when this order's cancel is confirmed (the page reads the order again)
 */
export function useOrderCancel(orderId, { onCanceled } = {}) {
  const enabled = isOrderCancelEnabled();
  const getState = useCallback(() => (screenOrderId === orderId ? getController().getState() : INITIAL_CANCELLATION), [orderId]);
  const state = useSyncExternalStore(subscribe, getState);
  const [shown, setShown] = useState(false); // the result panel; an unresolved attempt can be hidden and opened again, never dismissed
  const [refusal, setRefusal] = useState(null);

  useLayoutEffect(() => {
    screenOrderId = orderId;
    announceScreen();
    return () => {
      if (screenOrderId === orderId) screenOrderId = null;
    };
  }, [orderId]);

  const latest = useRef(onCanceled);
  useLayoutEffect(() => {
    latest.current = onCanceled;
  });
  const canceled = state.status === CANCEL_STATUS.CANCELED;
  useEffect(() => {
    if (canceled) latest.current?.();
  }, [canceled]);

  /** The customer asks to cancel `order` (as the API gave it). Opens the confirmation, or says why it can not. */
  const start = useCallback((order, { stale = false } = {}) => {
    if (!isOrderCancelEnabled()) return;
    const result = getController().open(order, { stale });
    setRefusal(result.opened ? null : stale ? 'stale' : 'notNow');
  }, []);

  const reconcile = useCallback(
    (incoming) => (screenOrderId === orderId && state.status === CANCEL_STATUS.CANCELED ? getController().reconcile(incoming).order ?? incoming : incoming),
    [orderId, state],
  );

  const retry = useCallback(async () => {
    if (getController().getState().status === CANCEL_STATUS.AUTH_REQUIRED) {
      try {
        await getOrderApi().getOrder({ orderId }); // a READ renews an expired sign-in; a cancel is never replayed by the transport
      } catch {
        // the answer does not matter here
      }
    }
    await getController().retry();
  }, [orderId]);

  const close = useCallback(() => {
    getController().dismiss(); // refused while unresolved: the attempt stays, only the panel goes
    setShown(false);
  }, []);

  const confirming = state.status === CANCEL_STATUS.CONFIRMING && state.draft !== null;
  const resultOpen = shown && state.status !== CANCEL_STATUS.IDLE && !confirming;

  return {
    /** Whether "Batalkan order" is switched on (VITE_ENABLE_ORDER_CANCEL). */
    enabled,
    state,
    /** An attempt of this order whose outcome is not known yet: the page offers to see its status instead of a new cancel. */
    pending: UNRESOLVED.includes(state.status),
    /** Why the last request to cancel was not opened: 'stale' (the reading is not current) or 'notNow'; null otherwise. */
    refusal,
    start,
    reconcile,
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
          onReview: () => { getController().reread(); },
          onClose: close,
        }
      : null,
  };
}
