import { ComingSoon } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { SHELL_MESSAGES } from '../layouts/messages.js';
import { PlaceholderPage } from './PlaceholderPage.jsx';

/** /app/research: the page is a placeholder, and the AI research assistant is announced as "Segera hadir" (no action). */
export function ResearchPlaceholderPage() {
  const t = useT(SHELL_MESSAGES);
  return (
    <PlaceholderPage title={t('research.title')}>
      <ComingSoon title={t('research.soon')} description={t('research.soonText')} />
    </PlaceholderPage>
  );
}
