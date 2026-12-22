import { translate } from '../i18n/translate.js';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';
import { DEMO_BANNER_MESSAGES } from './demoBannerMessages.js';

const say = (key) => translate(DEMO_BANNER_MESSAGES, usePreferencesStore.getState().language, key);

// The notice that used to sit above the demo (title, demo account, phrase and code) is no longer drawn (2026-12-22, at the owner's request).

/** The fictional data is served by a service worker. Some private windows and browsers refuse one, and then nothing can be shown. */
export function showDemoUnavailable(rootElement) {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.className = 'px-4 py-8 text-center text-body text-ink';
  message.textContent = say('unavailable');
  rootElement.replaceChildren(message);
}
