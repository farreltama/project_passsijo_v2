-- 05 View laporan untuk dashboard dan backend (Lab sesi 23)
-- Nama view WAJIB persis: <awalan>_lap_ringkasan, <awalan>_lap_tanpa_pasangan, <awalan>_cek_validasi, <awalan>_query_utama.

-- 1. Laporan ringkasan untuk dashboard: JOIN minimal 2 tabel ALP group + GROUP BY (filter data UJI bila perlu)
-- CREATE OR REPLACE VIEW <awalan>_lap_ringkasan AS
-- SELECT ... FROM <awalan>_<tabel_1> a JOIN <awalan>_<tabel_2> b ON b.<fk> = a.<pk> GROUP BY ...;

-- 2. Data tanpa pasangan: LEFT JOIN ... WHERE <child>.<pk> IS NULL (atau NOT EXISTS), hasil minimal 1 baris
-- CREATE OR REPLACE VIEW <awalan>_lap_tanpa_pasangan AS SELECT ...;

-- 3. Validasi: tampilkan HANYA data yang melanggar aturan bisnis. Data sehat = 0 baris.
-- CREATE OR REPLACE VIEW <awalan>_cek_validasi AS SELECT ...;

-- 4. Query yang paling sering dipakai aplikasi, apa adanya, WHERE berisi nilai contoh (filter "=" + rentang waktu)
-- CREATE OR REPLACE VIEW <awalan>_query_utama AS
-- SELECT ... FROM <awalan>_<tabel_transaksi> t
-- WHERE t.<kolom_filter> = <nilai contoh>
--   AND t.<kolom_waktu> >= TIMESTAMP '2026-03-01 00:00:00'
--   AND t.<kolom_waktu> <  TIMESTAMP '2026-04-01 00:00:00';

-- Tampilkan hasilnya
-- SELECT * FROM <awalan>_lap_ringkasan;
-- SELECT * FROM <awalan>_lap_tanpa_pasangan;
-- SELECT COUNT(*) AS baris_bermasalah FROM <awalan>_cek_validasi;
-- SELECT * FROM <awalan>_query_utama;
