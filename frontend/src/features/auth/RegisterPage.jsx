import { useLanguage } from '../../i18n/index.js';
import { AuthIllustration } from './AuthArt.jsx';
import { RegisterForm } from './RegisterForm.jsx';
import { registerCopy } from './registerModel.js';

/**
 * Registration screen (prototype s8 "Daftar"; Batch 18b): the same illustration as the sign-in page on the left (large screens), the "Buat akun" card on
 * the right. It only lays the page out; the form does the work (including the agreement tick and its links). Not from s8, on purpose: the display name.
 *
 * @param {object} props
 * @param {Parameters<typeof RegisterForm>[0]['onSubmit']} props.onSubmit
 * @param {Parameters<typeof RegisterForm>[0]['onRegistered']} props.onRegistered
 * @param {Parameters<typeof RegisterForm>[0]['onGoToLogin']} props.onGoToLogin
 */
export function RegisterPage({ onSubmit, onRegistered, onGoToLogin }) {
  const copy = registerCopy(useLanguage());
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,478fr)] lg:gap-16">
      <AuthIllustration />

      <section aria-labelledby="judul-daftar" className="mo-enter mx-auto w-full max-w-[478px] rounded-[40px] border border-line bg-panel p-6 sm:p-10 lg:mx-0 lg:flex lg:flex-col lg:justify-center">
        <h1 id="judul-daftar" className="text-section text-ink">{copy.title}</h1>
        <p className="mt-1 text-body text-ink-2">{copy.intro}</p>
        <RegisterForm onSubmit={onSubmit} onRegistered={onRegistered} onGoToLogin={onGoToLogin} />
      </section>
    </div>
  );
}
