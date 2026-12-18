import { ComingSoon } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { SHELL_MESSAGES } from '../layouts/messages.js';
import { PlaceholderPage } from './PlaceholderPage.jsx';

/**
 * /app/simulasi-dan-akun-asli: destination of "Apa bedanya dengan akun asli?" in the simulation strip (prototype
 * "Simulasi dan akun asli"). Only a placeholder now; the comparison table is written later. It must never suggest
 * that a real account can be used.
 */
export function SimulationExplainerPage() {
  const t = useT(SHELL_MESSAGES);
  return (
    <PlaceholderPage title={t('explainer.title')} description={t('explainer.text')}>
      <ComingSoon title={t('explainer.real')} description={t('explainer.realText')} />
    </PlaceholderPage>
  );
}
