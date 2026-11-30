-- 06 Proses bisnis sebagai transaksi (Lab sesi 23)
-- Satu proses bisnis aplikasi group berisi minimal 2 perintah DML.
-- Tidak dipanggil 00-run-all.sql. Jalankan dengan F5 setelah 00-run-all.sql.

-- Skenario A: berhasil -> COMMIT (tampilkan data sebelum dan sesudah)
-- SELECT ... ;
-- INSERT INTO ... ;
-- UPDATE ... ;
-- COMMIT;
-- SELECT ... ;

-- Skenario B: perintah kedua sengaja ditolak constraint (catat kode ORA) -> ROLLBACK -> buktikan data kembali
-- INSERT INTO ... ;
-- UPDATE ... ;   -- expected ORA-.....
-- ROLLBACK;
-- SELECT ... ;
-- SELECT COUNT(*) AS baris_bermasalah FROM <awalan>_cek_validasi;
