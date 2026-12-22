# Uji Alur Penuh BIONS Mobile (Tahap 22)

Daftar ini dipakai saat menguji app di HP lewat Expo Go sebelum demo. Centang setiap butir. Bila ada yang gagal, catat layar, langkah, dan pesan yang muncul. **Jangan** mencatat kata sandi atau kode.

## 1. Persiapan

### Backend (`backend`, branch `main`)

1. Nyalakan Docker Desktop. Pastikan database dan Mailpit jalan (`docker ps`). Mailpit dibuka di http://localhost:8025.
2. Bila database baru dibangun ulang, jalankan `npm run seed:dev`. Perintah ini juga membuka kunci user demo yang salah kata sandi 5 kali.
3. Buka dua terminal di `backend`:
   - `npm run dev` (API)
   - `npm run worker:dev` (harga, pencocokan order, settlement, dokumen)
4. Cek di browser laptop: `http://localhost:3000/docs` terbuka, dan worker sehat di http://localhost:3101/health/ready.

> Kata sandi user demo = `DEV_DEMO_PASSWORD` di `backend/.env`. Bila login demo selalu 401, isi nilai itu tidak cocok dengan yang dipakai saat `seed:dev`; jalankan `seed:dev` lagi.

### App (`mobile/bions-mobile`)

1. Cek IP laptop dengan `ipconfig` (Wi-Fi, IPv4). Isi `.env`: `EXPO_PUBLIC_API_BASE_URL=http://<IP-laptop>:3000`, tanpa `/api/v1` (app menambahkannya sendiri).
2. Jalankan `npx expo start -c`. Opsi `-c` wajib setelah `.env` atau dependensi berubah. Bila HP tidak bisa memuat app, set `REACT_NATIVE_PACKAGER_HOSTNAME=<IP-laptop>` dulu.
3. Dari browser HP, buka `http://<IP-laptop>:3000/docs`. Bila tidak terbuka, jaringan memblokir antarperangkat; pakai hotspot HP.
4. HP dan laptop di jaringan yang sama. Expo Go memakai versi SDK 58.

## 2. Alur utama (akun demo)

| No | Langkah | Yang diharapkan | ✓ |
| --- | --- | --- | --- |
| 1 | Login user demo | Perangkat baru meminta kode; kode ada di Mailpit | |
| 2 | Masukkan kode | Masuk ke Beranda; label Simulasi terlihat | |
| 3 | Beranda: kartu saldo, Pantauan, Riset terbaru, pintasan | Saldo mulai tertutup; tombol mata membuka angka dari server, juga di Portofolio | |
| 3a | Buka saldo, pindah ke app lain, lalu kembali | Saldo tertutup di Beranda dan Portofolio sampai tombol mata ditekan lagi | |
| 4 | Investasi → Pasar → pilih saham | Detail saham, grafik, aturan | |
| 5 | Beli → isi harga dan lot → Tinjau | Estimasi dari `GET /orders/estimate` | |
| 6 | Kirim | Hasil "Order diterima" (atau QUEUED di luar jam bursa) | |
| 7 | Buka Detail order → Batal sisa | Status berubah hanya setelah server mengonfirmasi | |
| 8 | Investasi → Order | Order tadi muncul dengan status nyata; jumlah di Terbuka/Selesai untuk seluruh run | |
| 9 | Investasi → Portofolio → Jual | Batas jumlah = saham yang bisa dijual | |
| 10 | Profil → Dana virtual → Tambah dana → Tinjau → Kirim | Berhasil; kas di Beranda bertambah | |
| 11 | Riset → buka satu riset → buka PDF | Lembar bagikan/buka HP muncul | |
| 12 | Komunitas: tekan pensil atau kotak "Bagikan ide" | Pertama kali: diminta membuat profil komunitas (handle) | |
| 13 | Tulis postingan (isi + pengungkapan kepentingan) → Posting | Kembali ke feed dengan toast; bila ditinjau moderator, label "Menunggu tinjauan" | |
| 14 | Buka postingan orang lain → Suka → Ikuti → Tulis balasan | Jumlah suka dari server; tombol jadi "Mengikuti"; balasan muncul | |
| 15 | Titik tiga → Laporkan → pilih alasan | Toast "Laporan terkirim. Terima kasih, …" | |
| 16 | Tab Diikuti | Hanya postingan dari yang diikuti | |
| 17 | Profil → Dokumen | Daftar dokumen; filter jalan; dokumen Siap bisa dibuka | |
| 18 | Dokumen → Minta laporan bulan lalu | Status Menunggu lalu Siap (atau pesan periode belum selesai) | |
| 19 | Profil → Bantuan → Buat kasus → kirim pesan | Kasus baru terbuka; pesan muncul | |
| 20 | Profil → Pengaturan → Sembunyikan saldo | Saldo Beranda dan Portofolio tertutup lagi setiap pindah layar; tetap tersimpan setelah login ulang | |
| 21 | Pengaturan → saklar notifikasi | Saklar terkunci tidak bisa diubah; perubahan tersimpan | |
| 22 | Pengaturan → Perangkat → cabut perangkat lain | Konfirmasi, lalu perangkat hilang dari daftar | |
| 23 | Profil → Persetujuan → ubah persetujuan opsional | Tersimpan; syarat layanan tidak bisa dicabut dari app | |
| 24 | Notifikasi → tap setiap jenis | Membuka layar yang sesuai (order, dokumen, postingan, kasus, perangkat) | |
| 25 | Profil → Keluar | Konfirmasi, lalu langsung kembali ke Login | |
| 25a | Matikan Wi-Fi HP, lalu Profil → Keluar | Langsung ke Login, dengan pesan bahwa server belum memastikan sesi lama berakhir | |

