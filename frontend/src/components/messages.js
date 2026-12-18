import { defineMessages } from '../i18n/index.js';

/** The sentences of the shared components (src/i18n/README.md). */
export const COMPONENT_MESSAGES = defineMessages({
  id: {
    'mode.group': 'Mode akun',
    'mode.simulation': 'Simulasi',
    'mode.real': 'Akun asli (segera hadir)',
    'simulation.app': 'Mode simulasi: semua saldo, harga, dan order memakai uang virtual.',
    'simulation.public': 'BIONS adalah tempat latihan: semua saldo, harga, dan order memakai uang virtual.',
    'time.none': 'Belum tersedia',
    'time.invalid': 'Waktu tidak valid',
    required: '(wajib)',
  },
  en: {
    'mode.group': 'Account mode',
    'mode.simulation': 'Simulation',
    'mode.real': 'Real account (coming soon)',
    'simulation.app': 'Simulation mode: every balance, price and order uses virtual money.',
    'simulation.public': 'BIONS is a practice place: every balance, price and order uses virtual money.',
    'time.none': 'Not available yet',
    'time.invalid': 'Invalid time',
    required: '(required)',
  },
});
