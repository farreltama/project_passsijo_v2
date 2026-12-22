/**
 * Pendaftaran dan pembukaan akun simulasi (Tahap 20, frame A3–A5) sesuai backend/docs/openapi.yaml (0.12.0).
 * Urutan server: setujui syarat layanan → isi profil risiko → ajukan akun (langsung disetujui sistem,
 * modal awal virtual dari aturan simulator aktif).
 */
import * as Crypto from 'expo-crypto';
import { request } from './apiClient';

/**
 * Buat pengguna nasabah. Tanpa token. Kata sandi tidak pernah disimpan atau dicatat app.
 * @param {{ username: string, email: string, password: string }} input
 * @returns {Promise<{ userId: number, username: string }>}
 */
export function register(input, signal) {
  return request('/auth/register', { method: 'POST', body: input, auth: false, signal });
}

/**
 * @typedef {{ questionnaireVersion: string, disclaimer: string,
 *   questions: Array<{ id: string, text: string, options: Array<{ code: string, text: string }> }> }} Questionnaire
 * @typedef {{ assessmentId: number, riskBand: 'CONSERVATIVE'|'MODERATE'|'AGGRESSIVE', status: string }} RiskAssessment
 */

/** @returns {Promise<Questionnaire>} */
export function getQuestionnaire(signal) {
  return request('/risk-questionnaire', { signal });
}

/**
 * Jawaban yang sama selagi hasil masih berlaku tidak menambah apa pun (200), jadi aman dicoba lagi.
 * @param {string} questionnaireVersion
 * @param {Record<string, string>} answers { q1: 'B', ... }
 * @returns {Promise<RiskAssessment>}
 */
export function submitRiskAssessment(questionnaireVersion, answers, signal) {
  return request('/risk-assessments', { method: 'POST', body: { questionnaireVersion, answers }, signal });
}

/** Satu kunci per niat "buka akun"; dibuat sekali per layar dan dipakai lagi saat pengguna mencoba ulang. */
export function newApplicationKey() {
  return Crypto.randomUUID();
}

/**
 * Ajukan akun simulasi (langsung disetujui). 403 tidak disimpan untuk kunci ini, jadi kunci yang sama tetap bisa
 * dipakai setelah syarat atau profil risiko dibereskan.
 * @param {string} idempotencyKey
 * @returns {Promise<{ applicationId: number, status: string, riskAssessment: { riskBand: string } | null,
 *   account: { accountId: number, label: string, startingCash: string,
 *     activeRun: { paperRunId: number, startedAt: string } | null } }>}
 */
export function submitApplication(idempotencyKey, signal) {
  return request('/applications', {
    method: 'POST',
    body: {},
    headers: { 'Idempotency-Key': idempotencyKey },
    signal,
  });
}
