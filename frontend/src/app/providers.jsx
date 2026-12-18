import { useLocation } from 'react-router';
import { ErrorBoundary } from '../components/index.js';
import { usePreferenceEffects } from './usePreferenceEffects.js';

/**
 * App-wide providers. The theme and language of <html> (usePreferenceEffects), and an error boundary that tries again when the address changes, so a page
 * that crashed does not keep the whole app on the error screen after the user navigates away.
 * (State lives in the Zustand stores, which need no provider.)
 */
export function AppProviders({ children }) {
  usePreferenceEffects();
  const { pathname } = useLocation();
  return <ErrorBoundary resetKeys={[pathname]}>{children}</ErrorBoundary>;
}
