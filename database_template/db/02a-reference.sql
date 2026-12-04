-- 02a Data referensi · BIONS ERD v1.1 · dibuat otomatis dari tools/seed_v11.py (REFERENCE_TABLES)
-- Data yang dibutuhkan aplikasi untuk berjalan: peran, kalender bursa + fase sesi, saham dan aturannya,
-- data pasar simulasi (harga awal), kebijakan simulasi, jadwal biaya, kebijakan persetujuan, katalog.
-- TIDAK berisi pengguna, akun, order, atau postingan (panduan developer D17). Baris di sini tidak pernah
-- menunjuk tabel data demo (generator menolak bila ada), jadi file ini bisa dimuat sendiri lewat 00-run-reference.sql.
-- Pengguna staf pertama dibuat dengan `npm run staff:create` (backend), bukan dari file SQL.
-- Id eksplisit di bawah 1000 (identity mulai 1001). Waktu dalam UTC (WIB = UTC+7).

-- BNS_ROLE
INSERT INTO bns_role (role_id, code, description) VALUES (1, 'CUSTOMER', 'Nasabah aplikasi');
INSERT INTO bns_role (role_id, code, description) VALUES (2, 'MODERATOR', 'Meninjau laporan komunitas');
INSERT INTO bns_role (role_id, code, description) VALUES (3, 'SUPPORT', 'Menangani kasus nasabah');
INSERT INTO bns_role (role_id, code, description) VALUES (4, 'RESEARCH_PUBLISHER', 'Menerbitkan riset');
INSERT INTO bns_role (role_id, code, description) VALUES (5, 'COMPLIANCE', 'Meninjau audit dan konten bersponsor');
INSERT INTO bns_role (role_id, code, description) VALUES (6, 'TRADING_OPS', 'Menangani pengecualian order');
INSERT INTO bns_role (role_id, code, description) VALUES (7, 'AI_OPS', 'Mengelola kemampuan dan evaluasi AI');
INSERT INTO bns_role (role_id, code, description) VALUES (8, 'SECURITY_OPS', 'Mengelola insiden dan kontrol layanan');
INSERT INTO bns_role (role_id, code, description) VALUES (9, 'ADMIN', 'Administrator akses');
-- BNS_CONSENT_POLICY
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (1, 'PORTFOLIO_AI', 1, 'sim://policy/portfolio_ai/v1', '499e489fa0623db4777e81854544e36f15e21d4b70773ba6929973df0bd9fafe', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (2, 'WONDR_IDENTITY_SHARE', 1, 'sim://policy/wondr_identity_share/v1', '000869e198343b969166f90fe13ef740830d1dcb55dda71ee0d35158f91621af', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (3, 'WONDR_PORTFOLIO_DISPLAY', 1, 'sim://policy/wondr_portfolio_display/v1', '146e7a86ca2f71171d13a6e3e9928c92f2295999771ac7aa20cd241cf48c6a06', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (4, 'TERMS_ACCEPTANCE', 1, 'sim://policy/terms_acceptance/v1', 'f118c65f40330e36518daef7e726442afd26ab6ceb6fdc6390d5552eba96118b', TIMESTAMP '2026-01-01 00:00:00', 'TERMS');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (5, 'OPTIONAL_ANALYTICS', 1, 'sim://policy/optional_analytics/v1', 'c9f3b173ef4e8b6c3bc70928f643d0aaa82b90e3a0064ca2856a8852a5541e8e', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (6, 'MARKETING_COMMUNICATIONS', 1, 'sim://policy/marketing_communications/v1', '1876cd534ebab491e53f18f73839396c9d770ea8ed501a1c3b0713529bfa887b', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
INSERT INTO bns_consent_policy (consent_policy_id, purpose_code, version, text_uri, text_sha256, published_at, policy_kind) VALUES (7, 'ACCOUNT_LINK', 1, 'sim://policy/account_link/v1', '21192f0b7f43f0d9f00f0a3256e89bce4dc0653cf2529b3e24c2f4cc79068d0e', TIMESTAMP '2026-01-01 00:00:00', 'CONSENT');
-- BNS_VENUE
INSERT INTO bns_venue (venue_id, code, name, time_zone, calendar_version) VALUES (1, 'SIM-IDX', 'Bursa Simulasi BNS (SIM)', 'Asia/Jakarta', 'DEMO-2026.12');
INSERT INTO bns_venue (venue_id, code, name, time_zone, calendar_version) VALUES (2, 'SIM-REPLAY', 'Replay data historis (SIM)', 'Asia/Jakarta', 'DEMO-2026.12');
INSERT INTO bns_venue (venue_id, code, name, time_zone, calendar_version) VALUES (3, 'SIM-SANDBOX', 'Venue uji integrasi (SIM)', 'Asia/Jakarta', 'DEMO-2026.12');

-- Kalender bursa simulasi untuk venue 1: setiap hari 2025-01-01 s.d. 2027-12-31 (1095 baris).
-- Sabtu/Minggu dan hari libur demo (2025-12-25, 2025-12-31, 2026-01-01, 2026-12-25, 2026-12-31, 2027-01-01, 2027-12-31) tutup. Jam sesi 09:00-16:00 WIB = 02:00-09:00 UTC.
INSERT INTO bns_trading_session (session_id, venue_id, session_date, is_settlement_day, opens_at, closes_at)
SELECT c.n, 1, c.d,
       CASE WHEN c.tutup = 1 THEN 0 ELSE 1 END,
       CASE WHEN c.tutup = 1 THEN NULL ELSE CAST(c.d AS TIMESTAMP) + INTERVAL '2' HOUR END,
       CASE WHEN c.tutup = 1 THEN NULL ELSE CAST(c.d AS TIMESTAMP) + INTERVAL '9' HOUR END
FROM (SELECT LEVEL AS n, DATE '2025-01-01' + LEVEL - 1 AS d,
             CASE WHEN MOD((DATE '2025-01-01' + LEVEL - 1) - DATE '2024-12-30', 7) >= 5
                    OR (DATE '2025-01-01' + LEVEL - 1) IN (DATE '2025-12-25', DATE '2025-12-31', DATE '2026-01-01', DATE '2026-12-25', DATE '2026-12-31', DATE '2027-01-01', DATE '2027-12-31') THEN 1 ELSE 0 END AS tutup
      FROM dual CONNECT BY LEVEL <= 1095) c;
-- Id kalender melewati 1000, jadi identity dilanjutkan dari id terbesar supaya baris baru dari aplikasi tidak bentrok.
ALTER TABLE bns_trading_session MODIFY session_id GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH LIMIT VALUE);

-- BNS_SESSION_PHASE
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (1, 426, 'PRE_OPENING', 1, TIMESTAMP '2026-03-02 01:45:00', TIMESTAMP '2026-03-02 02:00:00', 1, 0);
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (2, 426, 'SESSION_1', 2, TIMESTAMP '2026-03-02 02:00:00', TIMESTAMP '2026-03-02 05:00:00', 1, 1);
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (3, 426, 'BREAK', 3, TIMESTAMP '2026-03-02 05:00:00', TIMESTAMP '2026-03-02 06:30:00', 1, 0);
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (4, 426, 'SESSION_2', 4, TIMESTAMP '2026-03-02 06:30:00', TIMESTAMP '2026-03-02 08:50:00', 1, 1);
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (5, 426, 'PRE_CLOSING', 5, TIMESTAMP '2026-03-02 08:50:00', TIMESTAMP '2026-03-02 09:00:00', 1, 0);
INSERT INTO bns_session_phase (session_phase_id, session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching) VALUES (6, 426, 'POST_TRADING', 6, TIMESTAMP '2026-03-02 09:00:00', TIMESTAMP '2026-03-02 09:15:00', 0, 0);

-- Fase intraday untuk setiap hari bursa yang belum punya fase (baris eksplisit di atas tetap dipakai).
-- Senin-Kamis: pra-pembukaan 08:45, sesi 1 09:00-12:00, istirahat, sesi 2 13:30-15:50, pra-penutupan, pasca-perdagangan 16:00-16:15 WIB.
-- Jumat: sesi 1 09:00-11:30, sesi 2 14:00-15:50 WIB. Id diisi identity (mulai 1001).
INSERT INTO bns_session_phase (session_id, phase_code, sequence_no, starts_at, ends_at, accepts_orders, allows_matching)
SELECT s.session_id, p.phase_code, p.seq,
       CAST(s.session_date AS TIMESTAMP) + NUMTODSINTERVAL(CASE WHEN MOD(s.session_date - DATE '2024-12-30', 7) = 4 THEN p.jumat_mulai ELSE p.mulai END, 'MINUTE'),
       CAST(s.session_date AS TIMESTAMP) + NUMTODSINTERVAL(CASE WHEN MOD(s.session_date - DATE '2024-12-30', 7) = 4 THEN p.jumat_selesai ELSE p.selesai END, 'MINUTE'),
       p.terima_order, p.matching
FROM bns_trading_session s
CROSS JOIN (SELECT 'PRE_OPENING' AS phase_code, 1 AS seq, 105 AS mulai, 120 AS selesai, 105 AS jumat_mulai, 120 AS jumat_selesai, 1 AS terima_order, 0 AS matching FROM dual
            UNION ALL SELECT 'SESSION_1' AS phase_code, 2 AS seq, 120 AS mulai, 300 AS selesai, 120 AS jumat_mulai, 270 AS jumat_selesai, 1 AS terima_order, 1 AS matching FROM dual
            UNION ALL SELECT 'BREAK' AS phase_code, 3 AS seq, 300 AS mulai, 390 AS selesai, 270 AS jumat_mulai, 420 AS jumat_selesai, 1 AS terima_order, 0 AS matching FROM dual
            UNION ALL SELECT 'SESSION_2' AS phase_code, 4 AS seq, 390 AS mulai, 530 AS selesai, 420 AS jumat_mulai, 530 AS jumat_selesai, 1 AS terima_order, 1 AS matching FROM dual
            UNION ALL SELECT 'PRE_CLOSING' AS phase_code, 5 AS seq, 530 AS mulai, 540 AS selesai, 530 AS jumat_mulai, 540 AS jumat_selesai, 1 AS terima_order, 0 AS matching FROM dual
            UNION ALL SELECT 'POST_TRADING' AS phase_code, 6 AS seq, 540 AS mulai, 555 AS selesai, 540 AS jumat_mulai, 555 AS jumat_selesai, 0 AS terima_order, 0 AS matching FROM dual) p
WHERE s.venue_id = 1 AND s.opens_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM bns_session_phase x WHERE x.session_id = s.session_id);

-- BNS_INSTRUMENT
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (1, 1, 'BNSA', 'PT Bank Nusa Sentosa Tbk (SIM)', 'EQUITY', 'IDR', 'ACTIVE');
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (2, 1, 'BMDK', 'PT Bank Mandala Kencana Tbk (SIM)', 'EQUITY', 'IDR', 'ACTIVE');
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (3, 1, 'TLNK', 'PT Telenusa Indonesia Tbk (SIM)', 'EQUITY', 'IDR', 'ACTIVE');
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (4, 1, 'PNGN', 'PT Pangan Nusantara Tbk (SIM)', 'EQUITY', 'IDR', 'ACTIVE');
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (5, 1, 'SURY', 'PT Surya Energi Hijau Tbk (SIM)', 'EQUITY', 'IDR', 'ACTIVE');
INSERT INTO bns_instrument (instrument_id, venue_id, symbol, name, asset_type, currency, status) VALUES (6, 1, 'DGTL', 'PT Digital Nusa Teknologi Tbk (SIM)', 'EQUITY', 'IDR', 'SUSPENDED');
-- BNS_INSTRUMENT_RULE
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (1, 1, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (2, 2, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (3, 3, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (4, 4, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (5, 5, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
INSERT INTO bns_instrument_rule (instrument_rule_id, instrument_id, effective_from, effective_to, lot_size, price_step_rules, settlement_days, price_limit_method, price_limit_parameters, rule_source_reference) VALUES (6, 6, TIMESTAMP '2025-01-01 00:00:00', NULL, 100, '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}', 2, 'TABLE_BY_PRICE_BAND', '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}', 'SIM rule book v1 (simulasi)');
-- BNS_INSTRUMENT_SUSPENSION
INSERT INTO bns_instrument_suspension (instrument_suspension_id, instrument_id, starts_at, ends_at, scope, reason_code, source_reference, recorded_at) VALUES (1, 6, TIMESTAMP '2026-02-27 02:00:00', NULL, 'FULL', 'LISTING_OBLIGATION', 'SIM-ANN-0006', TIMESTAMP '2026-02-27 02:05:00');
INSERT INTO bns_instrument_suspension (instrument_suspension_id, instrument_id, starts_at, ends_at, scope, reason_code, source_reference, recorded_at) VALUES (2, 1, TIMESTAMP '2025-08-12 02:00:00', TIMESTAMP '2025-08-13 02:00:00', 'REGULAR_MARKET', 'UNUSUAL_ACTIVITY', 'SIM-ANN-0001', TIMESTAMP '2025-08-12 02:03:00');
INSERT INTO bns_instrument_suspension (instrument_suspension_id, instrument_id, starts_at, ends_at, scope, reason_code, source_reference, recorded_at) VALUES (3, 5, TIMESTAMP '2025-11-03 02:00:00', TIMESTAMP '2025-11-04 02:00:00', 'FULL', 'ANNOUNCEMENT', 'SIM-ANN-0005', TIMESTAMP '2025-11-03 02:02:00');
-- BNS_SECTOR
INSERT INTO bns_sector (sector_id, code, name, classification_scheme, scheme_version) VALUES (1, 'SIM-FIN-BANK', 'Keuangan — Bank', 'SIM-SECTOR', '1');
INSERT INTO bns_sector (sector_id, code, name, classification_scheme, scheme_version) VALUES (2, 'SIM-TEL', 'Telekomunikasi', 'SIM-SECTOR', '1');
INSERT INTO bns_sector (sector_id, code, name, classification_scheme, scheme_version) VALUES (3, 'SIM-CONS', 'Barang Konsumen Primer', 'SIM-SECTOR', '1');
INSERT INTO bns_sector (sector_id, code, name, classification_scheme, scheme_version) VALUES (4, 'SIM-ENE', 'Energi', 'SIM-SECTOR', '1');
INSERT INTO bns_sector (sector_id, code, name, classification_scheme, scheme_version) VALUES (5, 'SIM-TECH', 'Teknologi', 'SIM-SECTOR', '1');
-- BNS_INSTRUMENT_SECTOR_ASSIGNMENT
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (1, 1, 1, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (2, 2, 1, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (3, 3, 2, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (4, 4, 3, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (5, 5, 4, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
INSERT INTO bns_instrument_sector_assignment (instrument_sector_assignment_id, instrument_id, sector_id, valid_from, valid_to, source_reference) VALUES (6, 6, 5, DATE '2025-01-01', NULL, 'SIM-SECTOR v1');
-- BNS_LISTING_BOARD
INSERT INTO bns_listing_board (board_id, code, name, description, source_reference) VALUES (1, 'SIM-MAIN', 'Papan Utama (SIM)', 'Papan untuk emiten besar dengan rekam jejak panjang (makna simulasi).', 'SIM board list v1');
INSERT INTO bns_listing_board (board_id, code, name, description, source_reference) VALUES (2, 'SIM-DEV', 'Papan Pengembangan (SIM)', 'Papan untuk emiten yang sedang berkembang (makna simulasi).', 'SIM board list v1');
INSERT INTO bns_listing_board (board_id, code, name, description, source_reference) VALUES (3, 'SIM-WATCH', 'Papan Pemantauan Khusus (SIM)', 'Papan untuk saham dengan kondisi khusus (makna simulasi).', 'SIM board list v1');
-- BNS_INSTRUMENT_BOARD_ASSIGNMENT
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (1, 1, 1, DATE '2025-01-01', NULL, 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (2, 2, 1, DATE '2025-01-01', NULL, 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (3, 3, 1, DATE '2025-01-01', NULL, 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (4, 4, 1, DATE '2025-01-01', NULL, 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (5, 5, 2, DATE '2025-01-01', NULL, 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (6, 6, 2, DATE '2025-01-01', DATE '2026-02-27', 'SIM board list v1');
INSERT INTO bns_instrument_board_assignment (instrument_board_assignment_id, instrument_id, board_id, valid_from, valid_to, source_reference) VALUES (7, 6, 3, DATE '2026-02-27', NULL, 'SIM board list v1');
-- BNS_SPECIAL_NOTATION
INSERT INTO bns_special_notation (notation_id, code, description, definition_version, source_reference) VALUES (1, 'X', 'Saham dalam papan pemantauan khusus (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa');
INSERT INTO bns_special_notation (notation_id, code, description, definition_version, source_reference) VALUES (2, 'M', 'Ada permohonan perkara terkait emiten (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa');
INSERT INTO bns_special_notation (notation_id, code, description, definition_version, source_reference) VALUES (3, 'E', 'Ekuitas negatif pada laporan terakhir (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa');
-- BNS_INSTRUMENT_NOTATION_ASSIGNMENT
INSERT INTO bns_instrument_notation_assignment (instrument_notation_assignment_id, instrument_id, notation_id, valid_from, valid_to, source_reference, is_simulated) VALUES (1, 6, 1, DATE '2026-02-27', NULL, 'SIM-ANN-0006', 1);
INSERT INTO bns_instrument_notation_assignment (instrument_notation_assignment_id, instrument_id, notation_id, valid_from, valid_to, source_reference, is_simulated) VALUES (2, 6, 2, DATE '2026-02-27', NULL, 'SIM-ANN-0006', 1);
INSERT INTO bns_instrument_notation_assignment (instrument_notation_assignment_id, instrument_id, notation_id, valid_from, valid_to, source_reference, is_simulated) VALUES (3, 6, 3, DATE '2025-11-01', NULL, 'SIM-ANN-0007', 1);
-- BNS_MARKET_DATASET
INSERT INTO bns_market_dataset (dataset_id, name, data_mode, provider_name, license_reference, allowed_uses, valid_until) VALUES (1, 'SIM harga sintetis 2025-2026', 'SYNTHETIC', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": true, "ai": true}', NULL);
INSERT INTO bns_market_dataset (dataset_id, name, data_mode, provider_name, license_reference, allowed_uses, valid_until) VALUES (2, 'SIM replay historis', 'HISTORICAL', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": true, "ai": false}', NULL);
INSERT INTO bns_market_dataset (dataset_id, name, data_mode, provider_name, license_reference, allowed_uses, valid_until) VALUES (3, 'SIM feed tertunda 15 menit', 'DELAYED', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": false, "ai": false}', TIMESTAMP '2027-01-01 00:00:00');
-- BNS_MARKET_QUOTE
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (1, 1, 1, 'SIM-Q-0001', TIMESTAMP '2026-03-02 02:05:00', TIMESTAMP '2026-03-02 02:05:01', 5300, 5275, 5300, 2, 'TRADING', 1001);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (2, 1, 3, 'SIM-Q-0002', TIMESTAMP '2026-03-02 02:06:00', TIMESTAMP '2026-03-02 02:06:01', 3120, 3110, 3120, 2, 'TRADING', 1002);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (3, 1, 4, 'SIM-Q-0003', TIMESTAMP '2026-03-02 02:07:00', TIMESTAMP '2026-03-02 02:07:01', 8775, 8750, 8775, 2, 'TRADING', 1003);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (4, 1, 1, 'SIM-Q-0004', TIMESTAMP '2026-03-05 03:00:00', TIMESTAMP '2026-03-05 03:00:01', 5400, 5375, 5400, NULL, 'TRADING', 1004);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (5, 1, 5, 'SIM-Q-0005', TIMESTAMP '2026-03-02 07:00:00', TIMESTAMP '2026-03-02 07:00:01', 1380, 1375, 1380, 4, 'TRADING', 1005);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (6, 1, 2, 'SIM-Q-0006', TIMESTAMP '2026-03-02 02:08:00', TIMESTAMP '2026-03-02 02:08:01', 6150, 6125, 6150, 2, 'TRADING', 1006);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (7, 1, 5, 'SIM-Q-0007', TIMESTAMP '2026-03-06 08:59:00', TIMESTAMP '2026-03-06 08:59:01', 1385, 1380, 1385, NULL, 'TRADING', 1007);
INSERT INTO bns_market_quote (quote_id, dataset_id, instrument_id, source_event_key, observed_at, received_at, last_price, bid_price, ask_price, session_phase_id, trading_status, source_sequence) VALUES (8, 1, 1, 'SIM-Q-0008', TIMESTAMP '2026-03-06 08:59:00', TIMESTAMP '2026-03-06 08:59:01', 5400, 5375, 5400, NULL, 'TRADING', 1008);
-- BNS_MARKET_DAILY_BAR
INSERT INTO bns_market_daily_bar (market_daily_bar_id, instrument_id, dataset_id, session_id, revision_no, open_price, high_price, low_price, close_price, previous_close, volume, frequency, turnover, limit_reference_price, upper_limit, lower_limit, instrument_rule_id, is_final, available_at) VALUES (1, 1, 1, 426, 1, 5225, 5325, 5200, 5300, 5225, 48210300, 12480, 255514590000, 5225, 6525, 3925, 1, 1, TIMESTAMP '2026-03-02 09:30:00');
INSERT INTO bns_market_daily_bar (market_daily_bar_id, instrument_id, dataset_id, session_id, revision_no, open_price, high_price, low_price, close_price, previous_close, volume, frequency, turnover, limit_reference_price, upper_limit, lower_limit, instrument_rule_id, is_final, available_at) VALUES (2, 3, 1, 426, 1, 3180, 3190, 3100, 3120, 3190, 66004500, 15310, 206734000000, 3190, 3985, 2395, 3, 1, TIMESTAMP '2026-03-02 09:30:00');
INSERT INTO bns_market_daily_bar (market_daily_bar_id, instrument_id, dataset_id, session_id, revision_no, open_price, high_price, low_price, close_price, previous_close, volume, frequency, turnover, limit_reference_price, upper_limit, lower_limit, instrument_rule_id, is_final, available_at) VALUES (3, 4, 1, 426, 1, 8700, 8800, 8675, 8775, 8700, 7412900, 3982, 64884000000, 8700, 10440, 6960, 4, 1, TIMESTAMP '2026-03-02 09:30:00');
INSERT INTO bns_market_daily_bar (market_daily_bar_id, instrument_id, dataset_id, session_id, revision_no, open_price, high_price, low_price, close_price, previous_close, volume, frequency, turnover, limit_reference_price, upper_limit, lower_limit, instrument_rule_id, is_final, available_at) VALUES (4, 6, 1, 426, 1, NULL, NULL, NULL, NULL, 156, 0, 0, 0, 156, 210, 102, 6, 1, TIMESTAMP '2026-03-02 09:30:00');
-- BNS_MARKET_INDEX
INSERT INTO bns_market_index (index_id, code, name, venue_id, methodology_reference) VALUES (1, 'SIMCOMP', 'Indeks Komposit Simulasi', 1, 'SIM index methodology v1');
INSERT INTO bns_market_index (index_id, code, name, venue_id, methodology_reference) VALUES (2, 'SIMBANK', 'Indeks Perbankan Simulasi', 1, 'SIM index methodology v1');
INSERT INTO bns_market_index (index_id, code, name, venue_id, methodology_reference) VALUES (3, 'SIM30', 'Indeks 30 Saham Likuid Simulasi', 1, 'SIM index methodology v1');
-- BNS_INDEX_DAILY_BAR
INSERT INTO bns_index_daily_bar (index_daily_bar_id, index_id, dataset_id, session_id, revision_no, open_level, high_level, low_level, close_level, previous_close, available_at) VALUES (1, 1, 1, 426, 1, 7210.5, 7245.1, 7190.2, 7231.8, 7210.5, TIMESTAMP '2026-03-02 09:30:00');
INSERT INTO bns_index_daily_bar (index_daily_bar_id, index_id, dataset_id, session_id, revision_no, open_level, high_level, low_level, close_level, previous_close, available_at) VALUES (2, 2, 1, 426, 1, 1530.2, 1541, 1525.4, 1538.9, 1530.2, TIMESTAMP '2026-03-02 09:30:00');
INSERT INTO bns_index_daily_bar (index_daily_bar_id, index_id, dataset_id, session_id, revision_no, open_level, high_level, low_level, close_level, previous_close, available_at) VALUES (3, 3, 1, 426, 1, 980.1, 985.7, 976.3, 983.2, 980.1, TIMESTAMP '2026-03-02 09:30:00');
-- BNS_ORDER_BOOK_SNAPSHOT
INSERT INTO bns_order_book_snapshot (book_snapshot_id, instrument_id, dataset_id, observed_at, received_at, source_sequence, depth_count, is_complete) VALUES (1, 1, 1, TIMESTAMP '2026-03-02 02:05:00', TIMESTAMP '2026-03-02 02:05:01', 5001, 2, 1);
INSERT INTO bns_order_book_snapshot (book_snapshot_id, instrument_id, dataset_id, observed_at, received_at, source_sequence, depth_count, is_complete) VALUES (2, 3, 1, TIMESTAMP '2026-03-02 02:06:00', TIMESTAMP '2026-03-02 02:06:01', 5002, 2, 1);
INSERT INTO bns_order_book_snapshot (book_snapshot_id, instrument_id, dataset_id, observed_at, received_at, source_sequence, depth_count, is_complete) VALUES (3, 4, 1, TIMESTAMP '2026-03-02 02:07:00', TIMESTAMP '2026-03-02 02:07:01', 5003, 2, 0);
-- BNS_ORDER_BOOK_LEVEL
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (1, 1, 'BID', 1, 5275, 3000, 5);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (2, 1, 'BID', 2, 5250, 4000, 6);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (3, 1, 'ASK', 1, 5300, 5000, 7);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (4, 1, 'ASK', 2, 5325, 6000, 8);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (5, 2, 'BID', 1, 3110, 6000, 5);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (6, 2, 'BID', 2, 3100, 8000, 6);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (7, 2, 'ASK', 1, 3120, 10000, 7);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (8, 2, 'ASK', 2, 3130, 12000, 8);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (9, 3, 'BID', 1, 8750, 9000, 5);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (10, 3, 'BID', 2, 8725, 12000, 6);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (11, 3, 'ASK', 1, 8775, 15000, 7);
INSERT INTO bns_order_book_level (order_book_level_id, book_snapshot_id, side, level_no, price, quantity, order_count) VALUES (12, 3, 'ASK', 2, 8800, 18000, 8);
-- BNS_FINANCIAL_METRIC_DEFINITION
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (1, 'REVENUE', 'Pendapatan', 'CURRENCY', 'Pendapatan (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (2, 'NET_INCOME', 'Laba bersih', 'CURRENCY', 'Laba bersih (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (3, 'EQUITY', 'Ekuitas', 'CURRENCY', 'Ekuitas (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (4, 'EPS', 'Laba per saham', 'PER_SHARE', 'Laba per saham (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (5, 'BVPS', 'Nilai buku per saham', 'PER_SHARE', 'Nilai buku per saham (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (6, 'SHARES_OUTSTANDING', 'Saham beredar', 'SHARES', 'Saham beredar (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (7, 'TOTAL_DEBT', 'Utang berbunga (pinjaman + obligasi)', 'CURRENCY', 'Utang berbunga (pinjaman + obligasi) (definisi simulasi).', 'NON_BANK', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (8, 'DPS', 'Dividen per saham (12 bulan)', 'PER_SHARE', 'Dividen per saham (12 bulan) (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (9, 'ROE', 'ROE = laba bersih disetahunkan ÷ ekuitas rata-rata', 'PERCENT', 'ROE = laba bersih disetahunkan ÷ ekuitas rata-rata (definisi simulasi).', 'ALL', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (10, 'NIM', 'Net interest margin', 'PERCENT', 'Net interest margin (definisi simulasi).', 'BANK', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (11, 'NPL_GROSS', 'NPL gross', 'PERCENT', 'NPL gross (definisi simulasi).', 'BANK', 'SIM-DEF-1');
INSERT INTO bns_financial_metric_definition (metric_definition_id, code, name, unit_type, description, applicability, definition_version) VALUES (12, 'CAR', 'Rasio kecukupan modal', 'PERCENT', 'Rasio kecukupan modal (definisi simulasi).', 'BANK', 'SIM-DEF-1');
-- BNS_DIVIDEND_EVENT
INSERT INTO bns_dividend_event (dividend_event_id, instrument_id, dataset_id, source_event_key, revision_no, announcement_date, cum_date, ex_date, record_date, payment_date, amount_per_share, currency, status) VALUES (1, 4, 2, 'SIM-DIV-PNGN-2026I', 1, DATE '2026-11-20', DATE '2026-12-03', DATE '2026-12-04', DATE '2026-12-07', DATE '2026-12-18', 125, 'IDR', 'ANNOUNCED');
INSERT INTO bns_dividend_event (dividend_event_id, instrument_id, dataset_id, source_event_key, revision_no, announcement_date, cum_date, ex_date, record_date, payment_date, amount_per_share, currency, status) VALUES (2, 1, 2, 'SIM-DIV-BNSA-2025F', 1, DATE '2026-03-20', DATE '2026-04-08', DATE '2026-04-09', DATE '2026-04-13', DATE '2026-04-30', 285.5, 'IDR', 'ANNOUNCED');
INSERT INTO bns_dividend_event (dividend_event_id, instrument_id, dataset_id, source_event_key, revision_no, announcement_date, cum_date, ex_date, record_date, payment_date, amount_per_share, currency, status) VALUES (3, 3, 2, 'SIM-DIV-TLNK-2025F', 2, DATE '2026-03-25', NULL, NULL, NULL, NULL, NULL, 'IDR', 'REVISED');
-- BNS_SIMULATION_POLICY
INSERT INTO bns_simulation_policy (simulation_policy_id, version_code, status, effective_from, starting_cash, max_top_up_per_day, max_order_value, settlement_local_minute, quote_interval_seconds, max_quote_age_seconds, min_lots_per_tick, max_lots_per_tick, fill_price_rule, price_model) VALUES (1, 'SIM-RULES-1.0', 'RETIRED', TIMESTAMP '2025-10-01 00:00:00', 0, 100000000, 1000000000, 1020, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', '{"model": "RANDOM_WALK", "max_steps_per_move": 2, "move_probability": 0.3, "bid_offset_steps": 1, "phases": ["SESSION_1", "SESSION_2"], "clamp_to_price_limits": true, "opening_auction": false}');
INSERT INTO bns_simulation_policy (simulation_policy_id, version_code, status, effective_from, starting_cash, max_top_up_per_day, max_order_value, settlement_local_minute, quote_interval_seconds, max_quote_age_seconds, min_lots_per_tick, max_lots_per_tick, fill_price_rule, price_model) VALUES (2, 'SIM-RULES-1.1', 'RETIRED', TIMESTAMP '2026-03-01 00:00:00', 0, 100000000, 1000000000, 1020, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', '{"model": "RANDOM_WALK", "max_steps_per_move": 2, "move_probability": 0.3, "bid_offset_steps": 1, "phases": ["SESSION_1", "SESSION_2"], "clamp_to_price_limits": true, "opening_auction": false}');
INSERT INTO bns_simulation_policy (simulation_policy_id, version_code, status, effective_from, starting_cash, max_top_up_per_day, max_order_value, settlement_local_minute, quote_interval_seconds, max_quote_age_seconds, min_lots_per_tick, max_lots_per_tick, fill_price_rule, price_model) VALUES (3, 'SIM-RULES-1.2', 'ACTIVE', TIMESTAMP '2026-12-02 00:00:00', 100000000, 100000000, 1000000000, 480, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', '{"model": "RANDOM_WALK", "max_steps_per_move": 2, "move_probability": 0.3, "bid_offset_steps": 1, "phases": ["SESSION_1", "SESSION_2"], "clamp_to_price_limits": true, "opening_auction": false}');
-- BNS_FEE_SCHEDULE
INSERT INTO bns_fee_schedule (fee_schedule_id, name, version, currency, rules, effective_from) VALUES (1, 'SIM-FEE', 1, 'IDR', '{"buy": {"BROKER": 0.0012, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0012, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', TIMESTAMP '2025-01-01 00:00:00');
INSERT INTO bns_fee_schedule (fee_schedule_id, name, version, currency, rules, effective_from) VALUES (2, 'SIM-FEE', 2, 'IDR', '{"buy": {"BROKER": 0.0010, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0010, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', TIMESTAMP '2027-01-01 00:00:00');
INSERT INTO bns_fee_schedule (fee_schedule_id, name, version, currency, rules, effective_from) VALUES (3, 'SIM-FEE-PROMO', 1, 'IDR', '{"buy": {"BROKER": 0.0005, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0005, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', TIMESTAMP '2026-06-01 00:00:00');
-- BNS_COMMUNITY_TOPIC
INSERT INTO bns_community_topic (topic_id, slug, name, description, status) VALUES (1, 'pemula', 'Pemula', 'Pertanyaan dasar investasi saham.', 'ACTIVE');
INSERT INTO bns_community_topic (topic_id, slug, name, description, status) VALUES (2, 'perbankan', 'Perbankan', 'Diskusi saham sektor bank.', 'ACTIVE');
INSERT INTO bns_community_topic (topic_id, slug, name, description, status) VALUES (3, 'energi-terbarukan', 'Energi terbarukan', NULL, 'ACTIVE');
INSERT INTO bns_community_topic (topic_id, slug, name, description, status) VALUES (4, 'promo-lama', 'Promo lama', 'Topik dipensiunkan.', 'RETIRED');
-- BNS_AI_CAPABILITY
INSERT INTO bns_ai_capability (capability_id, code, description, risk_tier, default_enabled) VALUES (1, 'EDUCATION', 'Menjelaskan konsep investasi', 'LOW', 1);
INSERT INTO bns_ai_capability (capability_id, code, description, risk_tier, default_enabled) VALUES (2, 'DOCUMENT_SUMMARY', 'Merangkum riset yang disetujui', 'MEDIUM', 1);
INSERT INTO bns_ai_capability (capability_id, code, description, risk_tier, default_enabled) VALUES (3, 'COMPANY_COMPARISON', 'Membandingkan emiten', 'MEDIUM', 1);
INSERT INTO bns_ai_capability (capability_id, code, description, risk_tier, default_enabled) VALUES (4, 'PORTFOLIO_EXPLANATION', 'Menjelaskan portofolio pribadi', 'HIGH', 1);
INSERT INTO bns_ai_capability (capability_id, code, description, risk_tier, default_enabled) VALUES (5, 'COMMUNITY_POST_EXPLANATION', 'Menilai klaim postingan', 'MEDIUM', 1);
-- BNS_AI_MODEL_RELEASE
INSERT INTO bns_ai_model_release (model_release_id, provider, model_identifier, prompt_policy_version, evaluation_reference, status) VALUES (1, 'SIM-LOCAL', 'sim-curated-2026.02', 'P-1.0', 'SIM-EVAL-0001', 'APPROVED');
INSERT INTO bns_ai_model_release (model_release_id, provider, model_identifier, prompt_policy_version, evaluation_reference, status) VALUES (2, 'SIM-LOCAL', 'sim-curated-2026.03', 'P-1.1', 'SIM-EVAL-0003', 'APPROVED');
INSERT INTO bns_ai_model_release (model_release_id, provider, model_identifier, prompt_policy_version, evaluation_reference, status) VALUES (3, 'SIM-LOCAL', 'sim-curated-2025.12', 'P-0.9', 'SIM-EVAL-0000', 'DISABLED');
-- BNS_NOTIFICATION_TYPE
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (1, 'ORDER_FILLED', 'ORDER', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (2, 'ORDER_EXPIRED', 'ORDER', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (3, 'DEVICE_VERIFICATION_REQUIRED', 'SECURITY', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (4, 'SUPPORT_REPLY', 'SUPPORT', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-2');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (5, 'SETTLEMENT_COMPLETED', 'CASH', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (6, 'RESEARCH_PUBLISHED', 'RESEARCH', 'OPTIONAL', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (7, 'PROMO_WEBINAR', 'MARKETING', 'OPTIONAL', 'MARKETING_COMMUNICATIONS', '["IN_APP", "EMAIL"]', 'SIM-NOTIF-1');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (8, 'ACCOUNT_APPROVED', 'ACCOUNT', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-2');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (9, 'DOCUMENT_READY', 'ACCOUNT', 'REQUIRED_SERVICE', NULL, '["IN_APP", "EMAIL"]', 'SIM-NOTIF-2');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (10, 'COMMUNITY_REPLY', 'COMMUNITY', 'OPTIONAL', NULL, '["IN_APP", "PUSH"]', 'SIM-NOTIF-3');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (11, 'CONTENT_MODERATED', 'COMMUNITY', 'REQUIRED_SERVICE', NULL, '["IN_APP", "EMAIL"]', 'SIM-NOTIF-3');
INSERT INTO bns_notification_type (notification_type_id, code, category, delivery_requirement, required_consent_purpose, allowed_channels, policy_version) VALUES (12, 'NEW_DEVICE_SIGN_IN', 'SECURITY', 'REQUIRED_SERVICE', NULL, '["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-4');
-- BNS_INTEGRATION_PROVIDER
INSERT INTO bns_integration_provider (provider_id, code, provider_type, environment, status, credential_secret_ref) VALUES (1, 'SIM-BROKER', 'BROKER', 'SANDBOX', 'DISABLED', NULL);
INSERT INTO bns_integration_provider (provider_id, code, provider_type, environment, status, credential_secret_ref) VALUES (2, 'SIM-BANK', 'BANK', 'SANDBOX', 'DISABLED', NULL);
INSERT INTO bns_integration_provider (provider_id, code, provider_type, environment, status, credential_secret_ref) VALUES (3, 'SIM-BROKER', 'BROKER', 'LIVE', 'DISABLED', NULL);
COMMIT;
