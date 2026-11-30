-- 04 Test data untuk optimasi (Lab sesi 23) · BIONS ERD v1.1
-- Tabel transaksi utama: BNS_TRADE_ORDER, 50,000 baris bertanda UJI, tersebar ke 500 akun test (±100 order per akun).
-- Parent test terpisah (username uji.*, label UJI-*) dengan id eksplisit 100001-100500 supaya query utama bisa memakai nilai contoh tetap.
-- Status order test: EXPIRED / CANCELED / REJECTED tanpa eksekusi, sehingga BNS_CEK_VALIDASI tetap 0 baris dan laporan data SIM tidak berubah.

-- 1. Parent test: pengguna, akun simulasi, paper run
INSERT INTO bns_app_users (user_id, username, password_hash, role, status, email_normalized)
SELECT 100000 + g.lvl, 'uji.' || LPAD(g.lvl, 4, '0'), 'HASH-SIMULASI-BUKAN-PASSWORD', 'CUSTOMER', 'ACTIVE', 'uji.' || LPAD(g.lvl, 4, '0') || '@example.com'
FROM (SELECT LEVEL AS lvl FROM dual CONNECT BY LEVEL <= 500) g;

INSERT INTO bns_investment_account (account_id, user_id, account_mode, base_currency, status, label)
SELECT 100000 + g.lvl, 100000 + g.lvl, 'PAPER', 'IDR', 'ACTIVE', 'UJI-' || LPAD(g.lvl, 4, '0')
FROM (SELECT LEVEL AS lvl FROM dual CONNECT BY LEVEL <= 500) g;

INSERT INTO bns_paper_run (paper_run_id, account_id, dataset_id, engine_version, rules_version, seed, status, started_at, cash_availability_policy)
SELECT 100000 + g.lvl, 100000 + g.lvl, 1, 'SIM-ENGINE-1.1', 'SIM-RULES-1.1', g.lvl, 'ACTIVE', TIMESTAMP '2025-01-01 00:00:00', 'SETTLED_ONLY'
FROM (SELECT LEVEL AS lvl FROM dual CONNECT BY LEVEL <= 500) g;

-- 2. Baris test di tabel transaksi utama: hari bursa 2025-01-02 s.d. 2026-03-31, jam sesi, saham 1-5 (DGTL disuspensi tidak dipakai)
INSERT INTO bns_trade_order (account_id, paper_run_id, instrument_id, instrument_rule_id, fee_schedule_id, client_order_key, side, order_type,
                             quantity, limit_price, status, submitted_at, version, time_in_force, session_id, expires_at, terminal_reason_code)
SELECT 100001 + MOD(n.lvl, 500),
       100001 + MOD(n.lvl, 500),
       1 + MOD(n.lvl, 5),
       1 + MOD(n.lvl, 5),
       1,
       'UJI-' || LPAD(n.lvl, 6, '0'),
       CASE WHEN MOD(n.lvl, 3) = 0 THEN 'SELL' ELSE 'BUY' END,
       'LIMIT',
       100 * (1 + MOD(n.lvl, 20)),
       CASE 1 + MOD(n.lvl, 5) WHEN 1 THEN 5300 WHEN 2 THEN 6150 WHEN 3 THEN 3120 WHEN 4 THEN 8775 ELSE 1385 END,
       CASE MOD(n.lvl, 3) WHEN 0 THEN 'EXPIRED' WHEN 1 THEN 'CANCELED' ELSE 'REJECTED' END,
       s.opens_at + NUMTODSINTERVAL(MOD(n.lvl * 7, 400), 'MINUTE'),
       0,
       'DAY',
       s.session_id,
       s.closes_at,
       CASE MOD(n.lvl, 3) WHEN 0 THEN 'SESSION_END' WHEN 1 THEN 'CUSTOMER_CANCEL' ELSE 'PRICE_OUTSIDE_LIMIT' END
FROM (SELECT LEVEL AS lvl FROM dual CONNECT BY LEVEL <= 50000) n
CROSS JOIN (SELECT COUNT(*) AS jml FROM bns_trading_session
            WHERE venue_id = 1 AND opens_at IS NOT NULL AND session_date < DATE '2026-04-01') k
JOIN (SELECT session_id, opens_at, closes_at, ROW_NUMBER() OVER (ORDER BY session_date) AS rn
      FROM bns_trading_session
      WHERE venue_id = 1 AND opens_at IS NOT NULL AND session_date < DATE '2026-04-01') s
  ON s.rn = MOD(n.lvl * 37, k.jml) + 1;
COMMIT;

-- 3. Statistik
BEGIN DBMS_STATS.GATHER_TABLE_STATS(USER, 'BNS_TRADE_ORDER'); END;
/
BEGIN DBMS_STATS.GATHER_TABLE_STATS(USER, 'BNS_INVESTMENT_ACCOUNT'); END;
/
