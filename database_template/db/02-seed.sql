-- 02 Data contoh (Lab sesi 22)
-- Minimal 3 baris per tabel, data simulasi saja: kode bertanda SIM, email example.com,
-- password_hash berisi teks placeholder (mis. 'HASH-SIMULASI-BUKAN-PASSWORD').
-- Siapkan juga satu data parent yang sengaja belum punya pasangan (dipakai laporan sesi 23).

-- INSERT INTO <awalan>_<tabel_parent> (...) VALUES (...);
-- INSERT INTO <awalan>_<tabel_child> (..., <parent>_id)
--   VALUES (..., (SELECT <parent>_id FROM <awalan>_<tabel_parent> WHERE <kode> = '<KODE-SIM-01>'));
-- COMMIT;
