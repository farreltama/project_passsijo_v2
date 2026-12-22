import { useEffect, useRef, useState } from 'react';
import { Button, FormField, TextInput } from '../../components/index.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { translate } from '../../i18n/translate.js';
import { describeAuthError } from '../../services/authErrors.js';
import { formatTime } from '../../utils/dates.js';
import { AuthIllustration } from './AuthArt.jsx';
import { AUTH_MESSAGES } from './messages.js';

const FIELD_MAX = 200; // the same limit as services/authApi.js

const NOTICE_STYLES = {
  error: 'bg-loss-soft text-loss font-bold',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-primary-soft text-primary-ink',
};

function Notice({ tone, children }) {
  return (
    <p role={tone === 'info' ? 'status' : 'alert'} className={`rounded-md px-4 py-3 text-body ${NOTICE_STYLES[tone]}`}>
      {children}
    </p>
  );
}

/** What the user sees for a failed sign-in attempt. The server's own text is never shown (authErrors.js). */
function presentFailure(error, now, language) {
  const info = describeAuthError(error, language);
  if (info.kind === 'aborted' || info.message === null) return null;
  const rateLimited = info.kind === 'tooManyRequests';
  const seconds = Number.isInteger(info.retryAfterSeconds) && info.retryAfterSeconds > 0 ? info.retryAfterSeconds : null;
  const retryAt = rateLimited && seconds !== null ? now + seconds * 1000 : null;
  let message = info.message;
  if (rateLimited) {
    message = retryAt === null
      ? translate(AUTH_MESSAGES, language, 'login.tooMany')
      : translate(AUTH_MESSAGES, language, 'login.tooManyUntil', { time: formatTime(new Date(retryAt).toISOString(), { language }).replace(' WIB', '') });
  }
  return {
    tone: rateLimited ? 'warning' : 'error',
    message,
    // The prototype marks the password box when the credentials are refused.
    passwordInvalid: info.kind === 'invalidCredentials',
    retryAt,
    requestId: info.requestId,
  };
}

/** A plain link, for when no router link is given (tests, the page drawn on its own). */
function PlainLink({ to, className, children }) {
  return <a href={to} className={className}>{children}</a>;
}

/**
 * Sign-in screen (prototype "Masuk"; Batch 8e-1: the screen and its local form behaviour).
 *
 * It does not sign anybody in by itself. The page asks its parent to do the work through `onSubmit`; Batch 8e-2 will pass the
 * handler that calls the authentication service and updates the store. Without `onSubmit` (the state of the app in 8e-1) a valid
 * form shows a neutral notice, creates no session and sends no request.
 *
 * @param {object} props
 * @param {{ tone: 'info' | 'warning', title: string, detail?: string } | null} [props.notice] what happened before this screen (prototype s33: "Anda sudah keluar"); application copy only
 * @param {string} [props.initialUsername] a user name to start with (Batch 18b: the one just registered; never a password)
 * @param {(credentials: { username: string, password: string, signal: AbortSignal }) => Promise<unknown>} [props.onSubmit]
 *   rejects with the AppError of the failed attempt; resolves when the parent took over (for example by navigating away)
 * @param {(props: { to: string, className?: string, children: React.ReactNode }) => React.ReactNode} [props.ForgotLink] the router's link to "Lupa kata sandi?", from the route (a plain link without it)
 */
