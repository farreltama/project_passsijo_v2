# Panduan implementasi BIONS Mobile

## Alur kerja tim

Mulai dengan variables pada `05-Tokens` serta komponen dalam seksi 02 desain. Buat pemetaan token ke theme TypeScript dan komponen bersama untuk tombol, input, tab, header, kartu saldo, baris instrumen, badge status, dan notifikasi.

Implementasikan satu alur lengkap lebih dahulu, dari Beranda ke Detail saham, Isi order, Tinjau order, Hasil, dan Detail order. Cocokkan state backend dengan tampilan sebelum meneruskan seluruh layar.

## Aturan produk dari desain

- Mode simulasi tampil jelas pada layar aplikasi.
- Uang menggunakan string desimal dalam transport dan format Rupiah melalui helper bersama.
- Status diterima, terisi, terisi sebagian, dan settlement memiliki makna berbeda. Teks serta aksi mengikuti status dari server.
- Saat hasil pengiriman tidak pasti, lakukan pengecekan status. Jaga idempotensi bersama backend sebelum menyediakan mekanisme pengiriman ulang.
- Saldo yang gagal dimuat tampil sebagai error. Imbal hasil yang belum tersedia tampil sesuai state kosong.
- Pencarian lokal, ketersediaan indeks, biaya, rentang harga, dan validasi order mengikuti kemampuan yang tercantum di desain dan kontrak backend yang telah diverifikasi.
- Riset menampilkan versi terbit. Komunitas mencakup state peninjauan dan pelaporan.
- Usulan asisten riset AI berada dalam bagian konsep masa depan. Tim perlu keputusan produk tersendiri sebelum mengimplementasikannya.

## Navigasi dan layout

Gunakan bottom tabs untuk lima tujuan utama dan native stack untuk detail. Alur order menggunakan modal layar penuh. Hormati safe area atas/bawah. Daftar menggunakan key stabil.

Konten di atas bilah aksi tetap harus dapat digulir hingga baris terakhir terbaca. Sesuaikan padding bawah dengan tinggi bilah aksi dan safe area. Saat keyboard tampil, pastikan input aktif serta aksi utama tetap terjangkau.

Ikuti ukuran dan token dari snapshot terbaru. Uji lebar 360 dan 430 serta pembesaran teks, termasuk lampiran 115% dalam file. Periksa juga pengaturan ukuran teks perangkat yang lebih besar selama QA. Perubahan font untuk platform tertentu memerlukan pemeriksaan ulang wrapping, tinggi baris, dan angka Rupiah.

## Aset dan tipografi

Logo PNG di folder aset berasal dari folder proyek. Ikon vector hasil ekspor tersedia sebagai SVG. Nama berbasis hash dapat dipetakan melalui manifest aset. Sebagian ekspor mencatat penyesuaian di layer yang perlu diterapkan dalam kode.

Gunakan keluarga font yang tercatat di desain. Konfirmasi ketersediaan serta izin distribusi font sebelum membundelkannya ke aplikasi. Periksa lisensi ikon dan aset sebelum rilis.

## Checklist penerimaan

- Lima tab utama, tombol kembali, tutup, dan semua perjalanan pada daftar prototipe dapat dijalankan.
- Nominal panjang, label multibaris, teks besar, keyboard, dan safe area tidak menutupi kontrol atau informasi penting.
- State loading, kosong, error, offline, validasi, dan hasil order tidak pasti ditangani.
- Hasil implementasi dibandingkan dengan PNG layar pada perangkat yang sama ukurannya.
- Kontrak API, otorisasi, validasi server, dan status transaksi diuji oleh tim pengembang.

Panduan ini menjelaskan handoff desain. Paket tidak memuat source aplikasi React Native atau bukti integrasi API berjalan.
