-- 03 Test invalid input (Lab sesi 22) · BIONS ERD v1.1
-- Setiap perintah di bawah HARUS ditolak database. Kode ORA dan nama constraint/trigger yang diharapkan ditulis di komentar.
-- Tidak dipanggil 00-run-all.sql. Jalankan terpisah dengan F5 setelah 00-run-all.sql. Diakhiri ROLLBACK.

-- 1. Status order hanya boleh nilai yang terdaftar. Expected: ORA-02290 (CK_BNS_TRADE_ORDER_STATUS)
UPDATE bns_trade_order SET status = 'DONE' WHERE order_id = 1;

-- 2. Username login unik. Expected: ORA-00001 (UQ_BNS_APP_USERS_USERNAME)
INSERT INTO bns_app_users (username, role, status) VALUES ('sim.budi', 'CUSTOMER', 'ACTIVE');

-- 3. Order harus milik akun yang ada. Expected: ORA-02291 (FK_BNS_TRADE_ORDER_ACCOUNT)
INSERT INTO bns_trade_order (account_id, paper_run_id, instrument_id, instrument_rule_id, fee_schedule_id, client_order_key, side, order_type, quantity, limit_price, status, submitted_at, session_id, expires_at) VALUES (999999, 1, 1, 1, 1, 'SIM-ORD-INVALID-1', 'BUY', 'LIMIT', 100, 5300, 'WORKING', TIMESTAMP '2026-03-09 02:10:00', 434, TIMESTAMP '2026-03-09 09:00:00');

-- 4. Sektor yang masih dipakai saham tidak boleh dihapus. Expected: ORA-02292 (FK_BNS_INSTRUMENT_SECTOR_ASSIGNMENT_SECTOR)
DELETE FROM bns_sector WHERE sector_id = 1;

-- 5. Deployment ini hanya untuk akun PAPER (bukan LIVE). Expected: ORA-02290 (CK_BNS_INVESTMENT_ACCOUNT_ACCOUNT_MODE)
UPDATE bns_investment_account SET account_mode = 'LIVE' WHERE account_id = 1;

-- 6. Saham settle tidak boleh melebihi total saham. Expected: ORA-02290 (CK_BNS_POSITION_QTY)
UPDATE bns_position SET settled_quantity = total_quantity + 100 WHERE position_id = 1;

-- 7. Reservasi harus menunjuk tepat satu sasaran (kas untuk BELI, posisi untuk JUAL). Expected: ORA-02290 (CK_BNS_ORDER_RESERVATION_TARGET)
UPDATE bns_order_reservation SET position_id = 1 WHERE order_reservation_id = 3;

-- 8. Postingan bersponsor wajib menyebut sponsor. Expected: ORA-02290 (CK_BNS_POST_REVISION_SPONSOR)
UPDATE bns_post_revision SET sponsor_name = NULL WHERE post_revision_id = 4;

-- 9. Payload event order harus JSON yang valid. Expected: ORA-02290 (CK_BNS_ORDER_EVENT_PAYLOAD_JSON)
UPDATE bns_order_event SET payload = 'bukan json' WHERE order_event_id = 1;

-- 10. Keputusan moderasi oleh SISTEM wajib punya versi kebijakan dan bukti flag. Expected: ORA-02290 (CK_BNS_MODERATION_ACTION_ACTOR)
UPDATE bns_moderation_action SET policy_version = NULL WHERE moderation_action_id = 1;

-- 11. Verifikasi perangkat tidak boleh lewat dari waktu kedaluwarsa. Expected: ORA-02290 (CK_BNS_DEVICE_VERIFICATION_VERIFIED)
UPDATE bns_device_verification SET verified_at = expires_at + INTERVAL '1' MINUTE WHERE device_verification_id = 1;

-- 12. Kolom wajib (NOT NULL): nama pengguna harus diisi. Expected: ORA-01400 (cannot insert NULL into BNS_APP_USERS.USERNAME)
INSERT INTO bns_app_users (username, role, status) VALUES (NULL, 'CUSTOMER', 'ACTIVE');

-- 13. Password hanya boleh disimpan sebagai hash bcrypt, bukan teks biasa. Expected: ORA-02290 (CK_BNS_APP_USERS_PASSWORD_HASH)
UPDATE bns_app_users SET password_hash = 'rahasia123' WHERE user_id = 1;

-- 14. Jurnal yang sudah POSTED tidak boleh diubah (koreksi memakai jurnal pembalik). Expected: ORA-20101 (BNS_TRG_LEDGER_JOURNAL_LOCK)
UPDATE bns_ledger_journal SET effective_at = effective_at + INTERVAL '1' DAY WHERE journal_id = 1;

-- 15. Baris jurnal yang sudah POSTED tidak boleh dihapus. Expected: ORA-20103 (BNS_TRG_LEDGER_ENTRY_LOCK)
DELETE FROM bns_ledger_entry WHERE ledger_entry_id = 1;

ROLLBACK;
