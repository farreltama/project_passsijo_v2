import { useId, useState } from 'react';
import { ModalFrame } from '../../components/index.js';
import { NewRunDialog } from './NewRunDialog.jsx';
import { NewRunResultPanel } from './NewRunResultPanel.jsx';

/**
 * The dialogs of "Mulai run baru" on the Portfolio page: the confirmation (NewRunDialog, its own modal), then the result in a ModalFrame named by its heading. Closing an attempt whose outcome is not known yet only hides it;
 * the page then offers to see its status again (useNewRun). Closing a CREATED result moves the workspace to the new run when that move is verified.
 *
 * @param {object} props
 * @param {ReturnType<import('./useNewRun.js').useNewRun>} props.newRun
 * @param {string} [props.returnFocusId] where the focus goes when the control that opened the dialog is gone
 * @param {() => void} props.onOpenOrders "Lihat order terbuka" (a refusal because of open orders)
 */
export function NewRunDialogs({ newRun, returnFocusId, onOpenOrders }) {
  const titleId = useId();
  const now = newRun.dialog ? 'dialog' : newRun.result ? 'result' : null;
  const [shown, setShown] = useState({ now: null, before: null });
  if (shown.now !== now) setShown({ now, before: shown.now });

  if (newRun.dialog) return <NewRunDialog draft={newRun.dialog.draft} nameOf={newRun.nameOf} onConfirm={newRun.dialog.onConfirm} onBack={newRun.dialog.onBack} entrance={shown.before !== 'result'} />;
  if (!newRun.result) return null;
  const { result } = newRun;
  return (
    <ModalFrame labelledBy={titleId} returnFocusId={returnFocusId} entrance={shown.before !== 'dialog'} onClose={result.onClose}>
      <NewRunResultPanel
        titleId={titleId}
        runState={result.state}
        nameOf={newRun.nameOf}
        canRetry={result.canRetry}
        onRecover={result.onRecover}
        onRetry={result.onRetry}
        onClose={result.onClose}
        onOpenOrders={() => { result.onClose(); onOpenOrders(); }}
      />
    </ModalFrame>
  );
}
