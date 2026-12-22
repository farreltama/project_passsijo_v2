/**
 * Buka lampiran PDF riset (Tahap 16). Unduhan butuh token, jadi diambil lewat apiClient (refresh token dan
 * pesan error sama dengan request lain), dicek SHA-256-nya terhadap `version.sha256`, lalu dibuka lewat
 * lembar bagikan/buka sistem (services/pdfFile).
 */
import { ensureSharing, savePdfAndShare } from './pdfFile';
import { downloadResearchPdf } from './researchService';

/**
 * Unduh, periksa, dan buka PDF satu versi riset.
 *
 * @param {{ documentId: number, versionNo: number, sha256?: string|null, dialogTitle: string }} input
 * @param {AbortSignal} [signal]
 * @returns {Promise<void>}
 * @throws {import('./apiClient').ApiError} FILE_CHECK_FAILED, SHARING_UNAVAILABLE, atau error API unduhan.
 */
export async function openResearchPdf({ documentId, versionNo, sha256, dialogTitle }, signal) {
  await ensureSharing();
  const { bytes } = await downloadResearchPdf(documentId, versionNo, signal);
  await savePdfAndShare({ bytes, sha256, fileName: `riset-${documentId}-v${versionNo}.pdf`, dialogTitle });
}
