import { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/index.js';
import { getTransferApi, isTransfersEnabled } from '../../services/orderTransport.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { newIdempotencyKey } from '../../utils/idempotencyKey.js';
import { formatIDR } from '../../utils/money.js';
import { buildTransferRequest, transferFingerprintOf } from '../../utils/transferContract.js';
import { describeTransferFailure } from './fundingModel.js';
import { translate } from '../../i18n/translate.js';
import { FUNDING_MESSAGES } from './messages.js';

/**
 * Sends ONE virtual top-up or withdrawal at a time (POST /accounts/{id}/transfers through the guarded transport of orderTransport.js; switched by VITE_ENABLE_TRANSFERS).
 *
 * THE KEY: every new intent gets a new Idempotency-Key. When the answer of an attempt was lost (`uncertain`), the key is KEPT for that intent: sending the same account, run, direction and amount again replays the
 * server's first answer instead of moving the money twice. Any definite answer (201 or a refusal) forgets it. The attempt belongs to the authentication generation it started under; the transport sends nothing for an older one.
 *
 * After every answer `onSettled` is called, so the page reads the balance and the history again (a refused transfer is listed as FAILED by the server).
 *
 * @param {{ onSettled?: () => void }} [options]
 */
export function useTransfer({ onSettled } = {}) {
  const language = useLanguage();
  const enabled = isTransfersEnabled();
  const [state, setState] = useState({ status: 'idle', notice: null });
  const pendingKey = useRef(null); // { fingerprint, key } of an intent whose answer was lost
  const busy = useRef(false);
  const alive = useRef(true);
  const settled = useRef(onSettled);

  useEffect(() => {
    settled.current = onSettled;
  }, [onSettled]);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const send = useCallback(async (input) => {
    if (!enabled || busy.current) return { ok: false };
    const built = buildTransferRequest(input);
    if (!built.ok) return { ok: false };
    const { request } = built;
    const fingerprint = transferFingerprintOf(request);
    const key = pendingKey.current?.fingerprint === fingerprint ? pendingKey.current.key : newIdempotencyKey();
    pendingKey.current = { fingerprint, key };
    busy.current = true;
    setState({ status: 'sending', notice: null });
    const say = (name, values) => translate(FUNDING_MESSAGES, language, name, values);
    try {
      const { transfer } = await getTransferApi().createTransfer({ request, idempotencyKey: key, generation: useAuthStore.getState().generation });
      pendingKey.current = null;
      if (alive.current) setState({ status: 'done', notice: { tone: 'success', text: say(`done.${transfer.direction}`, { amount: formatIDR(transfer.amount) }) } });
      return { ok: true };
    } catch (error) {
      const failure = describeTransferFailure(error, language);
      if (!failure.uncertain) pendingKey.current = null;
      if (alive.current) setState({ status: failure.uncertain ? 'uncertain' : 'failed', notice: { tone: failure.tone, text: failure.text, requestId: failure.requestId }, retry: failure.uncertain ? input : null });
      return { ok: false };
    } finally {
      busy.current = false;
      if (alive.current) settled.current?.();
    }
  }, [enabled, language]);

  const clear = useCallback(() => setState((now) => (now.status === 'sending' ? now : { status: 'idle', notice: null })), []);

  return { enabled, status: state.status, notice: state.notice, retryInput: state.retry ?? null, send, clear };
}
