import { useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { ChoiceGroup, SimulationBanner } from '../../components/index.js';
import { leaveVerification } from '../../features/auth/authActions.js';
import { LANGUAGES, useT } from '../../i18n/index.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { usePreferencesStore } from '../../stores/usePreferencesStore.js';
import { useRouteFocus } from '../useRouteFocus.js';
import { BrandLogo } from './BrandLogo.jsx';
import { SHELL_MESSAGES } from './messages.js';
import { useExit } from './useExit.js';

/** The sign-in pages: a plain, finished look, with neither the practice strip nor (in the demo build) the demo notice above the header. */
const AUTH_SCREENS = new Set(['/login', '/register', '/verify-device', '/forgot-password', '/terms', '/privacy']);

const PILL = 'mo-tint focus-ring inline-flex min-h-11 items-center rounded-pill border border-ink px-5 font-bold text-ink hover:bg-bg';

/**
 * Layout of the pages a visitor sees before signing in (landing, sign in, register, verify device).
 * Prototype "Masuk": logo, "Belum punya akun? Daftar", the simulation strip (variant "public"), content, disclaimer.
 * The landing page offers both ways in: "Masuk" and "Daftar".
 * Indonesian only: there is no language switch.
 */
export function PublicLayout() {
  const { pathname } = useLocation();
  const t = useT(SHELL_MESSAGES);
  const language = usePreferencesStore((state) => state.language);
  const setPreferences = usePreferencesStore((state) => state.setPreferences);
  const mainRef = useRouteFocus();
  const onLanding = pathname === '/';
  const onRegister = pathname === '/register';
  const onVerify = pathname === '/verify-device';
  // Batch 18c: /onboarding is a signed-in page in this layout (prototype s9: "Masuk sebagai ... Keluar"). "Keluar" is the same sign-out service as the account menu (useExit): no new lifecycle.
  const onOnboarding = pathname === '/onboarding';
  const who = useAuthStore((state) => (onOnboarding && state.status === 'authenticated' ? state.user?.email ?? state.user?.username ?? null : null));
  const exit = useExit();
  const authScreen = AUTH_SCREENS.has(pathname);

  // A plain mark on <html> for code outside React: the demo notice (mocks/demoBanner.js) hides itself on these pages. Nothing here knows of the demo.
  useEffect(() => {
    if (!authScreen) return undefined;
    document.documentElement.dataset.screen = 'sign-in';
    return () => { delete document.documentElement.dataset.screen; };
  }, [authScreen]);

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <a href="#konten-utama" className="focus-ring sr-only rounded-sm bg-panel px-4 py-2 font-bold focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50">
        {t('skip')}
      </a>
      <header className="bg-panel">
        <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 md:px-6 xl:px-20">
          <Link to="/" aria-label={t('public.home')} className="focus-ring inline-flex min-h-11 items-center rounded-sm">
            <BrandLogo />
          </Link>
          <div className="flex flex-wrap items-center gap-3">
          <ChoiceGroup
            hideLegend
            legend={t('language')}
            value={language}
            onChange={(value) => setPreferences({ language: value })}
            options={LANGUAGES.map((value) => ({ value, label: value.toUpperCase(), lang: value }))}
            className="w-28"
          />
          <nav aria-label={t('public.account')} className="flex flex-wrap items-center gap-3 text-body text-ink-2">
            {onOnboarding ? (
              <>
                {who ? <span className="max-w-[60vw] truncate" title={who}>{t('public.signedInAs', { who })}</span> : null}
                <button type="button" onClick={exit.exit} disabled={exit.pending} className={PILL}>
                  {exit.pending ? t('public.exiting') : t('public.exit')}
                </button>
              </>
            ) : onVerify ? (
              <>
                <span className="hidden sm:inline">{t('public.notYou')}</span>
                <Link to="/login" onClick={leaveVerification} className={PILL}>
                  {t('public.switch')}
                </Link>
              </>
            ) : onLanding ? (
              <>
                <Link to="/register" className={PILL}>
                  {t('public.register')}
                </Link>
                <Link to="/login" className={PILL}>
                  {t('public.login')}
                </Link>
              </>
            ) : onRegister ? (
              <>
                <span>{t('public.haveAccount')}</span>
                <Link to="/login" className={PILL}>
                  {t('public.login')}
                </Link>
              </>
            ) : (
              <>
                <span className="hidden sm:inline">{t('public.noAccount')}</span>
                <Link to="/register" className={PILL}>
                  {t('public.register')}
                </Link>
              </>
            )}
          </nav>
          </div>
        </div>
      </header>
      {exit.message ? <p role="alert" className="mx-auto w-full max-w-[1440px] px-4 pt-3 text-label text-loss md:px-6 xl:px-20">{exit.message}</p> : null}
      {authScreen ? null : <SimulationBanner variant="public" />}
      <main id="konten-utama" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 focus:outline-none md:px-6 xl:px-20">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <p className="mx-auto w-full max-w-[1440px] px-4 py-6 text-label text-ink-2 md:px-6 xl:px-20">{t('public.disclaimer')}</p>
      </footer>
    </div>
  );
}
