-- 06 Proses bisnis sebagai transaksi (Lab sesi 23) · BIONS ERD v1.1
-- Proses: Sari (akun 2, paper run 2) memasang order BELI BNSA 1 lot @ 5.300 untuk sesi 9 Maret 2026.
-- Satu transaksi = 3 perintah DML: buat order, cadangkan kas (reservasi), catat event SUBMITTED.
-- Tidak dipanggil 00-run-all.sql. Jalankan dengan F5 setelah 00-run-all.sql (aman diulang: hasil demo lama dihapus dulu).

-- Bersihkan hasil demo sebelumnya (child -> parent)
DELETE FROM bns_order_event WHERE order_id IN (SELECT order_id FROM bns_trade_order WHERE client_order_key LIKE 'SIM-ORD-DEMO-%');
DELETE FROM bns_order_reservation WHERE order_id IN (SELECT order_id FROM bns_trade_order WHERE client_order_key LIKE 'SIM-ORD-DEMO-%');
DELETE FROM bns_trade_order WHERE client_order_key LIKE 'SIM-ORD-DEMO-%';
COMMIT;

-- Skenario A: berhasil -> COMMIT
-- Sebelum: kas settle dan dana dicadangkan Sari
SELECT p.paper_run_id,
       SUM(CASE WHEN la.code = 'SETTLED_CASH' THEN CASE WHEN e.side = 'DEBIT' THEN e.amount ELSE -e.amount END ELSE 0 END) AS kas_settle,
       (SELECT COALESCE(SUM(r.reserved_cash), 0) FROM bns_order_reservation r JOIN bns_trade_order o ON o.order_id = r.order_id
         WHERE r.status = 'ACTIVE' AND o.paper_run_id = p.paper_run_id) AS dicadangkan
FROM bns_paper_run p
JOIN bns_ledger_account la ON la.paper_run_id = p.paper_run_id
JOIN bns_ledger_entry e ON e.ledger_account_id = la.ledger_account_id
JOIN bns_ledger_journal j ON j.journal_id = e.journal_id AND j.status = 'POSTED'
WHERE p.paper_run_id = 2
GROUP BY p.paper_run_id;
INSERT INTO bns_trade_order (account_id, paper_run_id, instrument_id, instrument_rule_id, fee_schedule_id, client_order_key, side, order_type, quantity, limit_price, status, submitted_at, time_in_force, session_id, expires_at)
VALUES (2, 2, 1, 1, 1, 'SIM-ORD-DEMO-A', 'BUY', 'LIMIT', 100, 5300, 'PENDING_ACK', TIMESTAMP '2026-03-09 02:01:00', 'DAY', (SELECT session_id FROM bns_trading_session WHERE venue_id = 1 AND session_date = DATE '2026-03-09'), (SELECT closes_at FROM bns_trading_session WHERE venue_id = 1 AND session_date = DATE '2026-03-09'));
INSERT INTO bns_order_reservation (order_id, cash_account_id, position_id, reserved_cash, reserved_quantity, status)
VALUES ((SELECT order_id FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-A'), 2, NULL, 530795, 0, 'ACTIVE');
INSERT INTO bns_order_event (order_id, event_key, sequence_no, event_type, occurred_at, payload)
VALUES ((SELECT order_id FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-A'), 'SIM-ORD-DEMO-A-E1', 1, 'SUBMITTED', TIMESTAMP '2026-03-09 02:01:00', '{"sim": true}');
COMMIT;
-- Sesudah: order, reservasi dan dana dicadangkan bertambah 530.795 (5.300.000 x 1 lot / 10 + estimasi biaya 0,15%)
SELECT o.client_order_key, o.status, r.reserved_cash, r.status AS status_reservasi FROM bns_trade_order o JOIN bns_order_reservation r ON r.order_id = o.order_id WHERE o.client_order_key = 'SIM-ORD-DEMO-A';
SELECT p.paper_run_id,
       SUM(CASE WHEN la.code = 'SETTLED_CASH' THEN CASE WHEN e.side = 'DEBIT' THEN e.amount ELSE -e.amount END ELSE 0 END) AS kas_settle,
       (SELECT COALESCE(SUM(r.reserved_cash), 0) FROM bns_order_reservation r JOIN bns_trade_order o ON o.order_id = r.order_id
         WHERE r.status = 'ACTIVE' AND o.paper_run_id = p.paper_run_id) AS dicadangkan
FROM bns_paper_run p
JOIN bns_ledger_account la ON la.paper_run_id = p.paper_run_id
JOIN bns_ledger_entry e ON e.ledger_account_id = la.ledger_account_id
JOIN bns_ledger_journal j ON j.journal_id = e.journal_id AND j.status = 'POSTED'
WHERE p.paper_run_id = 2
GROUP BY p.paper_run_id;

-- Skenario B: perintah kedua ditolak constraint -> ROLLBACK -> data kembali
INSERT INTO bns_trade_order (account_id, paper_run_id, instrument_id, instrument_rule_id, fee_schedule_id, client_order_key, side, order_type, quantity, limit_price, status, submitted_at, time_in_force, session_id, expires_at)
VALUES (2, 2, 1, 1, 1, 'SIM-ORD-DEMO-B', 'BUY', 'LIMIT', 100, 5300, 'PENDING_ACK', TIMESTAMP '2026-03-09 02:01:00', 'DAY', (SELECT session_id FROM bns_trading_session WHERE venue_id = 1 AND session_date = DATE '2026-03-09'), (SELECT closes_at FROM bns_trading_session WHERE venue_id = 1 AND session_date = DATE '2026-03-09'));
-- Expected: ORA-02290 (CK_BNS_ORDER_RESERVATION_AMOUNTS)
INSERT INTO bns_order_reservation (order_id, cash_account_id, position_id, reserved_cash, reserved_quantity, status)
VALUES ((SELECT order_id FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-B'), 2, NULL, -530795, 0, 'ACTIVE');
ROLLBACK;
-- Hasil 0: order ikut dibatalkan
SELECT COUNT(*) AS order_demo_b FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-B';
SELECT COUNT(*) AS baris_bermasalah FROM bns_cek_validasi;
