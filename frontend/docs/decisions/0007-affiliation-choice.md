# ADR 0007 — Afiliasi penulis sebagai pilihan Ya/Tidak, otomatis dari portofolio

- **Status:** PROPOSED. Sudah ada di kode, menunggu review pemilik produk dan backend.
- **Tanggal:** 2026-12-21
- **Mengganti:** isian teks bebas "Kepentingan Anda" di form postingan dan balasan.
- **Terkait:** backend `POST /posts`, `PUT /posts/:postId`, `POST /posts/:postId/replies` (`conflictDisclosure`: teks wajib, paling panjang 500 karakter), `GET /accounts/:accountId/positions`

## Konteks
Penulis harus menyatakan afiliasinya dengan saham yang dibahas. Teks bebas membuat isinya beragam ("Tidak ada", "-", kalimat panjang) dan mudah diisi asal. Aplikasi sudah tahu saham apa saja yang dipegang di portofolio simulasi.

## Keputusan
1. **Form bertanya Ya / Tidak** (`AffiliationField` di `src/features/community/writingParts.jsx`). Afiliasi berarti memegang saham itu, dibayar untuk menulis, atau bekerja untuk emitennya.
2. **Jawaban awal mengikuti portofolio** (`src/features/community/affiliation.js`, `useHeldSymbols.js`).
   - Saham yang dipegang di run aktif dibaca dari `GET /accounts/:accountId/positions`.
   - Jawabannya "Ya" bila saham yang dipegang disebut di kode saham postingan atau di teksnya (sebagai kode utuh). Untuk balasan, kode saham postingan yang dibalas juga dihitung. Selain itu jawabannya "Tidak".
   - Sampai penulis memilih sendiri, pilihan ikut berubah bila saham baru disebut. Setelah penulis menekan salah satu (juga yang sudah tercentang), pilihannya tetap. Bila penulis memilih "Tidak" padahal memegang saham yang disebut, form mengingatkan.
   - Bila portofolio tidak dapat dibaca, tidak ada jawaban otomatis dan penulis wajib memilih.
3. **Kontrak backend tidak berubah.** Yang dikirim tetap teks, berupa kalimat tetap dalam bahasa penulis:
   - Ya: "Ya, penulis memegang DEMO-B." (saham yang dipegang dan disebut), atau "Ya, penulis punya afiliasi dengan saham yang dibahas."
   - Tidak: "Tidak ada afiliasi dengan saham yang dibahas."
4. **Postingan lama tetap bisa diedit.** Teks yang tersimpan dibaca kembali sebagai pilihan (`choiceOf`): "Tidak ada", "Penulis tidak memegang…", "None" dan kalimat "Tidak…" di atas menjadi Tidak, teks lain menjadi Ya. Menyimpan edit mengganti teks lama dengan kalimat pilihan itu.

## Konsekuensi
- Pembaca melihat kalimat yang seragam di "Kepentingan penulis".
- Halaman komunitas dan profil (yang membuka popup postingan) membaca posisi portofolio sekali.
- Backend tidak memeriksa kepemilikan. Bila nanti diperlukan, server sebaiknya menurunkan afiliasi sendiri dari posisi, bukan mempercayai kalimat dari klien.
- Tes: `src/features/community/affiliation.test.js` dan tiga tes di `src/app/pages/communityRoutes.test.jsx` (otomatis Ya, otomatis Tidak lalu dipilih sendiri, portofolio gagal dibaca).
