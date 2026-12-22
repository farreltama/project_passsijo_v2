import { useT } from '../../i18n/index.js';
import { AUTH_MESSAGES } from './messages.js';

const BASE = import.meta.env.BASE_URL;

/**
 * The picture the sign-in and registration pages share (an atom of this feature), kept in one place so both pages always show the same one.
 * Pictures only: they read no address and decide nothing.
 */

/**
 * The left panel on large screens: the illustration with the headline and the three things BIONS offers drawn in. Its alt text says all of that.
 * It keeps its own proportions and sits at the top of its column, whatever the height of the card beside it: never stretched or cropped, so it is the
 * same picture, at the same size and place, on both pages.
 */
export function AuthIllustration() {
  const t = useT(AUTH_MESSAGES);
  return (
    <div className="hidden lg:block lg:self-start">
      <img src={`${BASE}assets/illustrations/masuk-panel.webp`} width={1200} height={1161} alt={t('login.heroAlt')} loading="lazy" className="block aspect-[1200/1161] h-auto w-full rounded-[40px]" />
    </div>
  );
}
