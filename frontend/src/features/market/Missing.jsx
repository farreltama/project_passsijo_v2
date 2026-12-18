/** A value the service did not give: "—" for the eye, "Belum tersedia" for a screen reader. Never a zero. */
import { useT } from '../../i18n/index.js';
import { MARKET_MESSAGES } from './messages.js';

export function Missing() {
  const t = useT(MARKET_MESSAGES);
  return (
    <>
      <span aria-hidden="true">—</span>
      <span className="sr-only">{t('notAvailable')}</span>
    </>
  );
}
