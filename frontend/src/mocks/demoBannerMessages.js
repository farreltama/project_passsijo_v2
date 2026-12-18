import { defineMessages } from '../i18n/translate.js';

/** The words of the demo notice (demoBanner.js), in both languages. */
export const DEMO_BANNER_MESSAGES = defineMessages({
  id: {
    label: 'Keterangan situs demo',
    title: 'Situs demo proyek belajar, bukan layanan resmi. ',
    text: 'Semua data fiktif. Jangan masukkan sandi asli Anda. Masuk dengan nama pengguna ',
    phrase: ' dan sandi ',
    code: ' (kode verifikasi bila diminta: ',
    end: ').',
    unavailable: 'Demo tidak bisa dimulai karena browser ini memblokir service worker. Buka lagi di jendela biasa (bukan mode privat) dengan Chrome, Edge, Firefox, atau Safari terbaru.',
  },
  en: {
    label: 'About this demo site',
    title: 'A demo site of a learning project, not a real service. ',
    text: 'All data is made up. Do not type your real password. Sign in with the username ',
    phrase: ' and the phrase ',
    code: ' (verification code if asked: ',
    end: ').',
    unavailable: 'The demo can not start because this browser blocks service workers. Open it again in a normal window (not private mode) in a recent Chrome, Edge, Firefox or Safari.',
  },
});