export function LoginPage({ onSubmit, notice = null, initialUsername = '', ForgotLink = PlainLink }) {
  const t = useT(AUTH_MESSAGES);
  const language = useLanguage();
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [failure, setFailure] = useState(null);
  const [unconnected, setUnconnected] = useState(false);
  const [pending, setPending] = useState(false);
  const usernameRef = useRef(null);
  const passwordRef = useRef(null);
  const inFlight = useRef(false);
  const controller = useRef(null);

  useEffect(() => () => controller.current?.abort(), []);

  // Set when the attempt is refused with a wait time. The clock is read only inside event handlers (a render stays pure).
  const rateLimited = failure?.retryAt != null;

  function edit(setter, field) {
    return (event) => {
      setter(event.target.value);
      if (fieldErrors[field]) setFieldErrors((current) => ({ ...current, [field]: undefined }));
      // An edit lifts a finished wait; an unfinished wait stays until its time is over (no timers: the next edit re-checks).
      if (failure && (failure.retryAt === null || Date.now() >= failure.retryAt)) setFailure(null);
      if (unconnected) setUnconnected(false);
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (inFlight.current || rateLimited) return;

    const errors = {};
    if (username.trim() === '') errors.username = t('login.usernameRequired');
    if (password === '') errors.password = t('login.passwordRequired');
    setFieldErrors(errors);
    if (errors.username || errors.password) {
      setFailure(null);
      setUnconnected(false);
      (errors.username ? usernameRef : passwordRef).current?.focus();
      return;
    }

    setFailure(null);
    if (typeof onSubmit !== 'function') {
      setPassword('');
      setUnconnected(true);
      return;
    }

    inFlight.current = true;
    setPending(true);
    controller.current = new AbortController();
    const { signal } = controller.current;
    try {
      await onSubmit({ username, password, signal });
    } catch (error) {
      if (!signal.aborted) {
        const shown = presentFailure(error, Date.now(), language);
        setFailure(shown);
        if (shown?.passwordInvalid) passwordRef.current?.focus();
      }
    } finally {
      inFlight.current = false;
      if (!signal.aborted) setPending(false);
    }
  }

  // Quiet unless something is happening: the code step after a new device explains itself.
  let status = '';
  if (pending) status = t('login.pending');
  else if (rateLimited) status = t('login.waiting');

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,478fr)] lg:gap-16">
      <AuthIllustration />

      <section aria-labelledby="judul-masuk" className="mo-enter mx-auto w-full max-w-[478px] rounded-[40px] border border-line bg-panel p-6 sm:p-10 lg:mx-0 lg:flex lg:flex-col lg:justify-center">
        <h1 id="judul-masuk" className="text-section text-ink">{t('login.title')}</h1>
        <p className="mt-1 text-body text-ink-2">{t('login.intro')}</p>

        <form noValidate onSubmit={handleSubmit} aria-busy={pending ? 'true' : undefined} className="mt-6 flex flex-col gap-5">
          {notice ? (
            <div role="status" className={`rounded-md px-4 py-3 text-body ${NOTICE_STYLES[notice.tone] ?? NOTICE_STYLES.info}`}>
              <p>{notice.title}</p>
              {notice.detail ? <p>{notice.detail}</p> : null}
            </div>
          ) : null}
          {failure ? <Notice tone={failure.tone}>{failure.message}</Notice> : null}
          {unconnected ? <Notice tone="info">{t('login.unconnected')}</Notice> : null}

          <FormField label={t('login.username')} required error={fieldErrors.username}>
            {(control) => (
              <TextInput
                {...control}
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                maxLength={FIELD_MAX}
                value={username}
                onChange={edit(setUsername, 'username')}
                ref={usernameRef}
              />
            )}
          </FormField>

          <FormField label={t('login.password')} required error={fieldErrors.password}>
            {(control) => (
              <TextInput
                {...control}
                invalid={control.invalid || Boolean(failure?.passwordInvalid)}
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={FIELD_MAX}
                value={password}
                onChange={edit(setPassword, 'password')}
                ref={passwordRef}
                endAdornment={(
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={t(showPassword ? 'login.hidePassword' : 'login.showPassword')}
                    onClick={() => setShowPassword((value) => !value)}
                    className="focus-ring min-h-11 rounded-sm px-1 text-body text-primary-ink"
                  >
                    {t(showPassword ? 'login.hide' : 'login.show')}
                  </button>
                )}
              />
            )}
          </FormField>

          {/* off until both fields are filled (and during a wait); the checks in handleSubmit stay as a second line */}
          <Button type="submit" fullWidth loading={pending} loadingLabel={t('checking')} disabled={rateLimited || username.trim() === '' || password === ''}>
            {t('login.submit')}
          </Button>
          <p aria-live="polite" className="-mt-3 text-label text-ink-2 empty:hidden">{status}</p>
        </form>

        <p className="mt-6 text-center">
          <ForgotLink to="/forgot-password" className="focus-ring inline-flex min-h-11 items-center rounded-sm px-1 text-label font-bold text-ink underline">{t('login.forgot')}</ForgotLink>
        </p>
      </section>
    </div>
  );
}
