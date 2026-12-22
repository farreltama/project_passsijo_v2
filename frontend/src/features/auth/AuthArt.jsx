import { useT } from '../../i18n/index.js';
import { AUTH_MESSAGES } from './messages.js';

const BASE = import.meta.env.BASE_URL;

/**
 * The pictures the sign-in and registration pages share (atoms of this feature), kept in one place so both pages always show the same ones.
 * Pictures only: they read no address and decide nothing.
 */

/** The left panel on large screens: the illustration with the headline and the three things BIONS offers drawn in. Its alt text says all of that. */
export function AuthIllustration() {
  const t = useT(AUTH_MESSAGES);
  return (
    <div className="hidden lg:block lg:min-h-0">
      <img src={`${BASE}assets/illustrations/masuk-panel.webp`} width={1200} height={1161} alt={t('login.heroAlt')} loading="lazy" className="block h-full w-full rounded-[40px] object-cover" />
    </div>
  );
}

/** The small candlestick badge at the top of the card. Decoration: it has no alt text. */
export function AuthBadge() {
  return (
    <span className="flex size-[52px] items-center justify-center rounded-md bg-pillar-invest">
      <img src={`${BASE}assets/illustrations/candlestick-kecil.webp`} width={160} height={114} alt="" className="h-auto w-8" />
    </span>
  );
}
