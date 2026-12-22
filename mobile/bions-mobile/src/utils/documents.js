import { formatDateWib } from './datetime';
import { texts } from './texts';

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/** "2026-11" → "November 2026". Kosong bila bentuknya salah. */
export function monthLabel(month) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month ?? '');
  return match ? `${MONTH_NAMES[Number(match[2]) - 1]} ${match[1]}` : '';
}

/**
 * Bulan kalender terakhir yang sudah selesai di Jakarta (laporan bulanan baru bisa diminta mulai tanggal 1
 * bulan berikutnya, 00.00 WIB).
 * @param {number} [now=Date.now()]
 * @returns {string} YYYY-MM
 */
export function lastFinishedMonth(now = Date.now()) {
  const wib = new Date(now + 7 * 60 * 60 * 1000);
  const year = wib.getUTCFullYear();
  const month = wib.getUTCMonth(); // 0-11; bulan sebelumnya = month (1-12) dari bulan ini.
  return month === 0 ? `${year - 1}-12` : `${year}-${String(month).padStart(2, '0')}`;
}

/** @param {import('../services/documentService').SimDocument} doc */
export function documentTitle(doc) {
  if (doc.documentType === 'MONTHLY_STATEMENT') return texts.docMonthlyTitle(monthLabel(doc.period?.month));
  return texts.docTradeTitle(doc.orderId);
}

/**
 * Baris kedua (frame A7): run dan tanggal; versi bila lebih dari 1. Dokumen hanya membawa ID run, jadi
 * nomornya dicari pemanggil di daftar run akun (`runNumberOf`). Tanpa nomor, hanya tanggal yang tampil.
 *
 * @param {import('../services/documentService').SimDocument} doc
 * @param {number|null} [runNumber]
 */
export function documentSubtitle(doc, runNumber = null) {
  const date = formatDateWib(doc.generatedAt ?? doc.createdAt);
  const line = texts.docSubtitle(runNumber, date);
  return doc.versionNo > 1 ? texts.docVersion(line, doc.versionNo) : line;
}

/**
 * Nomor run milik akun untuk satu ID run.
 * @param {Array<{ paperRunId: number, runNumber: number|null }>} runs
 * @param {number} paperRunId
 * @returns {number|null}
 */
export function runNumberOf(runs, paperRunId) {
  return runs.find((run) => run.paperRunId === paperRunId && run.runNumber)?.runNumber ?? null;
}

/**
 * Status pembuatan sebagai label + nada StatusPill. Unduhan hanya aktif saat GENERATED.
 * @param {{ status: string }} doc
 * @returns {{ label: string, tone: 'process'|'done'|'error', icon: string, ready: boolean }}
 */
export function documentStatus(doc) {
  if (doc.status === 'GENERATED') return { label: texts.docReady, tone: 'done', icon: 'check-circle', ready: true };
  if (doc.status === 'FAILED') return { label: texts.docFailed, tone: 'error', icon: 'warning-circle', ready: false };
  return { label: texts.docPending, tone: 'process', icon: 'clock', ready: false };
}

/** Filter frame A7: Semua | Konfirmasi | Bulanan → documentType API. */
export const DOCUMENT_FILTERS = [
  { key: 'all', type: null },
  { key: 'trade', type: 'TRADE_CONFIRMATION' },
  { key: 'monthly', type: 'MONTHLY_STATEMENT' },
];
