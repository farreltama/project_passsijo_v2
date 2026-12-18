import { useEffect, useLayoutEffect, useState } from 'react';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';

const DARK_QUERY = '(prefers-color-scheme: dark)';
const darkQuery = () => (typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null);

/** The theme that is drawn: 'system' follows the device, and changes with it. */
export function resolveTheme(theme, deviceIsDark) {
  if (theme === 'system') return deviceIsDark ? 'dark' : 'light';
  return theme;
}

/**
 * Puts the chosen theme and language on <html>: `data-theme` picks the colours (src/styles/index.css), `lang` tells the
 * browser and screen readers which language the page is in. Before the first paint, so a dark page never flashes light.
 * Called once, by AppProviders.
 */
export function usePreferenceEffects() {
  const theme = usePreferencesStore((state) => state.theme);
  const language = usePreferencesStore((state) => state.language);
  const [deviceIsDark, setDeviceIsDark] = useState(() => darkQuery()?.matches ?? false);

  useEffect(() => {
    const query = darkQuery();
    if (!query) return undefined;
    const onChange = (event) => setDeviceIsDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  const drawn = resolveTheme(theme, deviceIsDark);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = drawn;
    document.documentElement.lang = language;
  }, [drawn, language]);
}
