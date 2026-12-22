import { translate } from '../i18n/translate.js';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';
import { MOCK_ONLY_SIGN_IN_PHRASE, MOCK_ONLY_VERIFICATION_CODE } from './auth/credentials.js';
import { DEMO_BANNER_MESSAGES } from './demoBannerMessages.js';

const say = (key) => translate(DEMO_BANNER_MESSAGES, usePreferencesStore.getState().language, key);

/**
 * The notice on top of the public demo (`npm run build:demo` only; main.jsx loads it through a dynamic import).
 * The demo is a public address with a sign-in form, so it must say that it is not a real service, that nobody should
 * type a real password, and which fictional account works. It is drawn outside React, so it follows the language itself.
 * It is hidden on the sign-in pages (2026-12-22, at the owner's request: those pages look finished) and shown on every other page, the landing page included.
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
  // The sign-in pages ask for a plain look (PublicLayout marks <html data-screen="sign-in">): the notice steps aside there and comes back elsewhere,
  // so a visitor of the demo still reads it on the landing page, the demo's front door.
  const follow = () => { banner.hidden = document.documentElement.dataset.screen === 'sign-in'; };
  new MutationObserver(follow).observe(document.documentElement, { attributes: true, attributeFilter: ['data-screen'] });
  follow();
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
