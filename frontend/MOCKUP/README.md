# BIONS Mobile — Developer Handoff

Snapshot desain tersimpan, 11 Desember 2026. Target implementasi yang tertulis di desain adalah React Native + TypeScript. Paket ini memakai versi sumber saat ekspor, termasuk lampiran aksesibilitas teks 115%. Retouch yang dibahas dalam chat belum diterapkan oleh pembuat paket ini.

## Mulai dari sini

1. Ekstrak seluruh ZIP.
2. Buka `02-Prototype/BIONS-Mobile.html` di browser untuk mencoba navigasi yang didukung ekspor.
3. Buka `01-Source/BIONS-Mobile.figcraft` di FigCraft untuk inspeksi layer, komponen, properti, dan prototipe lengkap.
4. Baca `06-Handoff/Daftar-Layar.md`, `06-Handoff/Catatan-Desain.md`, dan `06-Handoff/Panduan-Implementasi.md`.

## Isi paket

| Folder | Isi dan penggunaan |
| --- | --- |
| 01-Source | Desain editable `.figcraft` dan representasi JSON untuk inspeksi struktur |
| 02-Prototype | Prototipe HTML mandiri yang dapat dibuka offline |
| 03-Screens | Preview PNG per layar dan papan spesifikasi, nama berisi ID node untuk dicocokkan ke sumber |
| 04-Assets | Logo PNG dari folder aset proyek dan aset yang diekspor FigCraft. Periksa `asset-manifest.json` untuk pemetaan layer bila tersedia |
| 05-Tokens | Variables JSON dan design tokens DTCG dari file desain |
| 06-Handoff | Daftar layar, catatan sumber, panduan implementasi, manifest snapshot, dan batasan ekspor |

## Cara membaca prototipe

HTML hasil ekspor menggunakan gambar layar dengan area klik. Ekspor mendukung navigasi klik, kembali, dan tautan web. Scrolling, transisi, trigger selain klik, variables, serta overlay dapat memiliki batasan. Lihat `06-Handoff/Batasan-Ekspor.md` untuk hasil ekspor aktual. Gunakan prototipe native FigCraft sebagai acuan perilaku lengkap.

Tim membangun layar React Native dan integrasi backend secara terpisah. PNG berfungsi sebagai acuan visual. Gunakan aset terpisah untuk logo/ikon dan komponen native untuk teks, input, tombol, daftar, serta grafik.

## Status dan referensi

Semua uang, harga, dan order dalam desain adalah simulasi. Guide, spreadsheet fitur backend, dan PPT aset yang disebut pada catatan sumber merupakan referensi desain. Salinan dokumen referensi tersebut tidak disertakan dalam paket ini. Kontrak API aktual dan status implementasi backend perlu dikonfirmasi bersama tim backend.

File `.figcraft` pada paket adalah salinan byte-identik dari sumber tersimpan saat ekspor. SHA-256 sumber tercatat pada `06-Handoff/manifest.json`.
