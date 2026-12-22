import { formatDateWib, formatTimeWib } from './datetime';

/**
 * Ikon per kategori notifikasi (frame H2: receipt untuk order, chat-circle untuk komunitas,
 * book-open-text untuk riset, file-text untuk dokumen). Kategori lain memakai bell.
 */
const CATEGORY_ICON = {
  ORDER: 'receipt',
  CASH: 'wallet',
  ACCOUNT: 'user-circle',
  COMMUNITY: 'chat-circle',
  RESEARCH: 'book-open-text',
  SECURITY: 'shield-check',
  SUPPORT: 'lifebuoy',
};

/** Tipe dokumen memakai file-text meski kategorinya bukan dokumen. */
const TYPE_ICON = {
  DOCUMENT_READY: 'file-text',
  NEW_DEVICE_SIGN_IN: 'device-mobile',
};

/**
 * @param {{ type?: string, category?: string }} notification
 * @returns {string} Nama ikon.
 */
export function notificationIcon(notification) {
  return TYPE_ICON[notification?.type] ?? CATEGORY_ICON[notification?.category] ?? 'bell';
}

const ID = /^[1-9][0-9]{0,14}$/;
const SHAPE = /^(\/[a-z0-9-]+)+$/;

/**
 * Tujuan di app untuk tautan notifikasi. Hanya rute yang ada di aplikasi ini (guide §6.3: deep link
 * hanya rute yang diizinkan, tidak membuka URL eksternal). Bentuk dicek ketat seperti daftar izin
 * backend (shared/deepLinks.js): tanpa query, tanpa skema, id angka positif.
 *
 * Data tujuan tetap dimuat ulang dari server oleh layar tujuan; tautan hanya membawa id.
 *
 * @param {unknown} link Mis. "/orders/42".
 * @returns {{ route: 'orderDetail', orderId: number } | { route: 'researchDetail', documentId: number }
 *   | { route: 'postDetail', postId: number } | { route: 'documents', documentId: number }
 *   | { route: 'supportCase', caseId: number }
 *   | { route: 'portfolio' | 'orders' | 'home' | 'devices' | 'notifications' } | null}
 *   Null: tautan kosong, tidak dikenal, atau halamannya belum ada di app.
 */
export function notificationTarget(link) {
  if (typeof link !== 'string' || link.length > 200 || !SHAPE.test(link)) return null;
  const parts = link.split('/').slice(1);
  if (parts.length === 2 && parts[0] === 'orders' && ID.test(parts[1])) {
    return { route: 'orderDetail', orderId: Number(parts[1]) };
  }
  if (parts.length === 2 && parts[0] === 'research' && ID.test(parts[1])) {
    return { route: 'researchDetail', documentId: Number(parts[1]) };
  }
  if (parts.length === 2 && parts[0] === 'posts' && ID.test(parts[1])) {
    return { route: 'postDetail', postId: Number(parts[1]) };
  }
  if (parts.length === 2 && parts[0] === 'documents' && ID.test(parts[1])) {
    return { route: 'documents', documentId: Number(parts[1]) };
  }
  if (parts.length === 2 && parts[0] === 'accounts' && ID.test(parts[1])) return { route: 'portfolio' };
  if (parts.length === 3 && parts[0] === 'support' && parts[1] === 'cases' && ID.test(parts[2])) {
    return { route: 'supportCase', caseId: Number(parts[2]) };
  }
  if (parts.length === 2 && parts[0] === 'settings' && parts[1] === 'devices') return { route: 'devices' };
  if (parts.length === 1) {
    if (parts[0] === 'portfolio') return { route: 'portfolio' };
    if (parts[0] === 'orders') return { route: 'orders' };
    if (parts[0] === 'home') return { route: 'home' };
    if (parts[0] === 'security') return { route: 'devices' };
    if (parts[0] === 'notifications') return { route: 'notifications' };
  }
  return null;
}

/** Tanggal Jakarta (YYYY-MM-DD) dari milidetik. */
function jakartaDayOf(millis) {
  return new Date(millis + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * Waktu baris notifikasi (frame H2): hari ini "14.07 WIB", kemarin "Kemarin", selain itu "1 Des 2026".
 *
 * @param {string} isoUtc
 * @param {string} yesterdayLabel Teks "Kemarin".
 * @param {number} [now=Date.now()]
 * @returns {string} Kosong bila waktunya tidak terbaca.
 */
export function formatNotificationTime(isoUtc, yesterdayLabel, now = Date.now()) {
  const millis = Date.parse(isoUtc);
  if (Number.isNaN(millis)) return '';
  const day = jakartaDayOf(millis);
  if (day === jakartaDayOf(now)) return formatTimeWib(isoUtc);
  if (day === jakartaDayOf(now - 24 * 60 * 60 * 1000)) return yesterdayLabel;
  return formatDateWib(isoUtc);
}
