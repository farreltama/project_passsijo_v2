-- 03 Test invalid input (Lab sesi 22)
-- Minimal 3 perintah yang HARUS ditolak database. Tulis kode ORA dan nama constraint yang seharusnya muncul.
-- Tidak dipanggil 00-run-all.sql. Jalankan terpisah dengan F5 setelah 00-run-all.sql.

-- 1. <aturan>. Expected: ORA-02290 (ck_<awalan>_...)
-- UPDATE ... ;
-- 2. <aturan>. Expected: ORA-00001 (uq_<awalan>_...)
-- INSERT INTO ... ;
-- 3. <aturan>. Expected: ORA-02291 atau ORA-02292 (fk_<awalan>_...)
-- DELETE FROM ... ;

ROLLBACK;
