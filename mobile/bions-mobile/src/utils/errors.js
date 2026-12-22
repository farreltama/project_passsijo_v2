import { formatPrice, formatRupiah } from './money';
import { LOT_SIZE } from './orders';
import { texts } from './texts';

const MESSAGES = {
  INVALID_CREDENTIALS: 'Nama pengguna atau password salah.',
  CODE_INVALID: 'Kode salah.',
  CODE_EXPIRED: 'Kode sudah kedaluwarsa. Silakan masuk ulang.',
  TOO_MANY_ATTEMPTS: 'Terlalu banyak percobaan. Silakan masuk ulang.',
  CODE_CHALLENGE_ENDED: 'Kode ini tidak bisa dipakai lagi. Silakan masuk ulang.',
  CODE_CHALLENGE_INVALID: 'Permintaan masuk tidak dikenali. Silakan masuk ulang.',
  TOO_MANY_CODES: 'Terlalu sering meminta kode. Tunggu beberapa menit.',
  CODE_NOT_SENT: 'Kode tidak terkirim. Silakan masuk ulang.',
  DEVICE_REVOKED: 'Perangkat ini sudah dihapus dari akun Anda.',
  VERIFICATION_UNAVAILABLE: 'Akun ini belum punya email untuk menerima kode.',
  VALIDATION_FAILED: 'Periksa lagi isian Anda.',
  WATCHLIST_FULL: 'Pantauan sudah penuh (maksimal 50 saham). Hapus satu saham dulu.',
  INSTRUMENT_NOT_FOUND: 'Saham ini tidak ditemukan.',
  QUOTE_NOT_FOUND: 'Harga saham ini belum tersedia.',
  INVALID_LOT_MULTIPLE: 'Jumlah harus kelipatan 1 lot (100 lembar).',
  INVALID_PRICE_STEP: 'Harga limit tidak sesuai fraksi harga.',
  PRICE_OUTSIDE_LIMIT: 'Harga limit di luar batas harga hari ini.',
  ORDER_VALUE_TOO_LARGE: 'Nilai order melebihi batas Rp1.000.000.000,00 per order.',
  INSUFFICIENT_BUYING_POWER: 'Daya beli tidak cukup untuk order ini, termasuk biaya.',
  INSUFFICIENT_SHARES: 'Jumlah saham yang bisa dijual tidak cukup.',
  FEES_EXCEED_VALUE: 'Biaya jual sama dengan atau lebih besar dari nilai penjualan. Tambah jumlah lot.',
  INSTRUMENT_SUSPENDED: 'Saham ini sedang disuspensi dan tidak bisa diorder.',
  SERVICE_PAUSED: 'Pengiriman order sedang dihentikan sementara oleh admin simulasi.',
  PAPER_RUN_CLOSED: 'Sesi simulasi ini sudah ditutup. Muat ulang untuk memakai sesi yang aktif.',
  ORDER_NOT_CANCELABLE: 'Order ini sudah tidak bisa dibatalkan.',
  VERSION_CONFLICT:
    'Order berubah saat Anda menekan batal. Status terbaru sudah dimuat; batalkan lagi bila masih perlu.',
  ORDER_NOT_FOUND: 'Order ini tidak ada atau bukan milik akun Anda.',
  SESSION_REFRESHED: 'Sesi Anda baru diperbarui. Tekan tombolnya sekali lagi.',
  REQUEST_IN_PROGRESS: 'Permintaan yang sama masih diproses. Kami sedang memastikan hasilnya.',
  IDEMPOTENCY_KEY_REUSED: 'Permintaan ini bentrok dengan kiriman sebelumnya. Tinjau ulang order lalu kirim lagi.',
  ACCOUNT_NOT_ACTIVE: 'Akun simulasi ini tidak aktif.',
  TOP_UP_LIMIT_REACHED: 'Jumlah ini melebihi batas tambah dana virtual per hari.',
  INSUFFICIENT_FUNDS: 'Kas yang bisa ditarik tidak cukup untuk jumlah ini.',
  RESEARCH_NOT_FOUND: 'Riset ini tidak ditemukan, sudah ditarik, atau tidak bisa Anda baca.',
  VERSION_NOT_FOUND: 'Versi riset ini tidak ditemukan.',
  FILE_NOT_AVAILABLE: 'Lampiran ini belum bisa diunduh. Berkas belum lolos pemeriksaan.',
  FILE_UNAVAILABLE: 'Lampiran sedang tidak bisa diambil. Coba lagi nanti.',
  FILE_CHECK_FAILED: 'Isi lampiran tidak cocok dengan versi yang terbit, jadi tidak dibuka. Coba unduh lagi.',
  SHARING_UNAVAILABLE: 'HP ini tidak bisa membuka lampiran dari aplikasi.',
  PROFILE_REQUIRED: 'Buat profil komunitas dulu untuk menulis, menyukai, atau mengikuti.',
  PROFILE_NOT_FOUND: 'Profil ini tidak ditemukan.',
  HANDLE_TAKEN: 'Nama pengguna komunitas ini sudah dipakai. Pilih nama lain.',
  HANDLE_NOT_ALLOWED:
    'Nama pengguna ini tidak boleh dipakai. Pakai 3–30 huruf kecil, angka, atau _, dan jangan mirip akun resmi.',
  CUSTOMERS_ONLY: 'Fitur ini hanya untuk akun nasabah.',
  COMMUNITY_RESTRICTED: 'Akun Anda sedang dibatasi untuk menulis di Komunitas.',
  TOO_MANY_POSTS: 'Batas 10 postingan dan balasan per jam tercapai. Coba lagi nanti.',
  UNKNOWN_TAG: 'Ada saham yang tidak dikenal. Hapus tautannya lalu kirim lagi.',
  POST_NOT_FOUND: 'Postingan ini tidak ada atau sudah tidak tampil.',
  POST_NOT_PUBLISHED: 'Postingan ini belum atau sudah tidak tampil, jadi belum bisa dibalas atau disukai.',
  CANNOT_REPLY_TO_REPLY: 'Balasan hanya bisa ditulis untuk postingan utama.',
  BLOCKED: 'Anda tidak bisa berinteraksi dengan profil ini.',
  CANNOT_TARGET_SELF: 'Ini profil Anda sendiri.',
  ALREADY_REPORTED: 'Anda sudah melaporkan versi ini. Moderator akan meninjaunya.',
  CANNOT_REPORT_OWN_POST: 'Tulisan sendiri tidak bisa dilaporkan.',
  REVISION_NOT_FOUND: 'Versi postingan ini tidak ditemukan. Muat ulang lalu laporkan lagi.',
  DOCUMENT_NOT_FOUND: 'Dokumen ini tidak ditemukan.',
  DOCUMENT_NOT_READY: 'Dokumen masih dibuat. Unduh setelah statusnya Siap.',
  DOCUMENT_FILE_UNAVAILABLE: 'Berkas dokumen sedang tidak bisa diambil. Coba lagi nanti.',
  PERIOD_NOT_FINISHED: 'Bulan ini belum selesai. Laporan bulanan bisa diminta mulai tanggal 1 bulan berikutnya.',
  PERIOD_OUTSIDE_RUN: 'Run simulasi aktif belum berjalan di bulan itu, jadi belum ada laporan bulanannya.',
  RUN_NOT_FOUND: 'Run simulasi ini tidak ditemukan.',
  ACCOUNT_NOT_FOUND: 'Akun simulasi tidak ditemukan.',
  CASE_NOT_FOUND: 'Kasus bantuan ini tidak ditemukan.',
  CASE_CLOSED: 'Kasus ini sudah ditutup. Buka kasus baru bila masih perlu bantuan.',
  TOO_MANY_OPEN_CASES: 'Anda sudah punya 5 kasus yang masih berjalan. Tunggu salah satunya selesai.',
  TRANSFER_NOT_FOUND: 'Transfer ini tidak ditemukan.',
  NOTIFICATION_REQUIRED: 'Pemberitahuan ini wajib dan tidak bisa dimatikan.',
  NOTIFICATION_CHANNEL_NOT_OFFERED: 'Saluran notifikasi ini belum tersedia.',
  DEVICE_NOT_FOUND: 'Perangkat ini tidak ditemukan atau sudah dihapus.',
  POLICY_NOT_FOUND: 'Kebijakan ini tidak ditemukan.',
  POLICY_VERSION_OUTDATED: 'Ada versi kebijakan yang lebih baru. Daftar sudah dimuat ulang; baca lalu setujui lagi.',
  CONSENT_ACTION_NOT_ALLOWED: 'Pilihan ini tidak berlaku untuk kebijakan tersebut.',
  USERNAME_TAKEN: 'Nama pengguna ini sudah dipakai.',
  EMAIL_TAKEN: 'Email ini sudah terdaftar. Masuk dengan akun tersebut.',
  QUESTIONNAIRE_OUTDATED: 'Pertanyaan profil risiko baru saja berubah. Daftar pertanyaan sudah dimuat ulang.',
  TERMS_NOT_ACCEPTED: 'Setujui syarat layanan dulu.',
  RISK_PROFILE_REQUIRED: 'Isi profil risiko dulu.',
  RISK_PROFILE_EXPIRED: 'Profil risiko Anda sudah kedaluwarsa. Isi ulang dulu.',
  ACCOUNT_ALREADY_EXISTS: 'Akun simulasi Anda sudah ada.',
  TOO_MANY_REQUESTS: 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.',
  NOT_ACKNOWLEDGED: 'Pasar simulasi tidak mengonfirmasi order ini sampai sesi berakhir, jadi order ditolak.',
  INSTRUMENT_NOT_TRADABLE: 'Saham ini sedang tidak bisa diperdagangkan, jadi order ditolak.',
  OUTCOME_UNCONFIRMED: 'Server belum bisa memastikan permintaan ini tersimpan. Periksa dulu sebelum mengirim lagi.',
  INVALID_RESPONSE: 'Jawaban server tidak terbaca. Coba muat ulang.',
  TIMEOUT: 'Server terlalu lama menjawab. Coba lagi.',
  NETWORK_ERROR: 'Tidak bisa menghubungi server. Periksa koneksi Anda.',
  CONFIG_MISSING: 'Alamat server belum diatur (EXPO_PUBLIC_API_BASE_URL).',
};

