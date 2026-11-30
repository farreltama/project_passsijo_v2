-- 04 Test data untuk optimasi (Lab sesi 23)
-- Tabel transaksi utama group minimal 5.000 baris (disarankan 50.000) dengan penanda UJI.
-- PENTING: sebar ke banyak parent test (±500 akun/pembeli/kurir untuk test). Hasil test contoh: 6.000 baris di 10 parent
-- membuat optimizer tetap memilih full scan sehingga index tidak terpakai; 50.000 baris di 500 parent -> INDEX RANGE SCAN.
-- Pakai parent test terpisah (kode UJI) supaya laporan data SIM tidak berubah. Semua constraint tetap berlaku.

-- 1. Parent test
-- INSERT INTO <awalan>_<tabel_parent> (<kode>, ...)
-- SELECT '<KODE>-UJI-' || LPAD(LEVEL, 4, '0'), ...
-- FROM dual CONNECT BY LEVEL <= 500;

-- 2. Baris test di tabel transaksi utama
-- INSERT INTO <awalan>_<tabel_transaksi> (<kolom>, ...)
-- SELECT 'UJI-' || LPAD(n.lvl, 6, '0'),
--        i.<parent>_id,
--        TIMESTAMP '2025-01-01 08:00:00' + NUMTODSINTERVAL(MOD(n.lvl * 37, 455), 'DAY'),
--        ...
-- FROM (SELECT LEVEL AS lvl FROM dual CONNECT BY LEVEL <= 50000) n
-- JOIN <awalan>_<tabel_parent> i ON i.<kode> = '<KODE>-UJI-' || LPAD(MOD(n.lvl, 500) + 1, 4, '0');
-- COMMIT;

-- 3. Statistik
-- BEGIN DBMS_STATS.GATHER_TABLE_STATS(USER, '<AWALAN>_<TABEL_TRANSAKSI>'); END;
-- /
