import { useId, useState } from 'react';
import { ModalFrame } from '../../components/index.js';
import { CancelOrderDialog } from './CancelOrderDialog.jsx';
import { CancelResultPanel } from './CancelResultPanel.jsx';

/**
 * The dialogs of "Batalkan order" on the order page: the confirmation (CancelOrderDialog, its own modal), then the result in a ModalFrame named by its heading. Closing an attempt whose outcome is not known yet only hides it;
 * the page then offers to see its status again (useOrderCancel).
 *
 * @param {object} props
 * @param {ReturnType<import('./useOrderCancel.js').useOrderCancel>} props.cancel
 * @param {string} props.label the symbol of the order ("BBCA"), for "Kembali ke …"
 * @param {number | null} [props.lotSize]
 * @param {string} [props.returnFocusId] where the focus goes when the control that opened the dialog is gone (the order's heading)
 * @param {() => void} props.onOpenOrders "Buka Daftar order"
 */
export function OrderCancelDialogs({ cancel, label, lotSize = null, returnFocusId, onOpenOrders }) {
  const titleId = useId();
  const now = cancel.dialog ? 'dialog' : cancel.result ? 'result' : null;
  const [shown, setShown] = useState({ now: null, before: null });
  if (shown.now !== now) setShown({ now, before: shown.now });

  if (cancel.dialog) return <CancelOrderDialog draft={cancel.dialog.draft} lotSize={lotSize} onConfirm={cancel.dialog.onConfirm} onBack={cancel.dialog.onBack} entrance={shown.before !== 'result'} />;
  if (!cancel.result) return null;
  const { result } = cancel;
  return (
    <ModalFrame labelledBy={titleId} returnFocusId={returnFocusId} entrance={shown.before !== 'dialog'} onClose={result.onClose}>
      <CancelResultPanel
        titleId={titleId}
        cancellation={result.state}
        canRetry={result.canRetry}
        label={label}
        lotSize={lotSize}
        onRecover={result.onRecover}
        onRetry={result.onRetry}
        onReview={result.onReview}
        onClose={result.onClose}
        onOpenOrders={() => { result.onClose(); onOpenOrders(); }}
      />
    </ModalFrame>
  );
}
