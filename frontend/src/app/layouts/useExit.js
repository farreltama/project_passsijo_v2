import { useCallback, useRef, useState } from 'react';
import { performExit } from '../../features/auth/authActions.js';
import { describeExit } from '../../features/auth/exitFeedback.js';
import { useLanguage } from '../../i18n/index.js';

/**
 * The state of the "Keluar" button (customer account menu and staff sidebar). It asks the sign-out service and shows what the
 * RESULT says; it changes no store and navigates nowhere: when the local session ends, the route guard unmounts the private
 * layout and takes the user to /login, where the store's notice is shown. A second press while one is running does nothing
 * (and the service shares one flight per session anyway). No abort signal is passed: leaving the screen must not cancel an exit the user asked for.
 * The result is kept, not its words: they are read in the language chosen when they are shown.
 */
export function useExit() {
  const language = useLanguage();
  const [state, setState] = useState({ pending: false, outcome: undefined }); // undefined: nothing to say
  const running = useRef(false);

  const exit = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    setState({ pending: true, outcome: undefined });
    let outcome = null;
    try {
      outcome = await performExit();
    } catch {
      outcome = null; // the service does not reject; this is a safety net, never a success
    } finally {
      running.current = false;
      setState({ pending: false, outcome });
    }
  }, []);

  const clear = useCallback(() => setState((current) => (current.outcome === undefined ? current : { ...current, outcome: undefined })), []);

  const message = state.outcome === undefined ? null : describeExit(state.outcome, language).message;
  return { pending: state.pending, message, exit, clear };
}
