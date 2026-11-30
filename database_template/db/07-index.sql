-- 07 Index untuk query utama + bukti plan (Lab sesi 23) · BIONS ERD v1.1
-- Index composite: kolom filter "=" (account_id) dulu, kolom rentang waktu (submitted_at) sesudahnya.
-- Catatan desain: unique key order disusun (client_order_key, account_id) supaya tidak "diam-diam" melayani query ini sebelum index dibuat.

DROP INDEX IF EXISTS bns_idx_order_akun_waktu;

-- Sebelum index
EXPLAIN PLAN SET STATEMENT_ID = 'BNS_SEBELUM' FOR SELECT * FROM bns_query_utama;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'BNS_SEBELUM', 'BASIC +COST +ROWS'));

CREATE INDEX bns_idx_order_akun_waktu ON bns_trade_order (account_id, submitted_at);

-- Sesudah index
EXPLAIN PLAN SET STATEMENT_ID = 'BNS_SESUDAH' FOR SELECT * FROM bns_query_utama;
SELECT * FROM TABLE(DBMS_XPLAN.DISPLAY(NULL, 'BNS_SESUDAH', 'BASIC +COST +ROWS'));

DELETE FROM plan_table WHERE statement_id IN ('BNS_SEBELUM', 'BNS_SESUDAH');
COMMIT;
