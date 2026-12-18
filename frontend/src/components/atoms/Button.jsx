import { useT } from '../../i18n/index.js';
import { cx } from '../../utils/cx.js';
import { COMPONENT_MESSAGES } from '../messages.js';
import { warnUnknownOption } from '../warn.js';
import { Spinner } from './Spinner.jsx';

const BASE =
  'mo-control mo-tint focus-ring inline-flex min-h-11 min-w-11 items-center justify-center disabled:cursor-not-allowed';

const VARIANTS = {
  primary:
    'rounded-pill bg-action px-5 text-body font-bold text-on-bright hover:bg-action-hover disabled:bg-action-disabled disabled:text-ink-2 disabled:hover:bg-action-disabled',
  secondary:
    'rounded-pill border border-ink-3 bg-panel px-5 text-body font-bold text-ink hover:bg-bg disabled:border-line disabled:text-ink-3 disabled:hover:bg-panel',
  link: 'rounded-sm bg-transparent px-1 text-label font-bold text-ink underline disabled:text-ink-3 disabled:no-underline',
};

/**
 * Button with the FigCraft variants. Always has an explicit `type` (default "button").
 * While `loading` the click is ignored but the button stays focusable (aria-busy).
 * A press moves only the face (label and icon) inside the button, so the target keeps its size (styles/motion.css).
 *
 * @param {object} props
 * @param {'primary' | 'secondary' | 'link'} [props.variant='primary']
 * @param {'button' | 'submit' | 'reset'} [props.type='button']
 * @param {boolean} [props.loading=false]
 * @param {string} [props.loadingLabel] replaces the label while loading; "Memproses…" / "Working…" when left out
 * @param {boolean} [props.disabled=false]
 * @param {boolean} [props.fullWidth=false]
 * @param {(event: React.MouseEvent<HTMLButtonElement>) => void} [props.onClick]
 * @param {React.ReactNode} props.children text label (icon-only buttons need aria-label)
 * @param {string} [props.className]
 */
export function Button({
  variant = 'primary',
  type = 'button',
  loading = false,
  loadingLabel,
  disabled = false,
  fullWidth = false,
  onClick,
  children,
  className,
  ...rest
}) {
  let variantClass = VARIANTS[variant];
  if (!variantClass) {
    warnUnknownOption('Button', 'variant', variant, 'primary');
    variantClass = VARIANTS.primary;
  }
  const t = useT(COMPONENT_MESSAGES);
  const blocked = disabled || loading;
  const handleClick = (event) => {
    if (blocked) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <button
      type={type}
      disabled={disabled}
      aria-busy={loading ? 'true' : undefined}
      onClick={handleClick}
      className={cx(BASE, variantClass, fullWidth && 'w-full', className)}
      {...rest}
    >
      <span className="mo-face">
        {loading ? (
          <>
            <Spinner size="sm" decorative />
            {loadingLabel ?? t('working')}
          </>
        ) : (
          children
        )}
      </span>
    </button>
  );
}