const FALLBACK = 'Terjadi gangguan. Coba lagi.';

/** Kode yang membuat percobaan kode verifikasi tidak bisa dilanjutkan. */
export const CHALLENGE_OVER_CODES = [
  'CODE_EXPIRED',
  'TOO_MANY_ATTEMPTS',
  'CODE_CHALLENGE_ENDED',
  'CODE_CHALLENGE_INVALID',
  'DEVICE_REVOKED',
];

/**
 * Pesan Indonesia untuk sebuah error. Tidak menampilkan kode HTTP atau stack trace.
 *
 * @param {{ code?: string, status?: number, retryAfter?: number, requestId?: string, details?: any }} error
 * @param {{ includeReference?: boolean }} [options] false bila kode rujukan ditampilkan terpisah.
 * @returns {string}
 */
export function errorMessage(error, { includeReference = true } = {}) {
  if (error?.status === 429 && error.code !== 'TOO_MANY_CODES') {
    const wait = error.retryAfter > 0 ? ` Coba lagi dalam ${error.retryAfter} detik.` : ' Tunggu sebentar.';
    return `Terlalu banyak percobaan.${wait}`;
  }
  if (error?.code === 'CODE_INVALID' && error.details?.attemptsLeft != null) {
    return `${MESSAGES.CODE_INVALID} Sisa percobaan: ${error.details.attemptsLeft}.`;
  }
  const known = MESSAGES[error?.code];
  if (known) return known;
  if (error?.status === 503) {
    // DATABASE_BUSY, SERVICE_UNAVAILABLE, dst. (guide §8.2): hormati Retry-After.
    const wait = error.retryAfter > 0 ? ` Coba lagi dalam ${error.retryAfter} detik.` : ' Coba lagi sebentar lagi.';
    return `Layanan sedang sibuk.${wait}`;
  }
  return includeReference && error?.requestId ? `${FALLBACK}\n${texts.requestId(error.requestId)}` : FALLBACK;
}

