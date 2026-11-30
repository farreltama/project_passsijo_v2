-- 07 Index untuk query utama + bukti plan (Lab sesi 23)
-- Index composite: kolom filter "=" dulu, kolom rentang (waktu) sesudahnya.

-- DROP INDEX IF EXISTS <awalan>_idx_<nama>;

-- Sebelum index
-- EXPLAIN PLAN SET STATEMENT_ID = '<AWALAN>_SEBELUM' FOR SELECT * FROM <awalan>_query_utama;
-- SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, '<AWALAN>_SEBELUM', 'BASIC +COST +ROWS'));

-- CREATE INDEX <awalan>_idx_<nama> ON <awalan>_<tabel_transaksi> (<kolom_filter>, <kolom_waktu>);

-- Sesudah index
-- EXPLAIN PLAN SET STATEMENT_ID = '<AWALAN>_SESUDAH' FOR SELECT * FROM <awalan>_query_utama;
-- SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, '<AWALAN>_SESUDAH', 'BASIC +COST +ROWS'));

-- DELETE FROM plan_table WHERE statement_id IN ('<AWALAN>_SEBELUM', '<AWALAN>_SESUDAH');
-- COMMIT;
