/**
 * Spacing, radius, dan ukuran sentuh. Kelipatan 4/8, margin layar 20 (guide §5.2).
 * Sumber nilai: variabel space/* dan radius/* di file v2.
 */
export const space = {
  s4: 4,
  s8: 8,
  s12: 12,
  s16: 16,
  s20: 20,
  s24: 24,
  s32: 32,
};

export const radius = {
  r8: 8,
  r12: 12,
  r16: 16,
  r20: 20,
  /** Bentuk kapsul. */
  pill: 999,
};

/** Margin horizontal layar. */
export const screenMargin = 20;

/**
 * Target sentuh minimum untuk semua elemen yang bisa ditekan (keputusan 9A).
 * Yang diperbesar hanya area tekan, bukan gambar ikon.
 */
export const minTouchSize = 48;

/** Tinggi kotak isian sesuai file v2. */
export const inputHeight = 52;

/** Tinggi header layar (frame A2). */
export const headerHeight = 52;

/** Kotak kode verifikasi: lebar 48, tinggi 56 (frame A2). */
export const codeBoxHeight = 56;
