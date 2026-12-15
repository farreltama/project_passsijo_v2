# Catatan dari desain sumber



Diekstrak dari snapshot 11 Desember 2026. Teks ini merekam keputusan yang tertulis dalam desain. Status backend perlu dikonfirmasi dengan pemilik API.



## 00 — Ringkasan dan catatan sumber



00 — Ringkasan dan catatan sumber

BIONS Mobile

Aplikasi latihan investasi (React Native + TypeScript). Invest: pasar sintetis dan order simulasi. Learn: riset terbit. Connect: komunitas belajar. Semua uang, harga, dan order adalah simulasi.

Sumber yang dibaca

•

BIONS-Frontend-Developer-Guide-NEW.md v1.2 (10 Des 2026): aturan produk, batasan mobile, token usulan.

BIONS Fitur Backend Ada dan Belum Ada.xlsx: 36 fitur, 44 halaman, 8 batasan. Dipakai untuk menentukan layar yang masuk.

Asset BIONS dan WONDR.pptx: logo BIONS asli (slide 1), promo aplikasi BIONS (pola Beli teal / Jual merah). Aset wondr hanya inspirasi.

8 tangkapan layar website BIONS (Beranda, Pasar, Portofolio, Dana virtual, Riset, Detail riset, Komunitas, Detail postingan).

Tidak ada OpenAPI atau API langsung yang diperiksa. Spreadsheet dan guide melaporkan kemampuan; keduanya bukan bukti integrasi berjalan.

Konflik dan keputusan

Estimasi biaya (brief) vs pratinjau biaya "Belum ada" (GAP-B05): tampil nilai order + "Biaya dihitung server". Tidak ada persen biaya tetap.

Pencarian saham "Belum ada" (GAP-B01): saring halaman ini saja, dengan keterangan.

Website punya toggle "Akun asli": tidak dibawa ke mobile agar tidak menyiratkan akun nyata.

Website memakai oranye untuk tautan dan tombol: mobile menahan oranye untuk satu aksi utama per layar; tautan teal.