/** Harga tanpa sen untuk pesan, mis. "5500.00" → "5.500". */
const price = (value) => formatPrice(value, { cents: false }) ?? value;

/**
 * Pesan Indonesia untuk isu validasi form order (guide §13.3). Kode isu klien memakai nama yang sama
 * dengan `details[].issue` dari server; isu dari server tanpa detail jatuh ke pesan umum di MESSAGES.
 *
 * @param {{ code: string, tick?: string, below?: string, above?: string, lower?: string, upper?: string,
 *   value?: string, buyingPower?: string, max?: string, priceStep?: string, lowerLimit?: string, upperLimit?: string } | null} issue
 * @returns {string|null}
 */
export function orderIssueMessage(issue) {
  if (!issue) return null;
  switch (issue.code) {
    case 'PRICE_REQUIRED':
      return 'Isi harga limit.';
    case 'PRICE_ZERO':
      return 'Harga limit harus lebih dari 0.';
    case 'LOTS_REQUIRED':
      return 'Isi jumlah lot.';
    case 'LOTS_ZERO':
      return 'Jumlah minimal 1 lot.';
    case 'INVALID_PRICE_STEP': {
      const tick = issue.tick ?? issue.priceStep;
      if (!tick) return MESSAGES.INVALID_PRICE_STEP;
      const hint = issue.below && issue.above ? ` Coba ${price(issue.below)} atau ${price(issue.above)}.` : '';
      return `Harga harus kelipatan ${price(tick)}.${hint}`;
    }
    case 'PRICE_OUTSIDE_LIMIT': {
      const lower = issue.lower ?? issue.lowerLimit;
      const upper = issue.upper ?? issue.upperLimit;
      if (!lower || !upper) return MESSAGES.PRICE_OUTSIDE_LIMIT;
      return `Harga harus di rentang hari ini ${price(lower)}–${price(upper)}.`;
    }
    case 'ORDER_VALUE_TOO_LARGE':
      if (issue.value && issue.max) {
        return `Nilai order ${formatRupiah(issue.value)} melebihi batas ${formatRupiah(issue.max)} per order.`;
      }
      // Dari server (GET /orders/estimate, POST /orders): `maxOrderValue`.
      return issue.maxOrderValue
        ? `Nilai order melebihi batas ${formatRupiah(issue.maxOrderValue)} per order.`
        : MESSAGES.ORDER_VALUE_TOO_LARGE;
    case 'INSUFFICIENT_BUYING_POWER':
      return issue.value && issue.buyingPower
        ? `Nilai order ${formatRupiah(issue.value)} melebihi daya beli ${formatRupiah(issue.buyingPower)}.`
        : MESSAGES.INSUFFICIENT_BUYING_POWER;
    case 'INSUFFICIENT_SHARES':
      if (issue.sellableLots === '0') return 'Belum ada saham yang bisa dijual. Saham baru bisa dijual setelah settle.';
      return issue.sellableLots
        ? `Saham yang bisa dijual hanya ${issue.sellableLots} lot.`
        : MESSAGES.INSUFFICIENT_SHARES;
    default:
      return MESSAGES[issue.code] ?? FALLBACK;
  }
}

