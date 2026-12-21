import { useLanguage, useT } from '../../i18n/index.js';
import { AUTH_MESSAGES } from './messages.js';
import { RegisterForm } from './RegisterForm.jsx';
import { registerCopy } from './registerModel.js';

const BENEFITS = Object.freeze([1, 2, 3]); // register.benefit.<n>.title and .text of messages.js

/**
 * Registration screen (prototype s8 "Daftar"; Batch 18b): the headline and what BIONS offers on the left (large screens), the "Buat akun" card on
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
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,478fr)] lg:gap-16">
      <div className="hidden lg:block">
        <p className="text-display text-ink">{t('register.hero')}</p>
        <p className="mt-4 text-body text-ink-2">{t('register.heroText')}</p>
        <ul className="mt-8 flex flex-col gap-5">
          {BENEFITS.map((n) => (
            <li key={n}>
              <p className="text-sub text-ink">{t(`register.benefit.${n}.title`)}</p>
              <p className="text-body text-ink-2">{t(`register.benefit.${n}.text`)}</p>
            </li>
          ))}
        </ul>
      </div>

      <section aria-labelledby="judul-daftar" className="mo-enter mx-auto w-full max-w-[478px] rounded-[40px] border border-line bg-panel p-6 sm:p-10 lg:mx-0">
        <h1 id="judul-daftar" className="text-section text-ink">{copy.title}</h1>
        <p className="mt-1 text-body text-ink-2">{copy.intro}</p>
        <RegisterForm onSubmit={onSubmit} onRegistered={onRegistered} onGoToLogin={onGoToLogin} />
      </section>
    </div>
  );
}
