import { texts } from './texts';

/** PASSWORD_MIN_LENGTH bawaan backend (OpenAPI /auth/register: minimal 15 karakter, maksimal 72 byte). */
export const PASSWORD_MIN = 15;
const PASSWORD_MAX_BYTES = 72;
const USERNAME = /^[a-z0-9._]{3,50}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Panjang UTF-8 tanpa TextEncoder (belum tentu ada di semua versi Hermes). */
export function utf8Length(text) {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/**
 * Pemeriksaan isian daftar sebelum dikirim (server tetap memeriksa ulang).
 * @param {{ username: string, email: string, password: string }} input username sudah huruf kecil.
 * @returns {{ username?: string, email?: string, password?: string }}
 */
export function checkRegister({ username, email, password }) {
  const issues = {};
  if (!USERNAME.test(username)) issues.username = texts.registerUsernameRule;
  if (!EMAIL.test(email)) issues.email = texts.registerEmailRule;
  if (Array.from(password).length < PASSWORD_MIN) issues.password = texts.registerPasswordShort(PASSWORD_MIN);
  else if (utf8Length(password) > PASSWORD_MAX_BYTES) issues.password = texts.registerPasswordLong;
  return issues;
}

/**
 * Kebijakan di langkah 1 onboarding (frame A3): semua syarat dan pemberitahuan (wajib), lalu email
 * ringkasan riset/info (opsional). Persetujuan fitur yang tidak ada di app tidak ditampilkan.
 * @param {import('../services/meService').Consent[]} consents
 */
export function onboardingConsents(consents) {
  const required = consents.filter((item) => item.policyKind !== 'CONSENT');
  const optional = consents.filter((item) => item.purposeCode === 'MARKETING_COMMUNICATIONS');
  return [...required, ...optional];
}

/** Label profil risiko (frame A5 "Moderat"). */
export function riskBandLabel(band) {
  return texts.riskBands[band] ?? band ?? '';
}
