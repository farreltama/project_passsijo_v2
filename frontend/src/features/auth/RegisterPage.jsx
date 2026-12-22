import { Fragment } from 'react';
import { useLanguage, useT } from '../../i18n/index.js';
import { AuthBadge, AuthIllustration } from './AuthArt.jsx';
import { AUTH_MESSAGES } from './messages.js';
import { RegisterForm } from './RegisterForm.jsx';
import { registerCopy } from './registerModel.js';

const LEGAL_LINKS = Object.freeze({ terms: '/terms', privacy: '/privacy' }); // {terms} and {privacy} of register.consentNote

/**
 * The consent note with its two links: plain links opened in a new tab, so what was typed in the form stays (this screen imports no router). The pages hold no legal text until an approved
 * one exists (D-04), and the note says registering records no consent (D-03): the links are for reading, never for agreeing.
 */
function ConsentNote({ text, t }) {
  return text.split(/(\{terms\}|\{privacy\})/).map((part, index) => {
    const name = part.slice(1, -1);
    if (!Object.hasOwn(LEGAL_LINKS, name)) return <Fragment key={index}>{part}</Fragment>;
    return (
      <a key={index} href={LEGAL_LINKS[name]} target="_blank" rel="noopener noreferrer" className="focus-ring rounded-sm font-bold text-primary-ink underline underline-offset-2">
        {t(`register.${name}`)}
        <span className="sr-only"> {t('register.newTab')}</span>
      </a>
    );
  });
}

/**
 * Registration screen (prototype s8 "Daftar"; Batch 18b): the same illustration as the sign-in page on the left (large screens), the "Buat akun" card on
 * the right. It only lays the page out; the form does the work. Not from s8, on purpose: the display name and the terms checkbox (see RegisterForm).
 *
 * @param {object} props
 * @param {Parameters<typeof RegisterForm>[0]['onSubmit']} props.onSubmit
 * @param {Parameters<typeof RegisterForm>[0]['onRegistered']} props.onRegistered
 * @param {Parameters<typeof RegisterForm>[0]['onGoToLogin']} props.onGoToLogin
 */
export function RegisterPage({ onSubmit, onRegistered, onGoToLogin }) {
  const t = useT(AUTH_MESSAGES);
  const copy = registerCopy(useLanguage());
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,478fr)] lg:gap-16">
      <AuthIllustration />

      <section aria-labelledby="judul-daftar" className="mo-enter mx-auto w-full max-w-[478px] rounded-[40px] border border-line bg-panel p-6 sm:p-10 lg:mx-0 lg:flex lg:flex-col lg:justify-center">
        <AuthBadge />
        <h1 id="judul-daftar" className="mt-6 text-section text-ink">{copy.title}</h1>
        <p className="mt-1 text-body text-ink-2">{copy.intro}</p>
        <RegisterForm onSubmit={onSubmit} onRegistered={onRegistered} onGoToLogin={onGoToLogin} />

        <p className="mt-6 border-t border-line pt-6 text-label text-ink-2">
          <ConsentNote text={copy.consentNote} t={t} />
        </p>
      </section>
    </div>
  );
}
