import { useT } from '../../i18n/index.js';
import { cx } from '../../utils/cx.js';
import { COMPONENT_MESSAGES } from '../messages.js';
import { warnUnknownOption } from '../warn.js';

const VARIANTS = ['app', 'public'];

const ACTION_CLASS =
  'mo-ulink focus-ring -my-3.5 inline-flex min-h-11 items-center rounded-sm font-bold text-on-bright underline';

/**
 * Permanent notice that everything in BIONS is a simulation with virtual money.
 * It states the nature of the product only; it says nothing about where data comes from
 * (that is MockDataBadge) and offers no account switching (that is ModeSwitch).
 *
 * The action is rendered only when it has a destination: pass `actionLabel` together with
 * `actionHref` or `onAction`. Otherwise it is omitted.
 *
 * @param {object} props
 * @param {'app' | 'public'} [props.variant='app'] "public" is for login/register screens
 * @param {string} [props.actionLabel]
 * @param {string} [props.actionHref]
 * @param {() => void} [props.onAction]
 * @param {string} [props.className]
 */
export function SimulationBanner({ variant = 'app', actionLabel, actionHref, onAction, className }) {
  const t = useT(COMPONENT_MESSAGES);
  let shown = variant;
  if (!VARIANTS.includes(variant)) {
    warnUnknownOption('SimulationBanner', 'variant', variant, 'app');
    shown = 'app';
  }
  const message = t(`simulation.${shown}`);
  let action = null;
  if (actionLabel && actionHref) {
    action = (
      <a href={actionHref} className={ACTION_CLASS}>
        {actionLabel}
      </a>
    );
  } else if (actionLabel && onAction) {
    action = (
      <button type="button" onClick={onAction} className={ACTION_CLASS}>
        {actionLabel}
      </button>
    );
  }

  return (
    <div role="note" className={cx('bg-sim text-on-bright', className)}>
      <div className="mx-auto flex min-h-9 w-full max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 text-label md:px-6 xl:px-20">
        <p>{message}</p>
        {action}
      </div>
    </div>
  );
}
