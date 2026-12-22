/**
 * Palet warna BIONS Mobile. Satu sumber: komponen tidak boleh memakai hex sendiri.
 *
 * Sumber: koleksi variabel "BIONS Mobile tokens" di BIONS-Mobile-v1-retouched-v2.figcraft
 * (kecuali yang ditandai).
 * - Nilai yang sama di guide §5.2 dan file v2: text, gain, loss, canvas, surface, line.
 * - primary dan teal: keputusan pemilik desain (menggantikan nilai di guide v0.3).
 * - PROVISIONAL: simulasi. Guide dan file v2 berbeda, belum diputuskan.
 */
export const colors = {
  /** Aksi utama (satu per layar). Keputusan pemilik desain. */
  primary: '#F26522',
  /** Teks di atas primary. Catatan: kontras putih di #F26522 sekitar 3,1:1 (di bawah 4,5:1). */
  onPrimary: '#FFFFFF',

  /** Teal merek. Keputusan pemilik desain. Belum dipakai di atom. */
  teal: '#1A9E92',

  /** Tautan teks, mis. "Daftar" dan "Lihat semua" (color/teal/700). */
  link: '#1B5F5B',

  /** Kartu saldo, tab aktif, ikon pintasan (color/teal/900). */
  tealDark: '#124A4B',
  /** Garis pembatas dan kerangka di kartu saldo (color/teal/700). */
  tealLine: '#1B5F5B',
  /** Teks sekunder di atas kartu saldo, latar avatar (color/teal/100). */
  tealSoft: '#D1ECE9',
  /** Lingkaran pintasan, latar badge proses (color/teal/50). */
  tealTint: '#E2F4F1',
  /**
   * Latar kotak pintasan Beranda: empat warna berdekatan di sekitar teal merek (bukan dari file v2,
   * permintaan pemilik desain 2026-12-22). Ikon di atasnya tetap tealDark.
   */
  shortcutTeal: '#C4E8E2',
  shortcutMint: '#CDEBD6',
  shortcutSky: '#C9E4EE',
  shortcutLime: '#E0EDBE',
  /** Segmen "Dana ditahan" di bar komposisi Portofolio (bukan dari file v2, 2026-12-22). */
  limeDeep: '#A9C93F',
  /** Penanda jumlah notifikasi belum dibaca (color/orange/600). */
  badge: '#B3420E',

  /** Teks utama (color/ink/900). */
  text: '#14242A',
  /** Teks sekunder (color/ink/700). */
  textMuted: '#3E4E54',
  /** Teks tersier, mis. keterangan kecil (color/ink/500). */
  textSubtle: '#5C6C72',

  /** Untung (color/gain/700). Selalu disertai tanda + atau teks, tidak hanya warna. */
  gain: '#087F67',
  /** Rugi (color/loss/700). Selalu disertai tanda − atau teks, tidak hanya warna. */
  loss: '#B42318',
  /** Peringatan (color/amber/800). */
  amber: '#7A4B00',
  /** Latar badge untung/berhasil (color/gain/50). */
  gainTint: '#E2F3EE',
  /** Latar galat, mis. kartu saldo gagal (color/loss/50). */
  lossTint: '#FCE9E7',
  /** Latar badge peringatan (color/amber/50). */
  amberTint: '#FFF2D4',

  /** Label Simulasi. PROVISIONAL: file v2 #D6EC6A (color/lime/300); guide #DCEB6C. */
  simulasi: '#D6EC6A',

  /** Latar layar (color/bg/canvas). */
  canvas: '#F2F5F5',
  /** Latar kartu dan input (color/bg/surface). */
  surface: '#FFFFFF',
  /** Latar area tenggelam, mis. skeleton (color/bg/sunken). */
  sunken: '#E9EEEF',
  /** Garis tipis (color/line/default). */
  line: '#DFE6E7',
  /** Garis tegas, mis. border input (color/line/strong). */
  lineStrong: '#C3CED0',
};
