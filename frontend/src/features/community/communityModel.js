import { formatInstant } from '../../utils/dates.js';
import { POST_LIMITS } from '../../utils/postContract.js';
import { describeWriteError } from '../profile/profileModel.js';

/** Words of the community screens. Pure: no React, no store, no request. Nothing of the server's own error text is ever shown. */

const GONE = 'Postingan ini sudah tidak tersedia.';
const LOCKED = 'Tulisan ini tidak dapat diubah lagi.';

const REFUSALS = {
  TOO_MANY_POSTS: 'Anda sudah menulis 10 kali dalam satu jam terakhir. Tunggu dulu, lalu kirim lagi. Tulisan Anda tetap ada di sini.',
  SERVICE_PAUSED: 'Menulis di komunitas sedang dijeda sementara. Tulisan Anda tetap ada di sini.',
  BLOCKED: 'Anda tidak dapat membalas postingan ini.',
  POST_NOT_FOUND: GONE,
  POST_NOT_PUBLISHED: GONE,
  CANNOT_REPLY_TO_REPLY: 'Balas postingannya, bukan balasannya.',
  NOT_YOUR_POST: LOCKED,
  POST_NOT_EDITABLE: LOCKED,
};

/** What could not be sent, by what was being written: a post, a reply, or a change of either. */
const FAILED = { post: 'Postingan belum terkirim. Coba lagi sebentar lagi.', reply: 'Balasan belum terkirim. Coba lagi sebentar lagi.', edit: 'Perubahan belum tersimpan. Coba lagi sebentar lagi.' };

/** createPost and createReply have no idempotency key: the customer has to look before sending again. An edit names its revision, so it can be sent again. */
const UNCERTAIN = {
  post: 'Belum pasti apakah postingan Anda terkirim. Periksa daftar postingan dulu: mengirim lagi bisa membuatnya tampil dua kali.',
  reply: 'Belum pasti apakah balasan Anda terkirim. Periksa daftar balasan dulu: mengirim lagi bisa membuatnya tampil dua kali.',
  edit: 'Belum pasti apakah perubahan tersimpan. Coba lagi: mengulang tidak akan menggandakannya.',
};

/** A picture that was uploaded but can not be attached (any more): it is said at the picture, where it can be changed. */
const PICTURE_REFUSED = 'Gambar ini tidak dapat dipakai lagi. Hapus gambarnya, lalu pilih gambar lagi.';
const PICTURE_CODES = ['FILE_NOT_USABLE', 'FILE_ALREADY_USED', 'FILE_NOT_FOUND', 'FILE_WRONG_PURPOSE', 'FILE_UNAVAILABLE', 'FILE_MISSING'];

/** Why a picture could not be uploaded (POST /uploads). Nothing of the server's own text is shown. */
const UPLOAD_REFUSALS = {
  FILE_TOO_LARGE: 'Gambar terlalu besar untuk server. Pilih gambar yang lebih kecil.',
  EMPTY_FILE: 'File gambar ini kosong. Pilih gambar lain.',
  UNSUPPORTED_FILE_TYPE: 'File ini bukan gambar PNG, JPG, atau WebP. Pilih gambar lain.',
  FILE_TYPE_MISMATCH: 'Isi file ini tidak cocok dengan jenis gambarnya. Pilih gambar lain.',
  TOO_MANY_UPLOADS: 'Anda sudah mengunggah terlalu banyak file dalam satu jam. Coba lagi nanti, atau kirim tanpa gambar.',
  UPLOADS_DISABLED: 'Unggah gambar belum tersedia saat ini. Anda tetap bisa mengirim tanpa gambar.',
  SERVICE_PAUSED: 'Unggah gambar sedang dijeda sementara. Anda tetap bisa mengirim tanpa gambar.',
};

/** @param {any} error the failure of POST /uploads */
export function describeUploadProblem(error) {
  if (Object.hasOwn(UPLOAD_REFUSALS, error?.code ?? '')) return UPLOAD_REFUSALS[error.code];
  if (['PROFILE_REQUIRED', 'CUSTOMERS_ONLY', 'TOKEN_EXPIRED'].includes(error?.code)) return describeWriteError(error);
  return 'Gambar belum terunggah. Coba unggah lagi.';
}

const UNKNOWN = {
  topics: 'Ada topik yang sudah tidak tersedia. Pilih topik lain.',
  symbols: 'Ada kode saham yang tidak dikenal. Periksa lagi penulisannya.',
};

function describeRestriction(error) {
  let end;
  try {
    end = formatInstant(error.details?.values?.until); // null: no end is known
  } catch {
    end = null;
  }
  return `Moderator membatasi akun Anda untuk menulis di komunitas${end === null ? '' : ` sampai ${end}`}.`;
}

/**
 * The failure of sending a post, a reply or an edit, per field; `form` when it is about none of them.
 * @param {any} error
 * @param {'post' | 'reply' | 'edit'} what
 */
export function describeWritingProblem(error, what) {
  const problems = {};
  for (const issue of error?.details?.fieldErrors ?? []) {
    const field = String(issue.field ?? '').split('.')[0]; // the server names one code or topic of a list: "symbols.0"
    if (Object.hasOwn(UNKNOWN, field)) problems[field] = UNKNOWN[field];
    else if (field === 'attachments') problems.attachments = PICTURE_REFUSED;
    else if (Object.hasOwn(POST_LIMITS, field)) problems[field] = `${POST_LIMITS[field].label} tidak dapat dikirim. Perpendek atau ubah.`;
  }
  if (Object.keys(problems).length > 0) return problems;
  if (error?.code === 'COMMUNITY_RESTRICTED') return { form: describeRestriction(error) };
  if (PICTURE_CODES.includes(error?.code)) return { attachments: PICTURE_REFUSED };
  if (Object.hasOwn(REFUSALS, error?.code ?? '')) return { form: REFUSALS[error.code] };
  if (error?.outcomeUncertain) return { form: UNCERTAIN[what] };
  if (['PROFILE_REQUIRED', 'CUSTOMERS_ONLY', 'TOKEN_EXPIRED'].includes(error?.code) || error?.status === 429) return { form: describeWriteError(error) };
  return { form: FAILED[what] };
}

/** What became of something that was just sent: at once visible, or first looked at by a moderator. */
export function describeSent(post, what) {
  const held = post.status !== 'PUBLISHED';
  if (what === 'edit') return held ? 'Perubahan tersimpan dan menunggu pemeriksaan moderator.' : 'Perubahan tersimpan.';
  const noun = what === 'reply' ? 'Balasan' : 'Postingan';
  return held ? `${noun} Anda menunggu pemeriksaan moderator. Sampai selesai, hanya Anda yang bisa melihatnya.` : `${noun} Anda sudah terbit.`;
}

/** The feed with nothing in it, by what was asked for. */
export function describeEmptyFeed({ scope, topic }) {
  if (scope === 'following' && topic === null) return { title: 'Belum ada postingan dari orang yang Anda ikuti.', description: 'Buka profil penulis dari daftar Terbaru, lalu pilih Ikuti.' };
  if (topic !== null) return { title: 'Belum ada postingan dengan pilihan ini.', description: 'Pilih topik lain, atau tampilkan semua topik.' };
  return { title: 'Belum ada postingan.', description: 'Jadilah yang pertama menulis.' };
}
