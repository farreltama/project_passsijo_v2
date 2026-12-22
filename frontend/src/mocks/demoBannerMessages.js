import { defineMessages } from '../i18n/translate.js';

/** The words of demoBanner.js, in both languages. */
export const DEMO_BANNER_MESSAGES = defineMessages({
  id: {
    unavailable: 'Demo tidak bisa dimulai karena browser ini memblokir service worker. Buka lagi di jendela biasa (bukan mode privat) dengan Chrome, Edge, Firefox, atau Safari terbaru.',
  },
  en: {
    unavailable: 'The demo can not start because this browser blocks service workers. Open it again in a normal window (not private mode) in a recent Chrome, Edge, Firefox or Safari.',
  },
});
