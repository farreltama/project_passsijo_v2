import { translate } from '../i18n/translate.js';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';
import { MOCK_ONLY_SIGN_IN_PHRASE, MOCK_ONLY_VERIFICATION_CODE } from './auth/credentials.js';
import { DEMO_BANNER_MESSAGES } from './demoBannerMessages.js';

const say = (key) => translate(DEMO_BANNER_MESSAGES, usePreferencesStore.getState().language, key);

/**
 * The notice on top of the public demo (`npm run build:demo` only; main.jsx loads it through a dynamic import).
 * The demo is a public address with a sign-in form, so it must say that it is not a real service, that nobody should
 * type a real password, and which fictional account works. It is drawn outside React, so it follows the language itself.
 */
export function showDemoBanner(rootElement) {
  const banner = document.createElement('aside');
  banner.className = 'bg-warning-soft px-4 py-3 text-center text-label text-warning';

  const code = (text) => {
    const element = document.createElement('code');
    element.className = 'font-bold break-all';
    element.textContent = text;
    return element;
  };
  const draw = () => {
    banner.setAttribute('aria-label', say('label'));
    const strong = document.createElement('strong');
    strong.textContent = say('title');
    banner.replaceChildren(
      strong,
      say('text'),
      code('raka_demo'),
      say('phrase'),
      code(MOCK_ONLY_SIGN_IN_PHRASE),
      say('code'),
      code(MOCK_ONLY_VERIFICATION_CODE),
      say('end'),
    );
  };
  draw();
  usePreferencesStore.subscribe((state, previous) => {
    if (state.language !== previous.language) draw();
  });
  rootElement.before(banner);
  return banner;
}

/** The fictional data is served by a service worker. Some private windows and browsers refuse one, and then nothing can be shown. */
export function showDemoUnavailable(rootElement) {
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.className = 'px-4 py-8 text-center text-body text-ink';
  message.textContent = say('unavailable');
  rootElement.replaceChildren(message);
}
