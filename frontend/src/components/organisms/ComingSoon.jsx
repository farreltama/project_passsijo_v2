import { useT } from '../../i18n/index.js';
import { cx } from '../../utils/cx.js';
import { COMPONENT_MESSAGES } from '../messages.js';

/**
 * "Segera hadir": a feature that is announced but does not exist yet (the AI research assistant, the real account).
 * It is information only: no button, no link, no form, no navigation. Nothing here can start something the backend
 * does not support. Not the same as UnavailableState (a service that exists but is paused).
 *
 * @param {object} props
 * @param {string} props.title e.g. "Asisten riset AI"
 * @param {string} [props.description]
 * @param {string} [props.badge] defaults to "Segera hadir" / "Coming soon" in the language of the screen
 * @param {string} [props.className]
 */
export function ComingSoon({ title, description, badge: given, className }) {
  const t = useT(COMPONENT_MESSAGES);
  const badge = given ?? t('comingSoon');
  return (
    <section aria-label={`${title}, ${badge.toLowerCase()}`} className={cx('flex flex-wrap items-start justify-between gap-3 rounded-card bg-panel p-6 shadow-card', className)}>
      <div className="min-w-0 flex-1">
        <h2 className="text-sub font-bold text-ink-2">{title}</h2>
        {description ? <p className="mt-1 text-label text-ink-3">{description}</p> : null}
      </div>
      <span className="shrink-0 rounded-badge bg-disabled px-3 py-1 text-label text-ink-2">{badge}</span>
    </section>
  );
}
