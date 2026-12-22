import { useRef, useState } from 'react';
import { Button, FormField, InlineNotice, TextInput } from '../../components/index.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { AUTH_MESSAGES } from './messages.js';
import { PasswordField } from './PasswordField.jsx';
import { describeFormProblems, registerCopy } from './registerModel.js';
import { useRegister } from './useRegister.js';

const NOTICE_TONE = { uncertain: 'uncertain', fields: 'error', rateLimited: 'error', failed: 'error' };

/**
 * The registration form (organism, Batch 18b; prototype s8 "Buat akun", as far as the contract supports it): username, email and password.
 * Not here, on purpose: a display name (the contract has none, D-01) and any consent checkbox or legal text (D-03, D-04: registering records no consent).
 * The note that says so, with the links to the terms and privacy pages, is at the foot of the card (RegisterPage).
 *
 * What it does: checks the three fields on submit (utils/registerContract.js; nothing is trimmed, lower-cased or changed), asks `onSubmit` to send ONE
 * request (useRegister), shows the server's refusals next to the field they are about, and on success clears the password and calls `onRegistered`.
 * After an answer of uncertain meaning it clears the password too, offers "Buka halaman masuk" first and keeps "Coba buat akun lagi" as the quieter second choice.
 * It never signs in, stores or logs the password, or puts it in an address.
 *
 * @param {object} props
 * @param {(input: { username: string, email: string, password: string, signal: AbortSignal }) => Promise<{ user: object }>} props.onSubmit
 * @param {(result: { username: string }) => void} props.onRegistered the account exists: the parent moves on (to the sign-in page)
 * @param {(result: { username: string | null }) => void} props.onGoToLogin the user chose to sign in without (or after an uncertain) registration
 */
export function RegisterForm({ onSubmit, onRegistered, onGoToLogin }) {
  const [username, setUsername] = useState('');
  const t = useT(AUTH_MESSAGES);
  const language = useLanguage();
  const copy = registerCopy(language);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const usernameRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const { submitting, status, failure, submit, clearFailure } = useRegister({ onSubmit });

  function edit(setter, field) {
    return (event) => {
      setter(event.target.value);
      if (fieldErrors[field]) setFieldErrors((current) => ({ ...current, [field]: undefined }));
      if (failure && failure.kind !== 'rateLimited' && failure.kind !== 'uncertain') clearFailure(); // a wait and an uncertain outcome stay true until the next request
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const refs = { username: usernameRef, email: emailRef, password: passwordRef };
    if (submitting || status === 'created') return;
    const problems = describeFormProblems({ username, email, password }, language);
    setFieldErrors(problems);
    const first = ['username', 'email', 'password'].find((field) => problems[field]);
    if (first) {
      refs[first].current?.focus();
      return;
    }
    const result = await submit({ username, email, password });
    if (result.ok) {
      setPassword('');
      onRegistered({ username });
      return;
    }
    if (result.ignored || result.failure.kind === 'aborted') return;
    if (result.failure.kind === 'uncertain') setPassword('');
    setFieldErrors(result.failure.fieldErrors);
    const firstServer = ['username', 'email', 'password'].find((field) => result.failure.fieldErrors[field]);
    if (firstServer) refs[firstServer].current?.focus();
  }

  const uncertain = failure?.kind === 'uncertain';
  // A refusal that names its field is said at the field (and announced there): a second notice above would only repeat it.
  const fieldsOnly = failure?.kind === 'fields' && Object.keys(failure.fieldErrors).length > 0;
  const busy = submitting || status === 'created';
  const statusText = status === 'created'
    ? t('register.created')
    : submitting
      ? t('register.creating')
      : copy.afterNote;

  return (
    <form noValidate onSubmit={handleSubmit} aria-busy={busy ? 'true' : undefined} className="mt-4 flex flex-col gap-5">
      {failure && !fieldsOnly ? (
        <InlineNotice
          tone={NOTICE_TONE[failure.kind] ?? 'error'}
          action={uncertain ? { label: t('register.openLogin'), onClick: () => onGoToLogin({ username: username === '' ? null : username }) } : undefined}
        >
          {failure.message}
        </InlineNotice>
      ) : null}

      <FormField label={t('register.username')} required error={fieldErrors.username} hint={copy.usernameHint}>
        {(control) => (
          <TextInput
            {...control}
            ref={usernameRef}
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={username}
            onChange={edit(setUsername, 'username')}
          />
        )}
      </FormField>

      <FormField label={t('register.email')} required error={fieldErrors.email} hint={copy.emailHint}>
        {(control) => (
          <TextInput
            {...control}
            ref={emailRef}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder={t('register.emailExample')}
            value={email}
            onChange={edit(setEmail, 'email')}
          />
        )}
      </FormField>

      <PasswordField label={t('register.password')} value={password} onChange={edit(setPassword, 'password')} error={fieldErrors.password} hint={copy.passwordHint} inputRef={passwordRef} />

      <Button type="submit" fullWidth variant={uncertain ? 'secondary' : 'primary'} loading={submitting} loadingLabel={t('register.making')} disabled={status === 'created'}>
        {t(uncertain ? 'register.retry' : 'register.submit')}
      </Button>
      <p aria-live="polite" className="-mt-2 text-label text-ink-2">{statusText}</p>
    </form>
  );
}
