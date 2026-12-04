/**
 * Upload rules (developer guide 15.1 and 12; decision D12). Pure functions, no database.
 *
 * - Every upload has a purpose, which decides the allowed types.
 * - The type is found from the first bytes of the content (the "file signature"). The name and the
 *   Content-Type sent by the client are never trusted on their own: both must agree.
 * - A new file is quarantined (PENDING) until the worker's virus scan says CLEAN.
 */

export const PURPOSES = ['RESEARCH_VERSION', 'POST_ATTACHMENT'];

/** Allowed types per purpose. */
export const ALLOWED_TYPES = {
  RESEARCH_VERSION: ['application/pdf'],
  POST_ATTACHMENT: ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'],
};

/** File extension used in the storage key (the key never contains a name from the client). */
export const EXTENSIONS = { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/** At most this many scan attempts; after that the file stays quarantined as FAILED. */
export const SCAN_MAX_ATTEMPTS = 5;

/** A temporary upload file older than this is left over from a crash and can be removed. */
export const TEMP_MAX_AGE_MS = 60 * 60 * 1000;

/**
 * The type of a file from its first bytes, or null when it is none of the allowed types.
 * @param {Buffer} head at least the first 12 bytes
 */
export function detectType(head) {
  if (head.length >= 5 && head.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (head.length >= 8 && head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return 'image/jpeg';
  if (head.length >= 12 && head.subarray(0, 4).toString('latin1') === 'RIFF' && head.subarray(8, 12).toString('latin1') === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

/** "Image/PNG; charset=x" -> "image/png". */
export function normalizeType(contentType) {
  return String(contentType ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
}

/** The size limit for a type: PDF files may be larger than images. */
export function maxBytesFor(type, limits) {
  return type === 'application/pdf' ? limits.pdf : limits.image;
}

/** Wait before the next scan attempt after a scanner error: 1, 2, 4, 8 … minutes, at most 30. */
export function nextScanDelayMs(attemptNo) {
  return Math.min(2 ** Math.max(attemptNo - 1, 0), 30) * 60 * 1000;
}

/**
 * What happens after one scan attempt.
 * @param {{ result?: { clean: boolean, signature?: string }, errorCode?: string, attemptNo: number }} outcome
 * @returns {{ status: 'CLEAN' | 'BLOCKED' | 'PENDING' | 'FAILED', scanResult: string | null, retry: boolean }}
 */
export function scanDecision({ result, errorCode, attemptNo }) {
  if (result?.clean) return { status: 'CLEAN', scanResult: null, retry: false };
  if (result && !result.clean) return { status: 'BLOCKED', scanResult: result.signature, retry: false };
  // A file that disappeared cannot be scanned later either.
  if (errorCode === 'ENOENT') return { status: 'FAILED', scanResult: 'FILE_MISSING', retry: false };
  const safeCode = /^[A-Z_]{3,40}$/.test(errorCode ?? '') ? errorCode : 'SCANNER_ERROR';
  if (attemptNo >= SCAN_MAX_ATTEMPTS) return { status: 'FAILED', scanResult: safeCode, retry: false };
  return { status: 'PENDING', scanResult: safeCode, retry: true };
}

/** API view of a stored file. Only the uploader sees this. */
export function fileView(file) {
  return {
    fileId: file.fileId,
    purpose: file.purpose,
    status: file.status,
    // Only a CLEAN file that is still stored can be attached and shown to others.
    usable: file.status === 'CLEAN' && !file.purgedAt,
    type: file.detectedType,
    sizeBytes: file.sizeBytes,
    sha256: file.sha256,
    uploadedAt: file.createdAt,
    scan: { scanner: file.scanner, result: file.scanResult, scannedAt: file.scannedAt, attempts: file.scanAttempts },
    purgedAt: file.purgedAt,
  };
}