## 3. Pengguna baru (onboarding)

| No | Langkah | Yang diharapkan | ✓ |
| --- | --- | --- | --- |
| 1 | Login → "Belum punya akun? Daftar" | Form daftar | |
| 2 | Isi username, email, kata sandi ≥15 karakter → Daftar | Kode dikirim ke Mailpit → layar kode | |
| 3 | Beranda → "Buka akun simulasi" | Langkah 1 dari 3: persetujuan | |
| 4 | Centang syarat layanan → Lanjut | Langkah 2: profil risiko, satu pertanyaan per layar | |
| 5 | Tombol kembali di tengah kuesioner | Mundur satu pertanyaan, bukan keluar | |
| 6 | Jawab semua → Kirim | Langkah 3: modal virtual dan profil risiko dari server | |
| 7 | "Mulai di Beranda" | Beranda menampilkan saldo awal | |
| 8 | Daftar lagi dengan username yang sama | Pesan "Nama pengguna ini sudah dipakai." | |

## 4. Hasil tidak pasti (S8a–c)

| No | Langkah | Yang diharapkan | ✓ |
| --- | --- | --- | --- |
| 1 | Di Tinjau order, matikan Wi-Fi HP lalu tekan Kirim | Pesan "hasil belum pasti"; tidak ada kirim ulang otomatis | |
| 2 | Nyalakan Wi-Fi, tekan "Periksa status sekarang" | Order yang sama ditemukan; **hanya satu order** di daftar | |
| 3 | Ulangi di Dana virtual | Satu transfer, bukan dua | |
| 4 | Ulangi di Tulis postingan dan Bantuan | Draf tidak hilang; pesan meminta cek dulu sebelum kirim lagi | |
| 5 | Matikan API saat layar terbuka | Pemberitahuan offline/basi; tidak ada Rp0 palsu | |

## 5. Di luar jam bursa

Jam bursa: Senin–Kamis 09:00–12:00 dan 13:30–15:50 WIB; Jumat 09:00–11:30 dan 14:00–15:50 WIB.

- [ ] Order baru berstatus `QUEUED` dan ditampilkan apa adanya, tanpa disebut "terisi".
- [ ] Batal order QUEUED langsung melepas dana yang ditahan.

## 6. Pemeriksaan umum

- [ ] Tidak ada layar merah (red box) atau peringatan kuning di Expo Go.
- [ ] Log Metro tidak berisi `console.error`, token, kata sandi, atau kode.
- [ ] Label Simulasi ada di setiap layar.
- [ ] Ukuran teks HP diperbesar (Pengaturan HP → Ukuran font maks.): teks tidak terpotong.
- [ ] Tombol mudah ditekan (minimal 48 dp).
- [ ] Mode gelap HP tidak merusak tampilan.
- [ ] Diuji di Android dan iOS (bila ada).

## 7. Bila gagal

Lihat `docs/RENCANA-KERJA.md` §11 "Pemecahan masalah". Keterbatasan yang memang belum dibuat ada di §10, jadi tidak perlu dilaporkan sebagai bug.
