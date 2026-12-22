import { Link } from 'react-router';
import { useT } from '../../i18n/index.js';
import { SHELL_MESSAGES } from '../layouts/messages.js';

/**
 * 404. A safe way back, and no hint about whether a resource exists for somebody else (FE guide §6):
 * the same message is shown for an address that never existed and for an invalid ID.
 */
export function NotFoundPage() {
  const t = useT(SHELL_MESSAGES);
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-3 rounded-card bg-panel p-6 shadow-card md:p-8">
      <h1 className="text-page font-bold text-ink">{t('notFound.title')}</h1>
      <p className="text-body text-ink-2">{t('notFound.text')}</p>
      <Link to="/" className="mo-ulink focus-ring inline-flex min-h-11 items-center rounded-sm font-bold text-ink underline">
        {t('backHome')}
      </Link>
    </div>
  );
}
