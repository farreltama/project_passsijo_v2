import { useT } from '../../i18n/index.js';
import { AuthIllustration } from './AuthArt.jsx';
import { AUTH_MESSAGES } from './messages.js';

/** A plain link, for when no router link is given (tests, a page drawn on its own). */
function PlainLink({ to, className, children }) {
  return <a href={to} className={className}>{children}</a>;
}

const PRIMARY = 'mo-control mo-tint focus-ring inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-action px-5 text-body font-bold text-on-bright hover:bg-action-hover';
const SECONDARY = 'mo-control mo-tint focus-ring inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-ink-3 bg-panel px-5 text-body font-bold text-ink hover:bg-bg';

/**
 * "Lupa kata sandi?" (/forgot-password). The contract has NO password reset (no endpoint sends a reset link or code), so this page says so plainly and offers what the customer can do now: try again, ask Help from a device
 * that is still signed in, or start again with a new account (a BIONS account holds only virtual money). It sends nothing and asks for nothing: no field takes an email address that nothing would use.
 *
 * @param {{ Link?: (props: { to: string, className?: string, children: React.ReactNode }) => React.ReactNode }} props the router's link, from the route
 */
export function ForgotPasswordPage({ Link = PlainLink }) {
  const t = useT(AUTH_MESSAGES);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-stretch gap-8 lg:grid-cols-[minmax(0,736fr)_minmax(0,478fr)] lg:gap-16">
      <AuthIllustration />

      <section aria-labelledby="judul-lupa" className="mo-enter mx-auto w-full max-w-[478px] rounded-[40px] border border-line bg-panel p-6 sm:p-10 lg:mx-0 lg:flex lg:flex-col lg:justify-center">
        <h1 id="judul-lupa" className="text-section text-ink">{t('forgot.title')}</h1>
        <p className="mt-1 text-body text-ink-2">{t('forgot.intro')}</p>

        <ol className="mt-6 flex flex-col gap-4">
          {['retry', 'device', 'new'].map((step, index) => (
            <li key={step} className="flex gap-3">
              <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-primary-soft text-label font-bold text-primary-ink">{index + 1}</span>
              <div className="min-w-0">
                <p className="text-body font-bold text-ink">{t(`forgot.${step}.title`)}</p>
                <p className="text-label text-ink-2">{t(`forgot.${step}.text`)}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-col gap-3">
          <Link to="/login" className={PRIMARY}>{t('forgot.back')}</Link>
          <Link to="/register" className={SECONDARY}>{t('forgot.register')}</Link>
        </div>
      </section>
    </div>
  );
}
