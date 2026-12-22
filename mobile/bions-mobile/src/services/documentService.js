/**
 * Dokumen simulasi (Tahap 18, frame A7) sesuai backend/docs/openapi.yaml (0.12.0, tag Documents).
 * Setiap dokumen bertanda SIMULASI; PDF dibuat worker di server, app tidak pernah membuat PDF pengganti.
 */
import { request } from './apiClient';
import { ensureSharing, savePdfAndShare } from './pdfFile';

/**
 * @typedef {{ documentId: number, accountId: number, paperRunId: number,
 *   documentType: 'TRADE_CONFIRMATION'|'MONTHLY_STATEMENT', orderId: number|null,
 *   period: { month: string, start: string, end: string } | null, versionNo: number,
 *   status: 'PENDING'|'GENERATED'|'FAILED', sha256: string|null, createdAt: string, generatedAt: string|null }} SimDocument
 * @typedef {{ data: SimDocument[], page: number, pageSize: number, total: number }} DocumentPage
 */

/**
 * @param {{ accountId: number, documentType?: string|null, page?: number, pageSize?: number }} query
 * @returns {Promise<DocumentPage>} Terbaru dulu, semua run.
 */
export function listDocuments({ accountId, documentType, page = 1, pageSize = 20 }, signal) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  if (documentType) params.set('documentType', documentType);
  return request(`/accounts/${accountId}/documents?${params}`, { signal });
}

/** @returns {Promise<SimDocument>} */
export function getDocument(documentId, signal) {
  return request(`/documents/${documentId}`, { signal });
}

/**
 * Minta laporan bulanan bulan yang sudah selesai. Meminta lagi untuk run dan bulan yang sama mengembalikan
 * dokumen yang sama (200), jadi aman dicoba lagi tanpa Idempotency-Key (OpenAPI).
 * @param {number} accountId
 * @param {string} month YYYY-MM
 * @returns {Promise<SimDocument>} PENDING (202) atau dokumen yang sudah ada (200).
 */
export function requestStatement(accountId, month, signal) {
  return request(`/accounts/${accountId}/statements`, { method: 'POST', body: { month }, signal });
}

/**
 * Unduh PDF dokumen, cek SHA-256 (nilai dokumen, atau header X-Document-SHA256), lalu buka.
 * @param {SimDocument} document Harus GENERATED.
 * @param {string} dialogTitle
 */
export async function openDocumentPdf(document, dialogTitle, signal) {
  await ensureSharing();
  const { bytes, headers } = await request(`/documents/${document.documentId}/download`, {
    signal,
    binary: 'application/pdf',
    timeoutMs: 60000,
  });
  const sha256 = document.sha256 ?? headers.get('X-Document-SHA256');
  await savePdfAndShare({
    bytes,
    sha256,
    fileName: `bions-sim-dokumen-${document.documentId}-v${document.versionNo}.pdf`,
    dialogTitle,
  });
}