Hex guide (#006885) ≠ warna sampel logo (#00494A, #00A9AA): teal merek mengikuti logo; lihat label asal warna di 01.

Imbal hasil % selalu null: "Belum tersedia", tidak pernah 0%.

Rujukan ke layar

Website Beranda → H1 Beranda (ringkasan saldo, pantauan, order terbuka, riset).

Website Pasar → I1 Pasar / I2 Pantauan (tabel → baris ringkas).

Website Portofolio + Dana virtual → I11 Portofolio, I17 Dana virtual.

Website Riset + detail → L1, L2. Website Komunitas + postingan → C1, C2.

Promo aplikasi BIONS (pptx) → bilah Beli/Jual di detail saham.

Strip limau "Mode simulasi" website → komponen Simulasi/Label di setiap layar.

Isi halaman

00 Ringkasan dan sumber
01 Fondasi
02 Komponen
03 Navigasi dan alur
04 Beranda
05 Investasi
06 Riset
07 Komunitas
08 Akun dan layar pendukung
09 State dan cek responsif
10 Prototipe, serah terima, dan usulan masa depan



## 01 — Fondasi



01 — Fondasi

Warna

Disampel: diukur dari file logo asli atau tangkapan website. Usulan: token kerja, bukan nilai merek resmi. Semua warna adalah variabel di koleksi "BIONS Mobile tokens".

ink/900

#14242A

Usulan

ink/700

#3E4E54

ink/500

#5C6C72

ink/300

#9AA8AC

line/default

#DFE6E7

line/strong

#C3CED0

bg/canvas

#F2F5F5

bg/surface

#FFFFFF

Standar

bg/sunken

#E9EEEF

teal/900

#00494A

Disampel

teal/700

#006A6B

teal/500

#00A9AA

teal/100

#D9EEED

teal/50

#EDF6F5

orange/600

#B94716

orange/50

#FBEDE6

lime/300

#DCEB6C

lime/100

#F2F8CE

gain/700

#087F67

gain/50

#E2F3EE

loss/700

#B42318

loss/50

#FCE9E7

amber/800

#7A4B00

amber/50

#FFF2D4

future/700

#5B3FA8

future/50

#EFEAFB

white

scrim

canvas/board

#E4E9EA

Tipografi: Verdana

Satu keluarga (Verdana, terpasang di FigCraft), enam ukuran: 28 angka besar, 20 judul, 16 subjudul, 15 isi, 13 kecil, 12 keterangan (11 hanya label tab). Bold hanya untuk: judul layar dan bagian, satu angka kunci per blok, label tombol dan tab aktif, Kode saham di daftar memakai Bold 13 (lebih kecil dari judul), agar tetap jadi jangkar pindai tanpa berat. Sisanya Regular; hierarki lewat warna (label abu-abu, nilai hitam, tautan teal). Angka Verdana lebar seragam sehingga kolom Rupiah sejajar.

Angka besar

28/34 Bold

Rp10.492.500,00

Judul

20/26 Bold

Tinjau order

Subjudul

16/22 Bold

Pantauan

Isi

15/22 Regular

Order simulasi diterima, menunggu dicocokkan

Kecil

13/18 Regular

Saham sintetis A, 10 lot

Keterangan

12/16 Regular

Harga sintetis per 10 Des 2026, 14.05 WIB

Label tab

11/14 Regular

Beranda  Investasi  Riset  Komunitas  Profil

Ruang, sudut, area sentuh

Ritme 4/8. Margin layar 20. Area sentuh minimum 44 (ikon), tombol 48. Sudut: 8 isian kecil, 12 tombol dan pemberitahuan, 16–20 permukaan ringkasan dan lembar bawah.

space/4 = 4

space/8 = 8

space/12 = 12

space/16 = 16

space/20 = 20

space/24 = 24

space/32 = 32

radius/8 = 8

radius/12 = 12

radius/16 = 16

radius/20 = 20

radius/pill = 999

Logo dan ikon

Logo dipotong dari aset asli tanpa mengubah warna dan proporsi. Simbol dipakai di header Beranda; logo lengkap di layar masuk. Logo tidak diletakkan di atas permukaan teal tua.

Ikon: Phosphor (MIT), gaya regular untuk tidak aktif, fill untuk aktif. Unduhan ikon di FigCraft dimatikan, jadi SVG resmi diimpor sebagai komponen Icon/*.



## 03 — Navigasi dan alur



03 — Navigasi dan alur

Bilah tab: lima tujuan

Layar akar memakai bilah tab. Layar bertumpuk (detail, order, dokumen) memakai header dengan tombol kembali dan menyembunyikan bilah tab. Alur order adalah layar penuh dengan tombol tutup. Penjelasan sekunder memakai lembar bawah.

Beranda

Ringkasan saldo → Portofolio

Pintasan: Pasar, Dana, Order, Dokumen

Pantauan → Detail saham

Lonceng → Notifikasi

Avatar → Profil

Investasi

Tab atas: Pasar / Portofolio / Order

Pasar: Semua saham, Pantauan saya

Detail saham → Beli / Jual

Portofolio → Jual, Dana virtual

Order → Detail order, batal sisa

Riset

Daftar riset terbit

Detail riset → lampiran PDF

Saham di tulisan → Detail saham

Komunitas

Feed Terbaru / Diikuti

Tulis postingan (ditinjau dulu)

Detail → Suka, Balas, Laporkan

Profil

Akun simulasi dan run

Dana virtual, Dokumen

Notifikasi, Pengaturan

Bantuan, Keluar

Perjalanan yang terhubung di prototipe

1. Temukan dan pantau

Pasar

DEMO-E

Bintang

Pilih daftar

Tersimpan

2. Beli

Detail DEMO-A

Beli

Tinjau

Mengirim

Diterima

Detail order

Batal sisa

Diproses

3. Jual dari posisi

Portofolio

Jual

Tinjau jual

Daftar order

4. Belajar

Detail riset

Buka DEMO-A

5. Komunitas

Postingan

Balas (keyboard)

Terkirim

Laporkan

Laporan terkirim

6. Masuk dan onboarding

Masuk

Kode perangkat

Persetujuan

Profil risiko

Akun siap

7. Hasil tidak pasti

Respons hilang

Memastikan

Periksa status

Order ditemukan

8. Dana virtual

Tambah dana

Selesai



## 10 — Prototipe dan serah terima



10 — Prototipe, serah terima, dan usulan masa depan

Kanan: usulan asisten riset AI, terpisah dan tidak terhubung ke prototipe.

Prototipe dan serah terima

Prototipe

•

Delapan titik mulai alur ada di panel Prototipe (lihat 03). Hasil order, isian, dan settle adalah skrip contoh, bukan bukti integrasi backend.

"Mengirim" lanjut otomatis setelah 1,4 detik untuk meniru respons server.

Lembar bawah dibuat sebagai layar komposit (latar redup + lembar). Ketuk latar redup untuk kembali.

Ikon info di label simulasi membuka penjelasan simulasi dari layar mana pun.

Implementasi React Native

SafeAreaView untuk area aman atas/bawah; bilah tab dengan @react-navigation/bottom-tabs; tumpukan dengan native-stack; alur order sebagai modal layar penuh.

Daftar instrumen dan order: FlatList dengan key stabil. Uang tetap string desimal; format Rupiah di helper bersama.

Keyboard: KeyboardAvoidingView agar bilah aksi naik di atas keyboard; inputMode="decimal" untuk harga/jumlah.

Teks: allowFontScaling aktif; uji 130% (lihat R4). Saldo panjang turun ke 24 pt sebelum membungkus.

Token: ekspor variabel "BIONS Mobile tokens" (FigCraft: Export variables, format JSON/DTCG).

Batas yang dijaga

Tidak ada chat AI, login pihak ketiga, biometrik, pemulihan akun, atau push di prototipe utama.

Gagal memuat saldo tidak menjadi Rp0. Riwayat grafik yang tidak ada tidak digambar.

Diterima ≠ terisi ≠ settle. Hasil tidak pasti: tidak ada tombol kirim ulang.

Tindakan perdagangan hanya mulai dari halaman saham atau posisi.

Staf/moderasi berada di luar aplikasi pelanggan.

Tidak ada di prototipe. Asisten AI belum dibangun (GAP-B04).

Tanya tentang riset ini

Kenapa order limit saya hanya terisi sebagian?

Order limit terisi hanya pada harga limit atau lebih baik. Jika volume di harga itu terbatas, sebagian lot terisi dan sisanya menunggu sampai pasar tutup.

Membaca order limit, versi 2, bagian "Isian sebagian itu normal"

Jawaban tidak berisi perintah beli/jual. Saham yang disebut menautkan ke halaman saham.

Konsep di luar cakupan: jawaban dengan sitasi ke versi riset yang terbit. Tanpa tombol kirim aktif di prototipe.