/**
 * Pesan untuk penolakan order dari server: isu per isian (`details[].issue`, array atau objek, GAP-C05),
 * rincian 409 (INSUFFICIENT_BUYING_POWER: required/available rupiah; INSUFFICIENT_SHARES: available lembar),
 * atau pesan umum.
 *
 * @param {{ code?: string, status?: number, details?: any, requestId?: string }} error
 * @returns {string}
 */
export function orderErrorMessage(error) {
  const details = Array.isArray(error?.details) ? error.details : error?.details ? [error.details] : [];
  const issues = details.filter((item) => item?.issue).map((item) => orderIssueMessage({ ...item, code: item.issue }));
  if (issues.length > 0) return issues.join('\n');
  if (error?.code === 'INSUFFICIENT_BUYING_POWER' && details[0]?.required && details[0]?.available) {
    return `Dana yang perlu ditahan ${formatRupiah(details[0].required)}, termasuk biaya, melebihi daya beli ${formatRupiah(details[0].available)}.`;
  }
  if (error?.code === 'INSUFFICIENT_SHARES' && Number.isInteger(details[0]?.available)) {
    const sellableLots = String(Math.floor(details[0].available / LOT_SIZE));
    return orderIssueMessage({ code: 'INSUFFICIENT_SHARES', sellableLots });
  }
  return errorMessage(error);
}

