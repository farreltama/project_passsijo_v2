import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { LoginPage } from '../../features/auth/LoginPage.jsx';
import { submitCredentials } from '../../features/auth/authActions.js';
import { readRegistrationHandoff } from '../../features/auth/registrationHandoff.js';
import { useLanguage } from '../../i18n/index.js';
import { verifyDevicePathFor } from '../routePolicy.js';
import { SignedInRedirect } from './SignedInRedirect.jsx';
import { useExitNotice } from './useExitNotice.js';

/**
 * Route element of /login (Batch 8e-3): the screen with the service behind it. After a verified session the store becomes
 * `authenticated` and SignedInRedirect moves the user; after "a code was e-mailed" (the store holds the challenge) this goes to the code screen.
 */
const ForgotLink = ({ to, className, children }) => <Link to={to} className={className}>{children}</Link>;

export function LoginRoute() {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  const exitNotice = useExitNotice();
  // Batch 18b: arriving from /register. Read once (the user name and a notice, never a password) and cleared from the history entry, so a reload does not repeat it.
  // the history state is kept as it came; its notice is worded in the language of the moment
  const [arrival] = useState(() => state);
  const language = useLanguage();
  const handoff = useMemo(() => readRegistrationHandoff(arrival, language), [arrival, language]);
  useEffect(() => {
    if (readRegistrationHandoff(arrival) !== null) navigate({ pathname, search }, { replace: true, state: null });
  }, [arrival, navigate, pathname, search]);
  const notice = exitNotice ?? handoff?.notice ?? null;

  const onSubmit = useCallback(async ({ username, password, signal }) => {
    const outcome = await submitCredentials({ username, password, signal });
    if (!signal.aborted && outcome.kind === 'verificationRequired') navigate(verifyDevicePathFor(search), { replace: true });
  }, [navigate, search]);

  return (
    <SignedInRedirect>
      <LoginPage onSubmit={onSubmit} notice={notice} initialUsername={handoff?.username ?? ''} ForgotLink={ForgotLink} />
    </SignedInRedirect>
  );
}