/**
 * Untuk GET /orders/estimate (pola web): apakah server menolak order ini apa adanya (400 isian, 404, 409),
 * sehingga pengguna perlu mengubah order. Selain itu (503, jaringan, waktu habis) estimasinya gagal dan
 * boleh dicoba lagi; itu tidak berkata apa pun tentang ordernya.
 *
 * @param {{ status?: number } | null} error
 * @returns {boolean}
 */
export function isOrderRefusal(error) {
  return error?.status === 400 || error?.status === 404 || error?.status === 409;
}

/**
 * Pesan untuk isian jumlah dana virtual (utils/transferValidation).
 * @param {{ code: string, available?: string } | null} issue
 * @returns {string|null}
 */
export function transferIssueMessage(issue) {
  if (!issue) return null;
  switch (issue.code) {
    case 'AMOUNT_REQUIRED':
      return 'Isi jumlah uang virtual.';
    case 'AMOUNT_ZERO':
      return 'Jumlah harus lebih dari Rp0.';
    case 'INSUFFICIENT_FUNDS':
      return issue.available
        ? `Kas yang bisa ditarik hanya ${formatRupiah(issue.available)}.`
        : MESSAGES.INSUFFICIENT_FUNDS;
    default:
      return MESSAGES[issue.code] ?? FALLBACK;
  }
}

/**
 * Pesan untuk penolakan tambah/tarik dana dari server. Rincian 409 berupa objek
 * (TOP_UP_LIMIT_REACHED: dailyLimit, usedToday; INSUFFICIENT_FUNDS: available).
 *
 * @param {{ code?: string, status?: number, details?: any, requestId?: string }} error
 * @returns {string}
 */
export function transferErrorMessage(error) {
  const details = (Array.isArray(error?.details) ? error.details[0] : error?.details) ?? {};
  if (error?.code === 'TOP_UP_LIMIT_REACHED' && details.dailyLimit) {
    const used = formatRupiah(details.usedToday ?? '0.00');
    return `Batas tambah dana virtual ${formatRupiah(details.dailyLimit)} per hari. Hari ini sudah terpakai ${used}.`;
  }
  if (error?.code === 'INSUFFICIENT_FUNDS')
    return transferIssueMessage({ code: 'INSUFFICIENT_FUNDS', available: details.available });
  if (error?.code === 'SERVICE_PAUSED')
    return 'Tambah dan tarik dana virtual sedang dihentikan sementara oleh admin simulasi.';
  return errorMessage(error);
}

/** ApiError → objek biasa, supaya aman dibawa sebagai params navigasi. */
export const plainError = (error) => ({
  status: error?.status ?? 0,
  code: error?.code ?? 'UNKNOWN_ERROR',
  details: error?.details,
  requestId: error?.requestId,
  retryAfter: error?.retryAfter,
});

/**
 * Untuk POST tanpa Idempotency-Key (postingan, balasan, pesan bantuan, kasus baru): apakah server mungkin
 * sudah menyimpan kiriman walau app tidak menerima jawaban. Bila ya, app tidak boleh menyarankan kirim ulang
 * begitu saja; pengguna diminta memeriksa daftar dulu (guide §8.1: tanpa kirim ulang otomatis).
 *
 * @param {any} error ApiError
 * @returns {boolean}
 */
export function isUncertainSend(error) {
  if (['TIMEOUT', 'NETWORK_ERROR', 'INVALID_RESPONSE', 'OUTCOME_UNCONFIRMED'].includes(error?.code)) return true;
  return error?.status >= 500 && error?.status !== 503;
}
