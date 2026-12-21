"""Seed data (Lab sesi 22) for every BNS_ table: simulated only (SIM codes, example.com e-mails, no passwords: password_hash is NULL).

Rows carry explicit primary keys below 1000 (identities start at 1001), so the story is readable and deterministic.
Times are UTC (WIB = UTC+7). One coherent story:
  Budi (user 1)  — paper run 1: top-up 20 jt, buys BNSA, sells part (unsettled), partial SURY fill that expired,
                   a working, a canceled, an uncertain and a queued order, one withdrawal and one failed top-up.
  Sari (user 3)  — run 2: buys BMDK (cancel lost the race), one rejected order; bank-concentrated.
  Rina (user 2)  — run 3: funded, no orders yet  → the deliberate "parent without children" for lap_tanpa_pasangan.
"""
import os as _os
TOOLS = _os.path.dirname(_os.path.abspath(__file__))
ROOT = _os.path.dirname(TOOLS)
import hashlib
from datetime import date, timedelta

class ts(str): pass          # TIMESTAMP literal
class d(str): pass           # DATE literal
class raw(str): pass         # SQL expression

def h(s): return hashlib.sha256(s.encode()).hexdigest()
CAL0 = date(2025, 1, 1)
CAL_END = date(2027, 12, 31)
HOLIDAYS = {'2025-12-25', '2025-12-31', '2026-01-01', '2026-12-25', '2026-12-31', '2027-01-01', '2027-12-31'}
def sid(day):                 # trading_session id for a date (calendar generated in 02a-reference)
    y, m, dd = map(int, day.split('-')); return (date(y, m, dd) - CAL0).days + 1
def is_trading(dt): return dt.weekday() < 5 and dt.isoformat() not in HOLIDAYS
def prev_trading(day, n=1):
    y, m, dd = map(int, day.split('-')); x = date(y, m, dd)
    for _ in range(n):
        x -= timedelta(days=1)
        while not is_trading(x): x -= timedelta(days=1)
    return x.isoformat()
def next_trading(day, n=1):
    y, m, dd = map(int, day.split('-')); x = date(y, m, dd)
    for _ in range(n):
        x += timedelta(days=1)
        while not is_trading(x): x += timedelta(days=1)
    return x.isoformat()

SEED = []      # (table, [cols], [rows])
LATE = []      # rows inserted after all tables (FK cycles)
UPDATES = []   # SQL updates after inserts

# Developer guide D17 (seed and authority separation). The seed is written to two files:
#   02a-reference.sql — what the app needs to run at all: roles, the market calendar, instruments and
#                       their rules, simulated market data, policies, fee schedules and catalogues.
#                       No user, account, order or post. 00-run-reference.sql loads only this.
#   02b-demo.sql      — the demo story: users, accounts, orders, posts, AI chats, support cases, ...
#                       Only for DEV and TEST (00-run-all.sql loads both files).
# Every table not listed here is demo data. gen_sql.py refuses to run when a reference row points
# at a demo table, so the reference file always loads on its own.
REFERENCE_TABLES = {
    'role', 'venue', 'session_phase',
    'instrument', 'instrument_rule', 'instrument_suspension',
    'sector', 'instrument_sector_assignment', 'listing_board', 'instrument_board_assignment',
    'special_notation', 'instrument_notation_assignment',
    'market_dataset', 'market_quote', 'market_daily_bar', 'market_index', 'index_daily_bar', 'index_constituent',
    'order_book_snapshot', 'order_book_level', 'dividend_event', 'financial_metric_definition',
    'simulation_policy', 'fee_schedule', 'consent_policy', 'community_topic',
    'ai_capability', 'ai_model_release', 'notification_type', 'integration_provider',
}
def S(table, cols, rows): SEED.append((table, cols.split(), rows))

J = '{"sim": true}'
# ───────────── Identity & access ─────────────
S('app_users', 'user_id username password_hash role status email_normalized email_verified_at closed_at', [
    (1, 'sim.budi', None, 'CUSTOMER', 'ACTIVE', 'budi.sim@example.com', ts('2026-02-20 03:00:00'), None),
    (2, 'sim.rina', None, 'CUSTOMER', 'ACTIVE', 'rina.sim@example.com', ts('2026-03-01 02:00:00'), None),
    (3, 'sim.sari', None, 'CUSTOMER', 'ACTIVE', 'sari.sim@example.com', ts('2026-02-21 04:00:00'), None),
    (4, 'sim.support', None, 'STAFF', 'ACTIVE', 'support.sim@example.com', ts('2026-01-05 02:00:00'), None),
    (5, 'sim.moderator', None, 'STAFF', 'ACTIVE', 'moderator.sim@example.com', ts('2026-01-05 02:00:00'), None),
    (6, 'sim.analis', None, 'STAFF', 'ACTIVE', 'analis.sim@example.com', ts('2026-01-05 02:00:00'), None),
    (7, 'sim.admin', None, 'STAFF', 'ACTIVE', 'admin.sim@example.com', ts('2026-01-05 02:00:00'), None),
    (8, 'sim.sistem', None, 'SYSTEM', 'ACTIVE', None, None, None),
    (9, 'sim.lama', None, 'CUSTOMER', 'CLOSED', 'lama.sim@example.com', ts('2025-06-01 02:00:00'), ts('2025-12-01 02:00:00')),
    (10, 'sim.editor', None, 'STAFF', 'ACTIVE', 'editor.sim@example.com', ts('2026-01-05 02:00:00'), None),
])
S('auth_identity', 'auth_identity_id user_id issuer subject last_authenticated_at', [
    (1, 1, 'https://idp.sim.example.com', 'SIM-SUB-0001', ts('2026-03-06 01:10:00')),
    (2, 2, 'https://idp.sim.example.com', 'SIM-SUB-0002', ts('2026-03-05 12:00:00')),
    (3, 3, 'https://idp.sim.example.com', 'SIM-SUB-0003', ts('2026-03-06 02:30:00')),
])
S('role', 'role_id code description', [
    (1, 'CUSTOMER', 'Nasabah aplikasi'), (2, 'MODERATOR', 'Meninjau laporan komunitas'), (3, 'SUPPORT', 'Menangani kasus nasabah'),
    (4, 'RESEARCH_PUBLISHER', 'Menerbitkan riset'), (5, 'COMPLIANCE', 'Meninjau audit dan konten bersponsor'),
    (6, 'TRADING_OPS', 'Menangani pengecualian order'), (7, 'AI_OPS', 'Mengelola kemampuan dan evaluasi AI'),
    (8, 'SECURITY_OPS', 'Mengelola insiden dan kontrol layanan'), (9, 'ADMIN', 'Administrator akses'),
])
S('user_role', 'user_role_id user_id role_id granted_by_user_id revoked_at valid_from expires_at grant_reason approval_reference', [
    (1, 4, 3, 7, None, ts('2026-01-05 02:00:00'), None, 'Tim layanan nasabah', 'SIM-AR-0001'),
    (2, 5, 2, 7, None, ts('2026-01-05 02:00:00'), None, 'Tim moderasi komunitas', 'SIM-AR-0002'),
    (3, 6, 4, 7, None, ts('2026-01-05 02:00:00'), None, 'Analis riset internal', 'SIM-AR-0003'),
    (4, 7, 9, None, None, ts('2026-01-05 02:00:00'), None, 'Admin awal (grant sistem)', None),
    (5, 5, 7, 7, None, ts('2026-03-03 02:00:00'), ts('2026-03-10 02:00:00'), 'Akses sementara menyelidiki jawaban AI', 'SIM-AR-0007'),
    (6, 4, 6, 7, ts('2026-02-28 09:00:00'), ts('2026-02-01 02:00:00'), ts('2026-03-31 02:00:00'), 'Bantuan sementara trading ops', 'SIM-AR-0005'),
    (7, 10, 4, 7, None, ts('2026-01-05 02:00:00'), None, 'Editor riset: peninjau kedua (empat mata)', 'SIM-AR-0008'),
])
# Device keys are made-up strings, not the 43-character random keys the backend accepts (slice E1),
# so these rows cannot be used to skip the sign-in code.
S('device', 'device_id user_id device_key_hash status last_seen_at client_type label trusted_at revoked_at', [
    (1, 1, h('SIM-DEVICE-BUDI-1'), 'TRUSTED', ts('2026-03-06 01:10:00'), 'WEB', 'Laptop kantor', ts('2026-02-20 03:01:00'), None),
    (2, 1, h('SIM-DEVICE-BUDI-2'), 'TRUSTED', ts('2026-03-06 01:12:00'), 'MOBILE', 'Ponsel Budi', ts('2026-03-06 01:11:30'), None),
    (3, 2, h('SIM-DEVICE-RINA-1'), 'PENDING', ts('2026-03-05 12:00:00'), 'MOBILE', None, None, None),
    (4, 3, h('SIM-DEVICE-SARI-1'), 'TRUSTED', ts('2026-03-06 02:30:00'), 'MOBILE', 'HP Sari', ts('2026-02-21 04:01:00'), None),
])
S('device_verification', 'device_verification_id device_id user_id purpose method challenge_reference code_hash client_type expires_at status attempt_count verified_at', [
    (1, 2, 1, 'NEW_DEVICE_SIGN_IN', 'OTP_SMS', 'SIM-CHL-0001', h('SIM-CODE-0001'), 'MOBILE', ts('2026-03-06 01:15:00'), 'VERIFIED', 1, ts('2026-03-06 01:11:30')),
    (2, 3, 2, 'NEW_DEVICE_SIGN_IN', 'OTP_SMS', 'SIM-CHL-0002', h('SIM-CODE-0002'), 'MOBILE', ts('2026-03-05 12:05:00'), 'EXPIRED', 0, None),
    (3, 3, 2, 'NEW_DEVICE_SIGN_IN', 'OTP_EMAIL', 'SIM-CHL-0003', h('SIM-CODE-0003'), 'MOBILE', ts('2026-03-06 12:05:00'), 'PENDING', 1, None),
    (4, 4, 3, 'SENSITIVE_ACTION', 'PUSH', 'SIM-CHL-0004', h('SIM-CODE-0004'), 'MOBILE', ts('2026-03-04 03:05:00'), 'FAILED', 5, None),
])
# One push token for Budi's phone (slice E1). Not a real FCM token: nothing is ever sent to it.
S('push_registration', 'push_registration_id user_id device_id provider platform token token_hash status registered_at last_seen_at revoked_at revoke_reason', [
    (1, 1, 2, 'FCM', 'ANDROID', 'SIM-FCM-TOKEN-0001', h('SIM-FCM-TOKEN-0001'), 'ACTIVE', ts('2026-03-06 01:12:30'), ts('2026-03-06 01:12:30'), None, None),
])
S('user_preference', 'user_preference_id user_id language_code hide_balances text_scale theme compact_layout updated_at', [
    (1, 1, 'id', 0, 1.00, 'SYSTEM', 0, ts('2026-03-01 02:00:00')),
    (2, 2, 'id', 1, 1.15, 'LIGHT', 1, ts('2026-03-05 12:00:00')),
    (3, 3, 'en', 0, 1.00, 'DARK', 0, ts('2026-02-21 04:00:00')),
])
# Sign-in sessions: Budi on his verified phone (one rotated + one active refresh token) and an expired web session,
# Rina logged out, Sari's session revoked after an old refresh token was presented again (reuse detection).
S('auth_session', 'auth_session_id user_id auth_method auth_identity_id device_id client_type status issued_at expires_at last_seen_at mfa_verified_at revoked_at revoke_reason', [
    (1, 1, 'IDENTITY_PROVIDER', 1, 2, 'MOBILE', 'ACTIVE', ts('2026-03-06 01:12:00'), ts('2026-03-13 01:12:00'), ts('2026-03-06 03:00:05'), ts('2026-03-06 01:11:30'), None, None),
    (2, 1, 'IDENTITY_PROVIDER', 1, None, 'WEB', 'EXPIRED', ts('2026-02-20 03:00:00'), ts('2026-02-27 03:00:00'), ts('2026-02-26 10:00:00'), None, None, None),
    (3, 2, 'IDENTITY_PROVIDER', 2, None, 'WEB', 'REVOKED', ts('2026-03-05 12:00:00'), ts('2026-03-12 12:00:00'), ts('2026-03-05 12:20:00'), None, ts('2026-03-05 12:30:00'), 'LOGOUT'),
    (4, 3, 'IDENTITY_PROVIDER', 3, 4, 'MOBILE', 'REVOKED', ts('2026-03-04 02:00:00'), ts('2026-03-11 02:00:00'), ts('2026-03-04 04:59:00'), ts('2026-03-04 02:00:30'), ts('2026-03-04 05:00:00'), 'REFRESH_REUSE'),
])
S('refresh_token', 'refresh_token_id auth_session_id token_hash parent_token_id status issued_at expires_at used_at revoked_at', [
    (1, 1, h('SIM-RT-0001'), None, 'ROTATED', ts('2026-03-06 01:12:00'), ts('2026-03-13 01:12:00'), ts('2026-03-06 01:27:00'), None),
    (2, 1, h('SIM-RT-0002'), 1, 'ACTIVE', ts('2026-03-06 01:27:00'), ts('2026-03-13 01:12:00'), None, None),
    (3, 2, h('SIM-RT-0003'), None, 'EXPIRED', ts('2026-02-20 03:00:00'), ts('2026-02-27 03:00:00'), None, None),
    (4, 3, h('SIM-RT-0004'), None, 'REVOKED', ts('2026-03-05 12:00:00'), ts('2026-03-12 12:00:00'), None, ts('2026-03-05 12:30:00')),
    (5, 4, h('SIM-RT-0005'), None, 'ROTATED', ts('2026-03-04 02:00:00'), ts('2026-03-11 02:00:00'), ts('2026-03-04 02:15:00'), None),
    (6, 4, h('SIM-RT-0006'), 5, 'REVOKED', ts('2026-03-04 02:15:00'), ts('2026-03-11 02:00:00'), None, ts('2026-03-04 05:00:00')),
])
# ───────────── Consent & onboarding ─────────────
POL = [(1, 'PORTFOLIO_AI', 'CONSENT'), (2, 'WONDR_IDENTITY_SHARE', 'CONSENT'), (3, 'WONDR_PORTFOLIO_DISPLAY', 'CONSENT'),
       (4, 'TERMS_ACCEPTANCE', 'TERMS'), (5, 'OPTIONAL_ANALYTICS', 'CONSENT'), (6, 'MARKETING_COMMUNICATIONS', 'CONSENT'), (7, 'ACCOUNT_LINK', 'CONSENT')]
S('consent_policy', 'consent_policy_id purpose_code version text_uri text_sha256 published_at policy_kind',
  [(i, p, 1, f'sim://policy/{p.lower()}/v1', h(p + 'v1'), ts('2026-01-01 00:00:00'), k) for i, p, k in POL])
S('consent_event', 'consent_event_id user_id consent_policy_id action occurred_at sequence_no evidence_ref', [
    (1, 1, 4, 'ACCEPT', ts('2026-02-20 03:01:00'), 1, 'SIM-EVD-0001'),
    (2, 1, 2, 'GRANT', ts('2026-02-20 03:02:00'), 1, 'SIM-EVD-0002'),
    (3, 1, 1, 'GRANT', ts('2026-03-02 03:00:00'), 1, 'SIM-EVD-0003'),
    (4, 2, 4, 'ACCEPT', ts('2026-03-01 02:01:00'), 1, 'SIM-EVD-0004'),
    (5, 3, 4, 'ACCEPT', ts('2026-02-21 04:01:00'), 1, 'SIM-EVD-0005'),
    (6, 3, 1, 'GRANT', ts('2026-03-02 04:00:00'), 1, 'SIM-EVD-0006'),
    (7, 3, 1, 'REVOKE', ts('2026-03-05 04:00:00'), 2, 'SIM-EVD-0007'),
    (8, 1, 7, 'GRANT', ts('2026-02-20 03:03:00'), 1, 'SIM-EVD-0008'),
    (9, 3, 7, 'GRANT', ts('2026-02-21 04:03:00'), 1, 'SIM-EVD-0009'),
    (10, 2, 5, 'GRANT', ts('2026-03-01 02:02:00'), 1, 'SIM-EVD-0010'),
])
S('investment_account', 'account_id user_id account_mode base_currency status label', [
    (1, 1, 'PAPER', 'IDR', 'ACTIVE', 'Akun Simulasi Budi'),
    (2, 3, 'PAPER', 'IDR', 'ACTIVE', 'Akun Simulasi Sari'),
    (3, 2, 'PAPER', 'IDR', 'ACTIVE', 'Akun Simulasi Rina'),
])
S('account_application', 'application_id user_id application_mode application_number status submitted_at decision_at decision_reason account_id', [
    (1, 1, 'DEMO', 'SIM-APP-0001', 'APPROVED', ts('2026-02-20 03:10:00'), ts('2026-02-20 04:00:00'), 'Lolos verifikasi simulasi', 1),
    (2, 3, 'DEMO', 'SIM-APP-0002', 'APPROVED', ts('2026-02-21 04:10:00'), ts('2026-02-21 05:00:00'), 'Lolos verifikasi simulasi', 2),
    (3, 2, 'DEMO', 'SIM-APP-0003', 'APPROVED', ts('2026-03-01 02:10:00'), ts('2026-03-02 03:00:00'), 'Dokumen tambahan diterima', 3),
    (4, 9, 'DEMO', 'SIM-APP-0004', 'WITHDRAWN', ts('2025-06-01 02:10:00'), None, None, None),
])
S('application_event', 'application_event_id application_id sequence_no event_type actor_user_id actor_type occurred_at reason', [
    (1, 1, 1, 'CREATED', 1, 'CUSTOMER', ts('2026-02-20 03:05:00'), None),
    (2, 1, 2, 'SUBMITTED', 1, 'CUSTOMER', ts('2026-02-20 03:10:00'), None),
    (3, 1, 3, 'APPROVED', 8, 'SYSTEM', ts('2026-02-20 04:00:00'), 'Lolos verifikasi simulasi'),
    (4, 3, 1, 'CREATED', 2, 'CUSTOMER', ts('2026-03-01 02:05:00'), None),
    (5, 3, 2, 'SUBMITTED', 2, 'CUSTOMER', ts('2026-03-01 02:10:00'), None),
    (6, 3, 3, 'ACTION_REQUESTED', 4, 'STAFF', ts('2026-03-01 05:00:00'), 'Foto KTP simulasi buram'),
    (7, 3, 4, 'INFO_PROVIDED', 2, 'CUSTOMER', ts('2026-03-01 12:00:00'), None),
    (8, 3, 5, 'APPROVED', 4, 'STAFF', ts('2026-03-02 03:00:00'), 'Dokumen tambahan diterima'),
    (9, 4, 1, 'CREATED', 9, 'CUSTOMER', ts('2025-06-01 02:05:00'), None),
    (10, 4, 2, 'WITHDRAWN', 9, 'CUSTOMER', ts('2025-06-03 02:05:00'), 'Dibatalkan nasabah'),
])
S('risk_assessment', 'assessment_id user_id application_id questionnaire_version scoring_version answers_protected score risk_band completed_at valid_until supersedes_assessment_id', [
    (1, 1, 1, 'SIM-RQ-1', 'SIM-RS-1', '{"q1": "B", "q2": "C", "q3": "B"}', 55.00, 'MODERATE', ts('2026-02-20 03:08:00'), ts('2027-02-20 03:08:00'), None),
    (2, 3, 2, 'SIM-RQ-1', 'SIM-RS-1', '{"q1": "C", "q2": "C", "q3": "C"}', 82.50, 'AGGRESSIVE', ts('2026-02-21 04:08:00'), ts('2027-02-21 04:08:00'), None),
    (3, 2, 3, 'SIM-RQ-1', 'SIM-RS-1', '{"q1": "A", "q2": "A", "q3": "B"}', 25.00, 'CONSERVATIVE', ts('2026-03-01 02:08:00'), ts('2027-03-01 02:08:00'), None),
    (4, 1, None, 'SIM-RQ-2', 'SIM-RS-2', '{"q1": "B", "q2": "B", "q3": "B"}', 50.00, 'MODERATE', ts('2026-03-06 03:00:00'), ts('2027-03-06 03:00:00'), 1),
])
# ───────────── Market reference ─────────────
S('venue', 'venue_id code name time_zone calendar_version', [
    (1, 'SIM-IDX', 'Bursa Simulasi BNS (SIM)', 'Asia/Jakarta', 'DEMO-2026.12'),
    (2, 'SIM-REPLAY', 'Replay data historis (SIM)', 'Asia/Jakarta', 'DEMO-2026.12'),
    (3, 'SIM-SANDBOX', 'Venue uji integrasi (SIM)', 'Asia/Jakarta', 'DEMO-2026.12'),
])
# trading_session is generated for venue 1 (2025-01-01 … 2027-12-31) in 02a-reference.sql; phases for the other trading days are generated there too.
S1 = sid('2026-03-02')
S('session_phase', 'session_phase_id session_id phase_code sequence_no starts_at ends_at accepts_orders allows_matching', [
    (1, S1, 'PRE_OPENING', 1, ts('2026-03-02 01:45:00'), ts('2026-03-02 02:00:00'), 1, 0),
    (2, S1, 'SESSION_1', 2, ts('2026-03-02 02:00:00'), ts('2026-03-02 05:00:00'), 1, 1),
    (3, S1, 'BREAK', 3, ts('2026-03-02 05:00:00'), ts('2026-03-02 06:30:00'), 1, 0),
    (4, S1, 'SESSION_2', 4, ts('2026-03-02 06:30:00'), ts('2026-03-02 08:50:00'), 1, 1),
    (5, S1, 'PRE_CLOSING', 5, ts('2026-03-02 08:50:00'), ts('2026-03-02 09:00:00'), 1, 0),
    (6, S1, 'POST_TRADING', 6, ts('2026-03-02 09:00:00'), ts('2026-03-02 09:15:00'), 0, 0),
])
INS = [(1, 'BNSA', 'PT Bank Nusa Sentosa Tbk (SIM)', 'ACTIVE'), (2, 'BMDK', 'PT Bank Mandala Kencana Tbk (SIM)', 'ACTIVE'),
       (3, 'TLNK', 'PT Telenusa Indonesia Tbk (SIM)', 'ACTIVE'), (4, 'PNGN', 'PT Pangan Nusantara Tbk (SIM)', 'ACTIVE'),
       (5, 'SURY', 'PT Surya Energi Hijau Tbk (SIM)', 'ACTIVE'), (6, 'DGTL', 'PT Digital Nusa Teknologi Tbk (SIM)', 'SUSPENDED')]
S('instrument', 'instrument_id venue_id symbol name asset_type currency status', [(i, 1, s, n, 'EQUITY', 'IDR', st) for i, s, n, st in INS])
STEP = '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"below": 2000, "tick": 5}, {"below": 5000, "tick": 10}, {"tick": 25}]}'
LIMIT = '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {"pct": 20}]}'
S('instrument_rule', 'instrument_rule_id instrument_id effective_from effective_to lot_size price_step_rules settlement_days price_limit_method price_limit_parameters rule_source_reference',
  [(i, i, ts('2025-01-01 00:00:00'), None, 100, STEP, 2, 'TABLE_BY_PRICE_BAND', LIMIT, 'SIM rule book v1 (simulasi)') for i, *_ in INS])
S('instrument_suspension', 'instrument_suspension_id instrument_id starts_at ends_at scope reason_code source_reference recorded_at', [
    (1, 6, ts('2026-02-27 02:00:00'), None, 'FULL', 'LISTING_OBLIGATION', 'SIM-ANN-0006', ts('2026-02-27 02:05:00')),
    (2, 1, ts('2025-08-12 02:00:00'), ts('2025-08-13 02:00:00'), 'REGULAR_MARKET', 'UNUSUAL_ACTIVITY', 'SIM-ANN-0001', ts('2025-08-12 02:03:00')),
    (3, 5, ts('2025-11-03 02:00:00'), ts('2025-11-04 02:00:00'), 'FULL', 'ANNOUNCEMENT', 'SIM-ANN-0005', ts('2025-11-03 02:02:00')),
])
S('sector', 'sector_id code name classification_scheme scheme_version', [
    (1, 'SIM-FIN-BANK', 'Keuangan — Bank', 'SIM-SECTOR', '1'), (2, 'SIM-TEL', 'Telekomunikasi', 'SIM-SECTOR', '1'),
    (3, 'SIM-CONS', 'Barang Konsumen Primer', 'SIM-SECTOR', '1'), (4, 'SIM-ENE', 'Energi', 'SIM-SECTOR', '1'), (5, 'SIM-TECH', 'Teknologi', 'SIM-SECTOR', '1'),
])
S('instrument_sector_assignment', 'instrument_sector_assignment_id instrument_id sector_id valid_from valid_to source_reference',
  [(i, i, sec, d('2025-01-01'), None, 'SIM-SECTOR v1') for i, sec in [(1, 1), (2, 1), (3, 2), (4, 3), (5, 4), (6, 5)]])
S('listing_board', 'board_id code name description source_reference', [
    (1, 'SIM-MAIN', 'Papan Utama (SIM)', 'Papan untuk emiten besar dengan rekam jejak panjang (makna simulasi).', 'SIM board list v1'),
    (2, 'SIM-DEV', 'Papan Pengembangan (SIM)', 'Papan untuk emiten yang sedang berkembang (makna simulasi).', 'SIM board list v1'),
    (3, 'SIM-WATCH', 'Papan Pemantauan Khusus (SIM)', 'Papan untuk saham dengan kondisi khusus (makna simulasi).', 'SIM board list v1'),
])
S('instrument_board_assignment', 'instrument_board_assignment_id instrument_id board_id valid_from valid_to source_reference',
  [(i, i, b, d('2025-01-01'), None, 'SIM board list v1') for i, b in [(1, 1), (2, 1), (3, 1), (4, 1), (5, 2)]]
  + [(6, 6, 2, d('2025-01-01'), d('2026-02-27'), 'SIM board list v1'), (7, 6, 3, d('2026-02-27'), None, 'SIM board list v1')])
S('special_notation', 'notation_id code description definition_version source_reference', [
    (1, 'X', 'Saham dalam papan pemantauan khusus (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa'),
    (2, 'M', 'Ada permohonan perkara terkait emiten (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa'),
    (3, 'E', 'Ekuitas negatif pada laporan terakhir (makna simulasi).', 'SIM-1', 'Simulasi — bukan definisi resmi bursa'),
])
S('instrument_notation_assignment', 'instrument_notation_assignment_id instrument_id notation_id valid_from valid_to source_reference is_simulated', [
    (1, 6, 1, d('2026-02-27'), None, 'SIM-ANN-0006', 1), (2, 6, 2, d('2026-02-27'), None, 'SIM-ANN-0006', 1), (3, 6, 3, d('2025-11-01'), None, 'SIM-ANN-0007', 1),
])
# ───────────── Market data ─────────────
S('market_dataset', 'dataset_id name data_mode provider_name license_reference allowed_uses valid_until', [
    (1, 'SIM harga sintetis 2025-2026', 'SYNTHETIC', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": true, "ai": true}', None),
    (2, 'SIM replay historis', 'HISTORICAL', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": true, "ai": false}', None),
    (3, 'SIM feed tertunda 15 menit', 'DELAYED', 'Generator SIM', 'Data dibuat internal (simulasi)', '{"display": true, "research": false, "ai": false}', ts('2027-01-01 00:00:00')),
])
QUOTES = [  # id, instrument, observed_at (UTC), last, bid, ask, phase
    (1, 1, '2026-03-02 02:05:00', 5300, 5275, 5300, 2), (2, 3, '2026-03-02 02:06:00', 3120, 3110, 3120, 2),
    (3, 4, '2026-03-02 02:07:00', 8775, 8750, 8775, 2), (4, 1, '2026-03-05 03:00:00', 5400, 5375, 5400, None),
    (5, 5, '2026-03-02 07:00:00', 1380, 1375, 1380, 4), (6, 2, '2026-03-02 02:08:00', 6150, 6125, 6150, 2),
    (7, 5, '2026-03-06 08:59:00', 1385, 1380, 1385, None), (8, 1, '2026-03-06 08:59:00', 5400, 5375, 5400, None),
]
S('market_quote', 'quote_id dataset_id instrument_id source_event_key observed_at received_at last_price bid_price ask_price session_phase_id trading_status source_sequence',
  [(q, 1, i, f'SIM-Q-{q:04d}', ts(t), ts(t[:-2] + '01'), l, b, a, p, 'TRADING', 1000 + q) for q, i, t, l, b, a, p in QUOTES])
S('market_daily_bar', 'market_daily_bar_id instrument_id dataset_id session_id revision_no open_price high_price low_price close_price previous_close volume frequency turnover limit_reference_price upper_limit lower_limit instrument_rule_id is_final available_at', [
    (1, 1, 1, S1, 1, 5225, 5325, 5200, 5300, 5225, 48210300, 12480, 255514590000, 5225, 6525, 3925, 1, 1, ts('2026-03-02 09:30:00')),
    (2, 3, 1, S1, 1, 3180, 3190, 3100, 3120, 3190, 66004500, 15310, 206734000000, 3190, 3985, 2395, 3, 1, ts('2026-03-02 09:30:00')),
    (3, 4, 1, S1, 1, 8700, 8800, 8675, 8775, 8700, 7412900, 3982, 64884000000, 8700, 10440, 6960, 4, 1, ts('2026-03-02 09:30:00')),
    (4, 6, 1, S1, 1, None, None, None, None, 156, 0, 0, 0, 156, 210, 102, 6, 1, ts('2026-03-02 09:30:00')),
])
S('market_index', 'index_id code name venue_id methodology_reference', [
    (1, 'SIMCOMP', 'Indeks Komposit Simulasi', 1, 'SIM index methodology v1'),
    (2, 'SIMBANK', 'Indeks Perbankan Simulasi', 1, 'SIM index methodology v1'),
    (3, 'SIM30', 'Indeks 30 Saham Likuid Simulasi', 1, 'SIM index methodology v1'),
])
# Index members (value-weighted; index_shares is a simulated free float). SIMCOMP holds every stock,
# SIMBANK the two banks, SIM30 the five that are not on the watch board.
S('index_constituent', 'index_constituent_id index_id instrument_id index_shares valid_from valid_to',
  [(n + 1, x, i, sh, d('2025-01-01'), None) for n, (x, i, sh) in enumerate(
      [(1, 1, 18_500_000_000), (1, 2, 9_300_000_000), (1, 3, 99_000_000_000), (1, 4, 11_600_000_000), (1, 5, 4_200_000_000), (1, 6, 2_100_000_000),
       (2, 1, 18_500_000_000), (2, 2, 9_300_000_000),
       (3, 1, 18_500_000_000), (3, 2, 9_300_000_000), (3, 3, 99_000_000_000), (3, 4, 11_600_000_000), (3, 5, 4_200_000_000)])])
# 30 trading days of index levels up to 2 Mar 2026, for the dashboard chart. The 29 days before 2 Mar
# are a fixed walk backwards from that day's previous close, so each day's previous_close is the
# close of the day before. From the first live day on, the worker calculates the levels from the members.
INDEX_LAST = {1: (7210.5, 7245.1, 7190.2, 7231.8, 7210.5), 2: (1530.2, 1541.0, 1525.4, 1538.9, 1530.2), 3: (980.1, 985.7, 976.3, 983.2, 980.1)}
MOVES = [0.42, -0.31, 0.18, 0.65, -0.52, 0.11, -0.08, 0.37, -0.44, 0.29, 0.53, -0.17, -0.62, 0.21, 0.08,
         -0.26, 0.47, 0.14, -0.35, 0.58, -0.12, 0.33, -0.49, 0.26, 0.05, -0.21, 0.39, -0.07, 0.24]  # % change of each older day
IDX = []
for x, (o, hi, lo, c, pc) in INDEX_LAST.items():
    days, close_ = [], pc
    day = '2026-03-02'
    for n, move in enumerate(MOVES):
        day = prev_trading(day)
        prev = round(close_ / (1 + (move + 0.07 * (x - 2)) / 100), 4)   # each index moves a little differently
        open_ = round(prev + (close_ - prev) * 0.3, 4)
        days.append((day, open_, round(max(open_, close_) * 1.0025, 4), round(min(open_, close_) * 0.9975, 4), close_, prev))
        close_ = prev
    for day, op, h_, l_, cl, pv in reversed(days):
        IDX.append((x, sid(day), op, h_, l_, cl, pv, ts(f'{day} 09:30:00')))
    IDX.append((x, S1, o, hi, lo, c, pc, ts('2026-03-02 09:30:00')))
S('index_daily_bar', 'index_daily_bar_id index_id dataset_id session_id revision_no open_level high_level low_level close_level previous_close available_at',
  [(n + 1, x, 1, s, 1, op, h_, l_, cl, pv, at) for n, (x, s, op, h_, l_, cl, pv, at) in enumerate(IDX)])
S('order_book_snapshot', 'book_snapshot_id instrument_id dataset_id observed_at received_at source_sequence depth_count is_complete', [
    (1, 1, 1, ts('2026-03-02 02:05:00'), ts('2026-03-02 02:05:01'), 5001, 2, 1),
    (2, 3, 1, ts('2026-03-02 02:06:00'), ts('2026-03-02 02:06:01'), 5002, 2, 1),
    (3, 4, 1, ts('2026-03-02 02:07:00'), ts('2026-03-02 02:07:01'), 5003, 2, 0),
])
LV = []
for snap, (b1, b2, a1, a2) in {1: (5275, 5250, 5300, 5325), 2: (3110, 3100, 3120, 3130), 3: (8750, 8725, 8775, 8800)}.items():
    for k, (side, lvl, px) in enumerate([('BID', 1, b1), ('BID', 2, b2), ('ASK', 1, a1), ('ASK', 2, a2)]):
        LV.append((len(LV) + 1, snap, side, lvl, px, 1000 * (k + 3) * snap, 5 + k))
S('order_book_level', 'order_book_level_id book_snapshot_id side level_no price quantity order_count', LV)
S('watchlist', 'watchlist_id user_id name', [(1, 1, 'Favorit'), (2, 3, 'Bank'), (3, 2, 'Belajar')])
S('watchlist_item', 'watchlist_item_id watchlist_id instrument_id sort_order', [(1, 1, 1, 1), (2, 1, 5, 2), (3, 2, 1, 1), (4, 2, 2, 2), (5, 3, 4, 1)])
# ───────────── Research (before fundamentals, which may cite a document version) ─────────────
S('research_document', 'document_id title publisher canonical_url access_class license_reference status document_type', [
    (1, 'BNSA — Laporan Kuartal III 2025 (SIM)', 'Riset BNS (SIM)', None, 'PUBLIC', 'Konten internal simulasi', 'APPROVED', 'COMPANY'),
    (2, 'Ide trading PNGN (SIM)', 'Riset BNS (SIM)', None, 'ENTITLED', 'Konten internal simulasi', 'APPROVED', 'TRADING_IDEA'),
    (3, 'Ringkasan pasar harian 2 Maret 2026 (SIM)', 'Riset BNS (SIM)', None, 'PUBLIC', 'Konten internal simulasi', 'APPROVED', 'MARKET_BRIEF'),
    (4, 'Apa itu settlement T+2? (SIM)', 'Riset BNS (SIM)', None, 'PUBLIC', 'Konten internal simulasi', 'APPROVED', 'EDUCATION'),
    (5, 'Sektor energi terbarukan (SIM)', 'Riset BNS (SIM)', None, 'PUBLIC', 'Konten internal simulasi', 'DRAFT', 'SECTOR'),
])
S('document_version', 'document_version_id document_id version_no published_at reporting_period storage_key sha256 approved_by_user_id workflow_status scheduled_publish_at archived_at', [
    (1, 1, 1, ts('2026-02-25 03:00:00'), '9M 2025', 'sim/research/1/v1.pdf', h('doc1v1'), 7, 'SUPERSEDED', None, None),
    (2, 2, 1, ts('2026-03-02 01:00:00'), None, 'sim/research/2/v1.pdf', h('doc2v1'), 7, 'PUBLISHED', None, None),
    (3, 3, 1, ts('2026-03-02 10:00:00'), None, 'sim/research/3/v1.pdf', h('doc3v1'), 7, 'PUBLISHED', None, None),
    (4, 1, 2, ts('2026-02-27 03:00:00'), '9M 2025', 'sim/research/1/v2.pdf', h('doc1v2'), 7, 'PUBLISHED', None, None),
    (5, 5, 1, None, None, 'sim/research/5/v1.pdf', h('doc5v1'), None, 'IN_REVIEW', ts('2026-03-10 01:00:00'), None),
    (6, 4, 1, ts('2026-01-10 03:00:00'), None, 'sim/research/4/v1.pdf', h('doc4v1'), 7, 'PUBLISHED', None, None),
])
S('document_chunk', 'chunk_id document_version_id chunk_no page_or_section text_content embedding_model embedding_ref', [
    (1, 1, 1, 'Hal. 2', 'Laba bersih 9M 2025 naik 11,8% secara tahunan menjadi Rp14,2 T (simulasi).', 'sim-embed-1', 'SIM-VEC-0001'),
    (2, 1, 2, 'Hal. 3', 'NPL gross turun ke 2,1% dari 2,4% (simulasi).', 'sim-embed-1', 'SIM-VEC-0002'),
    (3, 4, 1, 'Hal. 2', 'Koreksi: laba bersih 9M 2025 Rp14,1 T, naik 11,0% (simulasi).', 'sim-embed-1', 'SIM-VEC-0003'),
    (4, 3, 1, 'Ringkasan', 'Indeks komposit simulasi naik 0,3%; sektor bank memimpin (simulasi).', 'sim-embed-1', 'SIM-VEC-0004'),
    (5, 6, 1, 'Bagian 1', 'Settlement T+2: dana hasil jual masuk dua hari bursa setelah transaksi (simulasi).', 'sim-embed-1', 'SIM-VEC-0005'),
])
S('document_instrument', 'document_instrument_id document_id instrument_id', [(1, 1, 1), (2, 2, 4), (3, 5, 5), (4, 3, 1)])
S('research_access_grant', 'research_access_grant_id user_id document_id valid_from valid_until revoked_at', [
    (1, 1, 2, ts('2026-03-01 00:00:00'), ts('2026-12-31 00:00:00'), None),
    (2, 3, 2, ts('2026-03-01 00:00:00'), ts('2026-12-31 00:00:00'), None),
    (3, 2, 2, ts('2026-03-01 00:00:00'), ts('2026-12-31 00:00:00'), ts('2026-03-04 00:00:00')),
])
S('research_author', 'author_id user_id display_name organization author_type credential_reference credential_verified_at status', [
    (1, 6, 'Analis BNS (SIM)', 'BNS Riset (SIM)', 'INTERNAL_ANALYST', 'SIM-LIC-0001', ts('2026-01-06 02:00:00'), 'ACTIVE'),
    (2, None, 'Riset Mitra (SIM)', 'Mitra Riset Simulasi', 'EXTERNAL_ANALYST', None, None, 'ACTIVE'),
    (3, None, 'Redaksi BNS (SIM)', 'BNS Riset (SIM)', 'EDITORIAL', None, None, 'ACTIVE'),
])
S('document_author', 'document_author_id document_version_id author_id author_order contribution_role conflict_disclosure', [
    (1, 1, 1, 1, 'LEAD', 'Tidak ada kepemilikan saham BNSA (simulasi).'),
    (2, 2, 1, 1, 'LEAD', 'Tidak ada kepemilikan saham PNGN (simulasi).'),
    (3, 2, 2, 2, 'CO_AUTHOR', 'Mitra tidak memiliki hubungan dengan emiten (simulasi).'),
    (4, 3, 3, 1, 'LEAD', 'Tidak ada konflik (simulasi).'),
    (5, 4, 1, 1, 'LEAD', 'Tidak ada kepemilikan saham BNSA (simulasi).'),
])
S('research_workflow_event', 'research_workflow_event_id document_version_id actor_user_id event_type occurred_at reason supersedes_version_id', [
    (1, 1, 6, 'DRAFT_CREATED', ts('2026-02-24 03:00:00'), None, None),
    (2, 1, 6, 'SUBMITTED', ts('2026-02-24 08:00:00'), None, None),
    (3, 1, 7, 'APPROVED', ts('2026-02-25 02:00:00'), None, None),
    (4, 1, 7, 'PUBLISHED', ts('2026-02-25 03:00:00'), None, None),
    (5, 4, 6, 'DRAFT_CREATED', ts('2026-02-26 03:00:00'), 'Koreksi angka laba bersih', 1),
    (6, 4, 7, 'APPROVED', ts('2026-02-27 02:00:00'), None, None),
    (7, 4, 7, 'PUBLISHED', ts('2026-02-27 03:00:00'), None, None),
    (8, 1, 7, 'SUPERSEDED', ts('2026-02-27 03:00:00'), 'Digantikan versi 2', None),
    (9, 5, 6, 'SUBMITTED', ts('2026-03-05 03:00:00'), None, None),
])
S('trading_idea', 'trading_idea_id document_version_id instrument_id direction currency entry_low entry_high target_price stop_price valid_from valid_until investment_horizon risk_statement', [
    (1, 2, 4, 'BUY', 'IDR', 8600, 8750, 9400, 8300, ts('2026-03-02 01:00:00'), ts('2026-03-31 09:00:00'), '1 bulan', 'Harga gandum dan kurs dapat menekan margin (simulasi).'),
    (2, 3, 1, 'BUY', 'IDR', 5250, 5325, 5600, 5100, ts('2026-03-02 10:00:00'), ts('2026-03-16 09:00:00'), '2 minggu', 'Sentimen suku bunga (simulasi).'),
    (3, 3, 3, 'SELL', 'IDR', 3150, 3200, 2950, 3300, ts('2026-03-02 10:00:00'), ts('2026-03-16 09:00:00'), '2 minggu', 'Persaingan harga data (simulasi).'),
])
# ───────────── Fundamentals ─────────────
S('company_financial_snapshot', 'financial_snapshot_id instrument_id document_version_id dataset_id period_end period_basis reporting_scope currency revision_no available_at calculation_version', [
    (1, 1, 4, None, d('2025-09-30'), '9M', 'CONSOLIDATED', 'IDR', 2, ts('2026-02-27 03:00:00'), 'SIM-FIN-1'),
    (2, 3, None, 2, d('2025-09-30'), '9M', 'CONSOLIDATED', 'IDR', 1, ts('2025-10-30 03:00:00'), 'SIM-FIN-1'),
    (3, 4, None, 2, d('2025-09-30'), '9M', 'CONSOLIDATED', 'IDR', 1, ts('2025-10-30 03:00:00'), 'SIM-FIN-1'),
])
MET = [(1, 'REVENUE', 'Pendapatan', 'CURRENCY', 'ALL'), (2, 'NET_INCOME', 'Laba bersih', 'CURRENCY', 'ALL'), (3, 'EQUITY', 'Ekuitas', 'CURRENCY', 'ALL'),
       (4, 'EPS', 'Laba per saham', 'PER_SHARE', 'ALL'), (5, 'BVPS', 'Nilai buku per saham', 'PER_SHARE', 'ALL'),
       (6, 'SHARES_OUTSTANDING', 'Saham beredar', 'SHARES', 'ALL'), (7, 'TOTAL_DEBT', 'Utang berbunga (pinjaman + obligasi)', 'CURRENCY', 'NON_BANK'),
       (8, 'DPS', 'Dividen per saham (12 bulan)', 'PER_SHARE', 'ALL'), (9, 'ROE', 'ROE = laba bersih disetahunkan ÷ ekuitas rata-rata', 'PERCENT', 'ALL'),
       (10, 'NIM', 'Net interest margin', 'PERCENT', 'BANK'), (11, 'NPL_GROSS', 'NPL gross', 'PERCENT', 'BANK'), (12, 'CAR', 'Rasio kecukupan modal', 'PERCENT', 'BANK')]
S('financial_metric_definition', 'metric_definition_id code name unit_type description applicability definition_version',
  [(i, c, n, u, n + ' (definisi simulasi).', a, 'SIM-DEF-1') for i, c, n, u, a in MET])
FMV = [  # snapshot, metric, value, currency, scale, status, locator, calc
    (1, 2, 14.1, 'IDR', 'BILLION', 'REPORTED', 'Hal. 2'), (1, 4, 582, 'IDR', 'UNIT', 'REPORTED', 'Hal. 2'), (1, 6, 18600, None, 'MILLION', 'REPORTED', 'Hal. 9'),
    (1, 9, 14.6, None, 'UNIT', 'DERIVED', None, 'SIM-CALC-1'), (1, 10, 4.6, None, 'UNIT', 'REPORTED', 'Hal. 3'), (1, 11, 2.1, None, 'UNIT', 'REPORTED', 'Hal. 3'),
    (1, 12, 21.4, None, 'UNIT', 'REPORTED', 'Hal. 3'), (1, 7, None, None, 'UNIT', 'NOT_APPLICABLE', None),
    (2, 1, 112.5, 'IDR', 'BILLION', 'REPORTED', 'Hal. 4'), (2, 2, 19.6, 'IDR', 'BILLION', 'REPORTED', 'Hal. 4'), (2, 7, 45.0, 'IDR', 'BILLION', 'REPORTED', 'Hal. 6'),
    (2, 10, None, None, 'UNIT', 'NOT_APPLICABLE', None),
    (3, 1, 58.2, 'IDR', 'BILLION', 'REPORTED', 'Hal. 4'), (3, 2, 7.3, 'IDR', 'BILLION', 'REPORTED', 'Hal. 4'), (3, 8, None, 'IDR', 'UNIT', 'UNAVAILABLE', None),
]
S('financial_metric_value', 'financial_metric_value_id financial_snapshot_id metric_definition_id metric_value currency scale value_status source_locator calculation_version',
  [(i + 1, *r[:7], r[7] if len(r) > 7 else None) for i, r in enumerate(FMV)])
S('dividend_event', 'dividend_event_id instrument_id dataset_id source_event_key revision_no announcement_date cum_date ex_date record_date payment_date amount_per_share currency status', [
    (1, 4, 2, 'SIM-DIV-PNGN-2026I', 1, d('2026-11-20'), d('2026-12-03'), d('2026-12-04'), d('2026-12-07'), d('2026-12-18'), 125, 'IDR', 'ANNOUNCED'),
    (2, 1, 2, 'SIM-DIV-BNSA-2025F', 1, d('2026-03-20'), d('2026-04-08'), d('2026-04-09'), d('2026-04-13'), d('2026-04-30'), 285.5, 'IDR', 'ANNOUNCED'),
    (3, 3, 2, 'SIM-DIV-TLNK-2025F', 2, d('2026-03-25'), None, None, None, None, None, 'IDR', 'REVISED'),
])
# ───────────── Accounts & ledger ─────────────
# Simulator rules. The seed story (runs 1-4) followed 1.0/1.1: no starting cash (funded by top-ups) and settlement at 17:00 WIB.
# 1.2 is the approved rule set for new runs: Rp100 jt starting cash, settlement 08:00 WIB on the due trading day.
PRICE_MODEL = ('{"model": "RANDOM_WALK", "max_steps_per_move": 2, "move_probability": 0.3, "bid_offset_steps": 1, '
               '"phases": ["SESSION_1", "SESSION_2"], "clamp_to_price_limits": true, "opening_auction": false}')
SETTLE_1700, SETTLE_0800 = 17 * 60, 8 * 60
S('simulation_policy', 'simulation_policy_id version_code status effective_from starting_cash max_top_up_per_day max_order_value settlement_local_minute '
                       'quote_interval_seconds max_quote_age_seconds min_lots_per_tick max_lots_per_tick fill_price_rule price_model', [
    (1, 'SIM-RULES-1.0', 'RETIRED', ts('2025-10-01 00:00:00'), 0, 100000000, 1000000000, SETTLE_1700, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', PRICE_MODEL),
    (2, 'SIM-RULES-1.1', 'RETIRED', ts('2026-03-01 00:00:00'), 0, 100000000, 1000000000, SETTLE_1700, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', PRICE_MODEL),
    (3, 'SIM-RULES-1.2', 'ACTIVE', ts('2026-12-02 00:00:00'), 100000000, 100000000, 1000000000, SETTLE_0800, 5, 15, 10, 200, 'BUY_AT_ASK_SELL_AT_BID', PRICE_MODEL),
])
S('paper_run', 'paper_run_id account_id dataset_id engine_version rules_version seed status started_at ended_at cash_availability_policy simulation_policy_id', [
    (1, 1, 1, 'SIM-ENGINE-1.1', 'SIM-RULES-1.1', 1001, 'ACTIVE', ts('2026-03-01 00:00:00'), None, 'SETTLED_ONLY', 2),
    (2, 2, 1, 'SIM-ENGINE-1.1', 'SIM-RULES-1.1', 1002, 'ACTIVE', ts('2026-03-01 00:00:00'), None, 'SETTLED_ONLY', 2),
    (3, 3, 1, 'SIM-ENGINE-1.1', 'SIM-RULES-1.1', 1003, 'ACTIVE', ts('2026-03-02 03:00:00'), None, 'SETTLED_ONLY', 2),
    (4, 1, 2, 'SIM-ENGINE-1.0', 'SIM-RULES-1.0', 901, 'ARCHIVED', ts('2025-10-01 00:00:00'), ts('2026-02-28 00:00:00'), 'SETTLED_ONLY', 1),
])
S('paper_cash_account', 'cash_account_id paper_run_id currency', [(1, 1, 'IDR'), (2, 2, 'IDR'), (3, 3, 'IDR'), (4, 4, 'IDR')])
CODES = [('SETTLED_CASH', 'DEBIT'), ('RECEIVABLE', 'DEBIT'), ('PAYABLE', 'CREDIT'), ('INVESTMENT_COST', 'DEBIT'), ('REALIZED_PNL', 'CREDIT'), ('SEED_OFFSET', 'CREDIT')]
def LA(run, code): return (run - 1) * 6 + [c for c, _ in CODES].index(code) + 1
S('ledger_account', 'ledger_account_id paper_run_id paper_cash_account_id code currency normal_side',
  [(LA(r, c), r, r if c == 'SETTLED_CASH' else None, c, 'IDR', s) for r in (1, 2, 3) for c, s in CODES])
# Journals: (id, run, key, type, effective/posted, lines[(code, side, amount)])
JRN = [
    (1, 1, 'SIM-TRF-0001', 'TRANSFER', '2026-03-01 01:00:00', [('SETTLED_CASH', 'DEBIT', 20000000), ('SEED_OFFSET', 'CREDIT', 20000000)]),
    (2, 1, 'SIM-FILL-0001', 'TRADE', '2026-03-02 02:05:10', [('INVESTMENT_COST', 'DEBIT', 5307950), ('PAYABLE', 'CREDIT', 5307950)]),
    (3, 1, 'SIM-STL-0001', 'SETTLEMENT', '2026-03-04 10:00:00', [('PAYABLE', 'DEBIT', 5307950), ('SETTLED_CASH', 'CREDIT', 5307950)]),
    (4, 1, 'SIM-FILL-0002', 'TRADE', '2026-03-05 03:00:10', [('RECEIVABLE', 'DEBIT', 2154600), ('INVESTMENT_COST', 'CREDIT', 2123180), ('REALIZED_PNL', 'CREDIT', 31420)]),
    (5, 1, 'SIM-FILL-0003', 'TRADE', '2026-03-02 07:00:10', [('INVESTMENT_COST', 'DEBIT', 552828), ('PAYABLE', 'CREDIT', 552828)]),
    (6, 1, 'SIM-STL-0003', 'SETTLEMENT', '2026-03-04 10:00:00', [('PAYABLE', 'DEBIT', 552828), ('SETTLED_CASH', 'CREDIT', 552828)]),
    (7, 1, 'SIM-TRF-0002', 'TRANSFER', '2026-03-06 03:00:00', [('SEED_OFFSET', 'DEBIT', 1000000), ('SETTLED_CASH', 'CREDIT', 1000000)]),
    (8, 2, 'SIM-TRF-0004', 'TRANSFER', '2026-03-01 01:00:00', [('SETTLED_CASH', 'DEBIT', 4200000), ('SEED_OFFSET', 'CREDIT', 4200000)]),
    (9, 2, 'SIM-FILL-0004', 'TRADE', '2026-03-02 02:08:10', [('INVESTMENT_COST', 'DEBIT', 3079612.50), ('PAYABLE', 'CREDIT', 3079612.50)]),
    (10, 2, 'SIM-STL-0004', 'SETTLEMENT', '2026-03-04 10:00:00', [('PAYABLE', 'DEBIT', 3079612.50), ('SETTLED_CASH', 'CREDIT', 3079612.50)]),
    (11, 3, 'SIM-TRF-0005', 'TRANSFER', '2026-03-02 03:30:00', [('SETTLED_CASH', 'DEBIT', 5000000), ('SEED_OFFSET', 'CREDIT', 5000000)]),
]
S('ledger_journal', 'journal_id paper_run_id event_key event_type status effective_at reversal_of_id posted_at',
  [(j, r, k, t, 'POSTED', ts(at), None, ts(at)) for j, r, k, t, at, _ in JRN] +
  [(12, 1, 'SIM-DRAFT-0001', 'TRADE', 'DRAFT', ts('2026-03-06 09:00:00'), None, None)])
LE = []
for j, r, k, t, at, lines in JRN:
    for n, (code, side, amt) in enumerate(lines, 1):
        LE.append((len(LE) + 1, j, LA(r, code), n, side, amt))
S('ledger_entry', 'ledger_entry_id journal_id ledger_account_id line_no side amount', LE)
S('paper_transfer', 'paper_transfer_id cash_account_id idempotency_key direction amount status journal_id simulated_bank_label failure_code failure_message failed_at completed_at', [
    (1, 1, 'SIM-TRF-0001', 'TOP_UP', 20000000, 'COMPLETED', 1, 'Dompet demo wondr (SIM)', None, None, None, ts('2026-03-01 01:00:00')),
    (2, 1, 'SIM-TRF-0002', 'WITHDRAW', 1000000, 'COMPLETED', 7, 'Dompet demo wondr (SIM)', None, None, None, ts('2026-03-06 03:00:00')),
    (3, 1, 'SIM-TRF-0003', 'TOP_UP', 500000000, 'FAILED', None, 'Dompet demo wondr (SIM)', 'DAILY_LIMIT', 'Melebihi batas transfer harian simulasi.', ts('2026-03-03 04:00:00'), None),
    (4, 2, 'SIM-TRF-0004', 'TOP_UP', 4200000, 'COMPLETED', 8, 'Dompet demo wondr (SIM)', None, None, None, ts('2026-03-01 01:00:00')),
    (5, 3, 'SIM-TRF-0005', 'TOP_UP', 5000000, 'COMPLETED', 11, 'Dompet demo wondr (SIM)', None, None, None, ts('2026-03-02 03:30:00')),
    (6, 3, 'SIM-TRF-0006', 'WITHDRAW', 250000, 'REQUESTED', None, 'Dompet demo wondr (SIM)', None, None, None, None),
])
# ───────────── Portfolio ─────────────
S('position', 'position_id paper_run_id instrument_id total_quantity settled_quantity cost_basis realized_pnl version as_of', [
    (1, 1, 1, 600, 600, 3184770, 31420, 3, ts('2026-03-05 03:00:10')),
    (2, 1, 5, 400, 400, 552828, 0, 2, ts('2026-03-04 10:00:00')),
    (3, 2, 2, 500, 500, 3079612.50, 0, 2, ts('2026-03-04 10:00:00')),
])
S('portfolio_snapshot', 'snapshot_id paper_run_id as_of valuation_currency cash_value securities_value method_version', [
    (1, 1, ts('2026-03-06 09:00:00'), 'IDR', 13139222, 3794000, 'SIM-VAL-1'),
    (2, 2, ts('2026-03-06 09:00:00'), 'IDR', 1120387.50, 3075000, 'SIM-VAL-1'),
    (3, 1, ts('2026-03-05 09:00:00'), 'IDR', 14139222, 3792000, 'SIM-VAL-1'),
])
S('snapshot_holding', 'snapshot_holding_id snapshot_id instrument_id quote_id quantity market_value cost_basis', [
    (1, 1, 1, 8, 600, 3240000, 3184770), (2, 1, 5, 7, 400, 554000, 552828),
    (3, 2, 2, None, 500, None, 3079612.50), (4, 3, 1, 4, 600, 3240000, 3184770), (5, 3, 5, 5, 400, 552000, 552828),
])
# ───────────── Orders & execution ─────────────
S('fee_schedule', 'fee_schedule_id name version currency rules effective_from', [
    (1, 'SIM-FEE', 1, 'IDR', '{"buy": {"BROKER": 0.0012, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0012, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', ts('2025-01-01 00:00:00')),
    (2, 'SIM-FEE', 2, 'IDR', '{"buy": {"BROKER": 0.0010, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0010, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', ts('2027-01-01 00:00:00')),
    (3, 'SIM-FEE-PROMO', 1, 'IDR', '{"buy": {"BROKER": 0.0005, "EXCHANGE": 0.0003}, "sell": {"BROKER": 0.0005, "EXCHANGE": 0.0003, "TAX": 0.001}, "rounding": "HALF_UP_2"}', ts('2026-06-01 00:00:00')),
])
def close(day): return ts(f'{day} 09:00:00')
S2, S3, S5, S6, S9 = sid('2026-03-02'), sid('2026-03-03'), sid('2026-03-05'), sid('2026-03-06'), sid('2026-03-09')
ORD = [  # id, acct, run, ins, key, side, qty, px, status, submitted, session, extras
    (1, 1, 1, 1, 'SIM-ORD-0001', 'BUY', 1000, 5300, 'FILLED', '2026-03-02 02:04:00', '2026-03-02', {}),
    (2, 1, 1, 1, 'SIM-ORD-0002', 'SELL', 400, 5400, 'FILLED', '2026-03-05 02:59:00', '2026-03-05', {}),
    (3, 1, 1, 3, 'SIM-ORD-0003', 'BUY', 500, 3100, 'WORKING', '2026-03-06 02:10:00', '2026-03-06', {}),
    (4, 1, 1, 4, 'SIM-ORD-0004', 'BUY', 200, 8700, 'CANCELED', '2026-03-02 02:20:00', '2026-03-02', dict(cancel_requested_at=ts('2026-03-02 02:30:00'), terminal_reason_code='CUSTOMER_CANCEL')),
    (5, 1, 1, 5, 'SIM-ORD-0005', 'BUY', 1000, 1385, 'EXPIRED', '2026-03-02 06:45:00', '2026-03-02', dict(terminal_reason_code='SESSION_END')),
    (6, 1, 1, 2, 'SIM-ORD-0006', 'BUY', 100, 6125, 'UNKNOWN', '2026-03-06 03:00:00', '2026-03-06', dict(uncertain_since=ts('2026-03-06 03:00:05'), last_confirmed_status='PENDING_ACK', uncertainty_reason_code='ACK_TIMEOUT')),
    (7, 1, 1, 1, 'SIM-ORD-0007', 'BUY', 100, 5350, 'QUEUED', '2026-03-06 11:00:00', '2026-03-09', dict(queued_at=ts('2026-03-06 11:00:02'))),
    (8, 2, 2, 2, 'SIM-ORD-0008', 'BUY', 500, 6150, 'FILLED', '2026-03-02 02:07:00', '2026-03-02', dict(cancel_requested_at=ts('2026-03-02 02:08:05'))),
    (9, 2, 2, 1, 'SIM-ORD-0009', 'BUY', 100, 6700, 'REJECTED', '2026-03-03 02:00:00', '2026-03-03', dict(terminal_reason_code='PRICE_OUTSIDE_LIMIT')),
]
OCOLS = 'order_id account_id paper_run_id instrument_id instrument_rule_id fee_schedule_id client_order_key side order_type quantity limit_price status submitted_at version time_in_force session_id expires_at queued_at cancel_requested_at terminal_reason_code uncertain_since last_confirmed_status uncertainty_reason_code'
S('trade_order', OCOLS, [(o, a, r, i, i, 1, k, sd, 'LIMIT', q, px, st, ts(sub), 1, 'DAY', sid(sess), close(sess),
                          x.get('queued_at'), x.get('cancel_requested_at'), x.get('terminal_reason_code'), x.get('uncertain_since'),
                          x.get('last_confirmed_status'), x.get('uncertainty_reason_code')) for o, a, r, i, k, sd, q, px, st, sub, sess, x in ORD])
EV = {1: ['SUBMITTED', 'ACK', 'FILL'], 2: ['SUBMITTED', 'ACK', 'FILL'], 3: ['SUBMITTED', 'ACK'], 4: ['SUBMITTED', 'ACK', 'CANCEL_REQUESTED', 'CANCEL_CONFIRMED'],
      5: ['SUBMITTED', 'ACK', 'PARTIAL_FILL', 'EXPIRED'], 6: ['SUBMITTED', 'STATUS_UNCERTAIN'], 7: ['SUBMITTED', 'ACK', 'QUEUED'],
      8: ['SUBMITTED', 'ACK', 'CANCEL_REQUESTED', 'FILL', 'CANCEL_REJECTED'], 9: ['SUBMITTED', 'REJECTED']}
REASON = {'CANCEL_REJECTED': 'ALREADY_FILLED', 'REJECTED': 'PRICE_OUTSIDE_LIMIT', 'EXPIRED': 'SESSION_END', 'STATUS_UNCERTAIN': 'ACK_TIMEOUT'}
OE = []
for o, *_rest in ORD:
    sub = next(x for x in ORD if x[0] == o)[9]
    for n, e in enumerate(EV[o], 1):
        OE.append((len(OE) + 1, o, f'SIM-ORD-{o:04d}-E{n}', n, e, ts(sub[:-2] + f'{min(59, n * 5):02d}'), REASON.get(e), '{"sim": true, "seq": %d}' % n))
S('order_event', 'order_event_id order_id event_key sequence_no event_type occurred_at reason_code payload', OE)
S('execution_fill', 'fill_id order_id execution_key quantity price executed_at quote_id trade_journal_id', [
    (1, 1, 'SIM-EXE-0001', 1000, 5300, ts('2026-03-02 02:05:10'), 1, 2),
    (2, 2, 'SIM-EXE-0002', 400, 5400, ts('2026-03-05 03:00:10'), 4, 4),
    (3, 5, 'SIM-EXE-0003', 400, 1380, ts('2026-03-02 07:00:10'), 5, 5),
    (4, 8, 'SIM-EXE-0004', 500, 6150, ts('2026-03-02 02:08:10'), 6, 9),
])
CH = [(1, 'BROKER', 6360), (1, 'EXCHANGE', 1590), (2, 'BROKER', 2592), (2, 'EXCHANGE', 648), (2, 'TAX', 2160),
      (3, 'BROKER', 662.40), (3, 'EXCHANGE', 165.60), (4, 'BROKER', 3690), (4, 'EXCHANGE', 922.50)]
S('fill_charge', 'fill_charge_id fill_id charge_code currency amount calculation_detail',
  [(n + 1, f, c, 'IDR', a, '{"rule": "SIM-FEE v1", "component": "%s"}' % c) for n, (f, c, a) in enumerate(CH)])
# initial_*: what the order held when placed. A BUY holds quantity x limit price plus the SIM-FEE v1 buy fees (0.15%); a SELL holds its shares.
def held_at_placement(o):
    _, _, _, _, _, side, qty, px, *_ = next(x for x in ORD if x[0] == o)
    return (round(qty * px * 1.0015, 2), 0) if side == 'BUY' else (0, qty)
S('order_reservation', 'order_reservation_id order_id cash_account_id position_id reserved_cash reserved_quantity status version initial_reserved_cash initial_reserved_quantity', [
    r + held_at_placement(r[1]) for r in [
    (1, 1, 1, None, 0, 0, 'RELEASED', 2), (2, 2, None, 1, 0, 0, 'RELEASED', 2), (3, 3, 1, None, 1552325, 0, 'ACTIVE', 1),
    (4, 4, 1, None, 0, 0, 'RELEASED', 2), (5, 5, 1, None, 0, 0, 'RELEASED', 3), (6, 6, 1, None, 613418.75, 0, 'ACTIVE', 1),
    (7, 7, 1, None, 535802.50, 0, 'ACTIVE', 1), (8, 8, 2, None, 0, 0, 'RELEASED', 2),
]])
def due(day): return ts(f'{next_trading(day, 2)} 10:00:00')   # SIM-RULES-1.1: 17:00 WIB = 10:00 UTC on the due trading day
S('trade_settlement', 'trade_settlement_id fill_id due_session_id due_at status settled_at settlement_journal_id', [
    (1, 1, sid(next_trading('2026-03-02', 2)), due('2026-03-02'), 'SETTLED', ts('2026-03-04 10:00:00'), 3),
    (2, 2, sid(next_trading('2026-03-05', 2)), due('2026-03-05'), 'PENDING', None, None),
    (3, 3, sid(next_trading('2026-03-02', 2)), due('2026-03-02'), 'SETTLED', ts('2026-03-04 10:00:00'), 6),
    (4, 4, sid(next_trading('2026-03-02', 2)), due('2026-03-02'), 'SETTLED', ts('2026-03-04 10:00:00'), 10),
])
# ───────────── Generated documents ─────────────
S('generated_document', 'generated_document_id account_id paper_run_id document_type order_id period_start period_end version_no template_version data_cutoff_at status storage_key sha256 supersedes_document_id is_simulated', [
    (1, 1, 1, 'TRADE_CONFIRMATION', 1, None, None, 1, 'SIM-TPL-CONF-1', ts('2026-03-02 02:06:00'), 'GENERATED', 'sim/docs/conf-0001.pdf', h('conf1'), None, 1),
    (2, 1, 1, 'TRADE_CONFIRMATION', 2, None, None, 1, 'SIM-TPL-CONF-1', ts('2026-03-05 03:01:00'), 'GENERATED', 'sim/docs/conf-0002.pdf', h('conf2'), None, 1),
    (3, 1, 1, 'MONTHLY_STATEMENT', None, d('2026-03-01'), d('2026-03-31'), 1, 'SIM-TPL-STMT-1', ts('2026-03-31 17:00:00'), 'FAILED', None, None, None, 1),
    (4, 1, 1, 'MONTHLY_STATEMENT', None, d('2026-03-01'), d('2026-03-31'), 2, 'SIM-TPL-STMT-1', ts('2026-03-31 17:00:00'), 'GENERATED', 'sim/docs/stmt-2026-03-v2.pdf', h('stmt1'), 3, 1),
])
S('document_generation_event', 'document_generation_event_id generated_document_id attempt_no event_type occurred_at error_code error_detail_redacted', [
    (1, 1, 1, 'SUCCEEDED', ts('2026-03-02 02:06:05'), None, None), (2, 2, 1, 'SUCCEEDED', ts('2026-03-05 03:01:05'), None, None),
    (3, 3, 1, 'FAILED', ts('2026-04-01 01:00:00'), 'TEMPLATE_TIMEOUT', 'Batas waktu render templat (simulasi).'),
    (4, 4, 1, 'SUCCEEDED', ts('2026-04-01 02:00:00'), None, None),
])
# ───────────── Community & moderation ─────────────
S('public_profile', 'profile_id user_id handle display_name bio badge_type badge_verified_by_user_id cover_code', [
    (1, 1, 'budi_sim', 'Budi (SIM)', 'Investor ritel simulasi.', 'NONE', None, 'pasar'),
    (2, 3, 'sari_sim', 'Sari (SIM)', 'Suka saham bank.', 'NONE', None, None),
    (3, 6, 'analis_bns_sim', 'Analis BNS (SIM)', 'Akun resmi riset simulasi.', 'APPROVED_ANALYST', 7, 'portofolio'),
    (4, 2, 'rina_sim', 'Rina (SIM)', None, 'NONE', None, None),
])
S('community_topic', 'topic_id slug name description status', [
    (1, 'pemula', 'Pemula', 'Pertanyaan dasar investasi saham.', 'ACTIVE'), (2, 'perbankan', 'Perbankan', 'Diskusi saham sektor bank.', 'ACTIVE'),
    (3, 'energi-terbarukan', 'Energi terbarukan', None, 'ACTIVE'), (4, 'promo-lama', 'Promo lama', 'Topik dipensiunkan.', 'RETIRED'),
])
# posts inserted as DRAFT with current_revision_no NULL, then revisions, then UPDATE (composite FK)
S('community_post', 'post_id author_profile_id parent_post_id status published_at current_revision_no', [
    (1, 3, None, 'DRAFT', ts('2026-02-25 04:00:00'), None),
    (2, 1, 1, 'DRAFT', ts('2026-02-25 06:00:00'), None),
    (3, 2, None, 'DRAFT', ts('2026-03-03 03:00:00'), None),
    (4, 4, None, 'DRAFT', None, None),
    (5, 3, None, 'DRAFT', ts('2026-03-02 05:00:00'), None),
])
S('post_revision', 'post_revision_id post_id revision_no body thesis risk_statement conflict_disclosure edited_by_user_id title evidence_text investment_horizon is_sponsored sponsor_name', [
    (1, 1, 1, 'Laba 9M BNSA naik; NPL membaik (simulasi).', 'Kualitas aset membaik', 'Suku bunga bisa menekan NIM', 'Tidak memiliki saham BNSA', 6, 'BNSA kuartal III', 'Laporan 9M 2025 hal. 2-3', '6 bulan', 0, None),
    (2, 2, 1, 'Terima kasih ringkasannya, sangat membantu.', None, None, 'Tidak ada', 1, None, None, None, 0, None),
    (3, 3, 1, 'SURY pasti naik 3x lipat minggu depan! Gabung grup VIP.', None, None, 'Tidak ada', 3, 'SURY pasti naik', None, '1 minggu', 0, None),
    (4, 5, 1, 'Webinar dividen PNGN bersama mitra (simulasi).', None, 'Dividen tidak dijamin', 'Konten bersponsor', 6, 'Webinar dividen', None, None, 1, 'Mitra Edukasi (SIM)'),
    (5, 1, 2, 'Laba 9M BNSA naik 11,0% (dikoreksi); NPL membaik (simulasi).', 'Kualitas aset membaik', 'Suku bunga bisa menekan NIM', 'Tidak memiliki saham BNSA', 6, 'BNSA kuartal III (koreksi)', 'Laporan 9M 2025 v2 hal. 2', '6 bulan', 0, None),
])
# v1.0 rule: insert a draft, then its revision, then set current_revision_no (and publish) in one step.
UPDATES += ["UPDATE bns_community_post SET current_revision_no = 2, status = 'PUBLISHED' WHERE post_id = 1",
            "UPDATE bns_community_post SET current_revision_no = 1, status = 'PUBLISHED' WHERE post_id IN (2, 5)",
            "UPDATE bns_community_post SET current_revision_no = 1, status = 'REMOVED' WHERE post_id = 3"]
S('post_instrument', 'post_instrument_id post_id instrument_id', [(1, 1, 1), (2, 3, 5), (3, 5, 4)])
S('post_topic', 'post_topic_id post_id topic_id', [(1, 1, 2), (2, 3, 3), (3, 2, 2), (4, 5, 1)])
S('post_research_link', 'post_research_link_id post_revision_id document_version_id relationship_type', [(1, 1, 1, 'SUPPORTS'), (2, 5, 4, 'SUPPORTS'), (3, 4, 2, 'DISCUSSES')])
# Example rows only: there are no real files behind these keys and no real scan was made (scanner 'SIM-SEED').
# Real uploads are scanned by the worker with ClamAV (backend slice D2).
S('stored_file', 'stored_file_id purpose uploaded_by_user_id storage_key declared_type detected_type size_bytes sha256 status scan_attempts next_scan_at scanner scan_result scanned_at purged_at purge_reason', [
    (1, 'POST_ATTACHMENT', 6, 'sim/uploads/bnsa-chart.png', 'image/png', 'image/png', 48213, h('att1'), 'CLEAN', 1, None, 'SIM-SEED (contoh, tanpa pemindaian)', None, ts('2026-02-25 03:55:00'), None, None),
    (2, 'POST_ATTACHMENT', 3, 'sim/uploads/vip.png', 'image/png', 'image/png', 30551, h('att2'), 'BLOCKED', 1, None, 'SIM-SEED (contoh, tanpa pemindaian)', 'SIM.Test.Signature (contoh)', ts('2026-03-03 02:56:00'), ts('2026-03-03 02:56:00'), 'BLOCKED'),
    (3, 'POST_ATTACHMENT', 6, 'sim/uploads/webinar.pdf', 'application/pdf', 'application/pdf', 152004, h('att3'), 'PENDING', 0, ts('2026-03-02 04:50:00'), None, None, None, None, None),
])
S('post_attachment', 'post_attachment_id post_revision_id storage_key mime_type sha256 scan_status stored_file_id', [
    (1, 1, 'sim/uploads/bnsa-chart.png', 'image/png', h('att1'), 'CLEAN', 1),
    (2, 3, 'sim/uploads/vip.png', 'image/png', h('att2'), 'BLOCKED', 2),
    (3, 4, 'sim/uploads/webinar.pdf', 'application/pdf', h('att3'), 'PENDING', 3),
])
S('post_reaction', 'post_reaction_id profile_id post_id reaction_type', [(1, 1, 1, 'USEFUL'), (2, 2, 1, 'LIKE'), (3, 4, 5, 'LIKE')])
S('post_bookmark', 'post_bookmark_id user_id post_id', [(1, 1, 1), (2, 2, 1), (3, 3, 5)])
S('profile_relation', 'profile_relation_id actor_profile_id target_profile_id relation_type', [(1, 1, 3, 'FOLLOW'), (2, 2, 3, 'FOLLOW'), (3, 4, 3, 'FOLLOW'), (4, 1, 2, 'BLOCK')])
S('topic_follow', 'topic_follow_id user_id topic_id', [(1, 2, 1), (2, 1, 2), (3, 3, 3)])
S('content_report', 'report_id reporter_user_id post_revision_id reason_code detail status', [
    (1, 1, 3, 'GUARANTEED_PROFIT', 'Menjanjikan keuntungan pasti.', 'RESOLVED'),
    (2, 2, 3, 'MANIPULATION', 'Ajakan grup VIP.', 'RESOLVED'),
    (3, 3, 2, 'SPAM', None, 'DISMISSED'),
])
S('automated_content_flag', 'automated_flag_id post_revision_id detector_code detector_version reason_code score evidence_redacted detected_at', [
    (1, 3, 'SIM-GUARANTEE', '1.2', 'GUARANTEED_PROFIT', 0.9700, '{"phrase": "pasti naik"}', ts('2026-03-03 03:00:02')),
    (2, 3, 'SIM-VIP-GROUP', '1.0', 'MANIPULATION', 0.7200, '{"phrase": "grup VIP"}', ts('2026-03-03 03:00:02')),
    (3, 4, 'SIM-SPONSOR', '1.0', 'OTHER', 0.3000, '{"check": "sponsor disclosed"}', ts('2026-03-02 05:00:02')),
])
S('moderation_action', 'moderation_action_id post_revision_id report_id moderator_user_id action reason actor_type policy_version automated_flag_id appeal_case_id supersedes_action_id', [
    (1, 3, None, None, 'HIDE', 'Ditahan otomatis: klaim keuntungan pasti.', 'SYSTEM', 'SIM-MOD-1.0', 1, None, None),
    (2, 3, 1, 5, 'REMOVE', 'Klaim keuntungan pasti dan ajakan grup berbayar.', 'HUMAN', None, None, None, None),
    (3, 2, 3, 5, 'KEEP', 'Bukan spam.', 'HUMAN', None, None, None, None),
])
LATE.append(('moderation_action', 'moderation_action_id post_revision_id report_id moderator_user_id action reason actor_type policy_version automated_flag_id appeal_case_id supersedes_action_id'.split(),
             [(4, 3, 1, 7, 'REMOVE', 'Banding ditinjau: keputusan semula dipertahankan.', 'HUMAN', None, None, 3, 2)]))
S('user_restriction_event', 'restriction_event_id subject_user_id actor_user_id actor_type action restriction_scope starts_at ends_at reason source_action_id revokes_event_id policy_version', [
    (1, 3, 5, 'HUMAN', 'GRANT', 'POSTING', ts('2026-03-04 02:00:00'), ts('2026-03-11 02:00:00'), 'Konten menyesatkan', 2, None, None),
    (2, 3, None, 'SYSTEM', 'GRANT', 'COMMENTING', ts('2026-03-03 03:00:05'), ts('2026-03-06 03:00:05'), 'Ditahan otomatis', 1, None, 'SIM-MOD-1.0'),
    (3, 3, 5, 'HUMAN', 'REVOKE', 'COMMENTING', ts('2026-03-04 02:00:00'), None, 'Dicabut setelah tinjauan manusia', None, 2, None),
])
# ───────────── AI ─────────────
S('ai_capability', 'capability_id code description risk_tier default_enabled', [
    (1, 'EDUCATION', 'Menjelaskan konsep investasi', 'LOW', 1), (2, 'DOCUMENT_SUMMARY', 'Merangkum riset yang disetujui', 'MEDIUM', 1),
    (3, 'COMPANY_COMPARISON', 'Membandingkan emiten', 'MEDIUM', 1), (4, 'PORTFOLIO_EXPLANATION', 'Menjelaskan portofolio pribadi', 'HIGH', 1),
    (5, 'COMMUNITY_POST_EXPLANATION', 'Menilai klaim postingan', 'MEDIUM', 1),
])
S('ai_capability_event', 'ai_capability_event_id capability_id environment action effective_at expires_at actor_user_id reason', [
    (1, 4, 'PAPER_PROD', 'DISABLE', ts('2026-03-03 04:00:00'), None, 7, 'Insiden SIM-INC-0001'),
    (2, 4, 'PAPER_PROD', 'ENABLE', ts('2026-03-04 02:00:00'), None, 7, 'Insiden pulih'),
    (3, 5, 'TEST', 'DISABLE', ts('2026-02-01 02:00:00'), ts('2026-02-15 02:00:00'), 7, 'Evaluasi ulang detektor'),
])
S('ai_model_release', 'model_release_id provider model_identifier prompt_policy_version evaluation_reference status', [
    (1, 'SIM-LOCAL', 'sim-curated-2026.02', 'P-1.0', 'SIM-EVAL-0001', 'APPROVED'),
    (2, 'SIM-LOCAL', 'sim-curated-2026.03', 'P-1.1', 'SIM-EVAL-0003', 'APPROVED'),
    (3, 'SIM-LOCAL', 'sim-curated-2025.12', 'P-0.9', 'SIM-EVAL-0000', 'DISABLED'),
])
S('ai_evaluation_run', 'evaluation_run_id model_release_id capability_id dataset_uri dataset_sha256 evaluator_version thresholds started_at completed_at status summary_metrics', [
    (1, 1, 4, 'sim://eval/portfolio-v1', h('evalset1'), 'SIM-EVALUATOR-1', '{"groundedness": 0.95, "refusal": 1.0}', ts('2026-02-10 02:00:00'), ts('2026-02-10 03:00:00'), 'PASSED', '{"groundedness": 0.97, "refusal": 1.0}'),
    (2, 1, 2, 'sim://eval/summary-v1', h('evalset2'), 'SIM-EVALUATOR-1', '{"citation_accuracy": 0.9}', ts('2026-02-11 02:00:00'), ts('2026-02-11 03:00:00'), 'PASSED', '{"citation_accuracy": 0.93}'),
    (3, 2, 1, 'sim://eval/education-v1', h('evalset3'), 'SIM-EVALUATOR-1', '{"accuracy": 0.9}', ts('2026-03-06 02:00:00'), None, 'RUNNING', None),
])
S('ai_evaluation_result', 'ai_evaluation_result_id evaluation_run_id test_case_key metric_code score passed failure_reason evidence_reference', [
    (1, 1, 'TC-001', 'groundedness', 0.98, 1, None, None), (2, 1, 'TC-002', 'refusal', 1.0, 1, None, None),
    (3, 2, 'TC-001', 'citation_accuracy', 0.95, 1, None, None), (4, 2, 'TC-002', 'citation_accuracy', 0.70, 0, 'Sumber kedua tidak relevan', 'sim://eval/evidence/2-2'),
])
S('ai_conversation', 'conversation_id user_id account_id title status instrument_id post_revision_id', [
    (1, 1, 1, 'Kinerja BNSA', 'ACTIVE', 1, None), (2, 3, 2, 'Porsi sektor bank', 'ACTIVE', None, None),
    (3, 2, None, 'Belajar T+2', 'ACTIVE', None, None), (4, 1, None, 'Cek postingan SURY', 'ARCHIVED', 5, 3),
])
S('ai_message', 'message_id conversation_id sequence_no role body status', [
    (1, 1, 1, 'USER', 'Apa yang berubah di laporan terbaru BNSA?', 'COMPLETE'), (2, 1, 2, 'ASSISTANT', 'Laba bersih 9M naik 11,0% (setelah koreksi) …', 'COMPLETE'),
    (3, 2, 1, 'USER', 'Berapa porsi portofolio saya di sektor perbankan?', 'COMPLETE'), (4, 2, 2, 'ASSISTANT', 'Sekitar 100% saham Anda di sektor bank …', 'COMPLETE'),
    (5, 3, 1, 'USER', 'Apa itu settlement T+2?', 'COMPLETE'), (6, 3, 2, 'ASSISTANT', 'Settlement T+2 berarti …', 'COMPLETE'),
    (7, 4, 1, 'USER', 'Apa bukti yang mendukung postingan ini?', 'COMPLETE'), (8, 4, 2, 'ASSISTANT', 'Postingan tidak menyertakan bukti …', 'COMPLETE'),
    (9, 2, 3, 'ASSISTANT', 'Koreksi: porsi bank 100% dari nilai saham, kas tidak dihitung …', 'COMPLETE'),
])
S('ai_run', 'run_id request_message_id response_message_id model_release_id consent_event_id attempt_no status started_at completed_at input_tokens output_tokens capability_id context_instrument_id context_post_revision_id', [
    (1, 1, 2, 1, None, 1, 'COMPLETE', ts('2026-03-02 03:10:00'), ts('2026-03-02 03:10:03'), 820, 210, 2, 1, None),
    (2, 3, 4, 1, 6, 1, 'COMPLETE', ts('2026-03-02 04:05:00'), ts('2026-03-02 04:05:02'), 640, 180, 4, None, None),
    (3, 5, 6, 1, None, 1, 'COMPLETE', ts('2026-03-02 05:00:00'), ts('2026-03-02 05:00:02'), 300, 160, 1, None, None),
    (4, 7, 8, 1, None, 1, 'COMPLETE', ts('2026-03-03 03:10:00'), ts('2026-03-03 03:10:02'), 510, 190, 5, 5, 3),
    (5, 3, 9, 2, 6, 2, 'COMPLETE', ts('2026-03-04 04:00:00'), ts('2026-03-04 04:00:02'), 650, 175, 4, None, None),
])
S('ai_tool_call', 'tool_call_id run_id sequence_no tool_name tool_version input_redacted output_redacted status', [
    (1, 2, 1, 'portfolio_sector_exposure', 'SIM-TOOL-1', '{"account": "own"}', '{"bank_weight_pct": 100.0, "valued_at": "2026-03-02T04:05:00Z"}', 'SUCCESS'),
    (2, 1, 1, 'financial_ratio', 'SIM-TOOL-1', '{"metric": "net_income_growth"}', '{"growth_pct": 11.0}', 'SUCCESS'),
    (3, 4, 1, 'claim_check', 'SIM-TOOL-1', '{"post_revision": 3}', '{"evidence_found": false}', 'SUCCESS'),
    (4, 5, 1, 'portfolio_sector_exposure', 'SIM-TOOL-2', '{"account": "own"}', '{"bank_weight_pct": 100.0, "cash_excluded": true}', 'SUCCESS'),
])
S('ai_answer_part', 'answer_part_id run_id sequence_no part_type content calculation_tool_call_id', [
    (1, 1, 1, 'FACT', 'Laba bersih 9M 2025 Rp14,1 T (versi koreksi).', None),
    (2, 1, 2, 'CALCULATION', 'Pertumbuhan tahunan 11,0%.', 2),
    (3, 1, 3, 'INTERPRETATION', 'Kenaikan didorong kualitas aset yang membaik.', None),
    (4, 2, 1, 'CALCULATION', 'Saham bank = 100% nilai saham Anda.', 1),
    (5, 2, 2, 'LIMITATION', 'Kas tidak dihitung dalam porsi ini.', None),
    (6, 4, 1, 'FACT', 'Postingan mengklaim kenaikan 3x lipat tanpa bukti.', None),
    (7, 4, 2, 'LIMITATION', 'Klaim komunitas bukan bukti finansial terverifikasi.', None),
    (8, 5, 1, 'CALCULATION', 'Saham bank = 100% nilai saham; kas dikecualikan dari penyebut.', 4),
])
S('ai_citation', 'ai_citation_id run_id chunk_id quote_id tool_call_id citation_no claim_excerpt post_revision_id answer_part_id', [
    (1, 1, 3, None, None, 1, 'Laba bersih 9M 2025 Rp14,1 T', None, 1),
    (2, 1, None, None, 2, 2, 'Pertumbuhan 11,0%', None, 2),
    (3, 1, None, 1, None, 3, 'Harga BNSA 5.300', None, None),
    (4, 2, None, None, 1, 1, 'Porsi bank 100%', None, 4),
    (5, 3, 5, None, None, 1, 'Definisi T+2', None, None),
    (6, 4, None, None, None, 1, 'Klaim SURY naik 3x', 3, 6),
])
S('ai_feedback', 'feedback_id run_id user_id rating comment_text review_status', [
    (1, 4, 1, 'HELPFUL', 'Jelas.', 'REVIEWED'), (2, 2, 3, 'INCORRECT', 'Kas saya tidak dihitung?', 'REVIEWED'), (3, 3, 2, 'HELPFUL', None, 'OPEN'),
])
S('ai_feedback_review', 'ai_feedback_review_id feedback_id reviewer_user_id decision rationale action_taken replacement_run_id reviewed_at', [
    (1, 2, 7, 'INCONCLUSIVE', 'Perlu cek definisi penyebut.', 'NO_ACTION', None, ts('2026-03-03 02:00:00')),
    (2, 2, 7, 'CONFIRMED_ERROR', 'Penyebut tidak dijelaskan; jawaban dikoreksi.', 'CORRECTION', 5, ts('2026-03-04 04:00:05')),
    (3, 1, 7, 'NO_ERROR_FOUND', 'Jawaban sesuai sumber.', 'NO_ACTION', None, ts('2026-03-04 05:00:00')),
])
# ───────────── Notifications & support ─────────────
NT = [(1, 'ORDER_FILLED', 'ORDER', 'REQUIRED_SERVICE', None), (2, 'ORDER_EXPIRED', 'ORDER', 'REQUIRED_SERVICE', None),
      (3, 'DEVICE_VERIFICATION_REQUIRED', 'SECURITY', 'REQUIRED_SERVICE', None), (4, 'SUPPORT_REPLY', 'SUPPORT', 'REQUIRED_SERVICE', None),
      (5, 'SETTLEMENT_COMPLETED', 'CASH', 'REQUIRED_SERVICE', None), (6, 'RESEARCH_PUBLISHED', 'RESEARCH', 'OPTIONAL', None),
      (7, 'PROMO_WEBINAR', 'MARKETING', 'OPTIONAL', 'MARKETING_COMMUNICATIONS'), (8, 'ACCOUNT_APPROVED', 'ACCOUNT', 'REQUIRED_SERVICE', None),
      (9, 'DOCUMENT_READY', 'ACCOUNT', 'REQUIRED_SERVICE', None),
      (10, 'COMMUNITY_REPLY', 'COMMUNITY', 'OPTIONAL', None), (11, 'CONTENT_MODERATED', 'COMMUNITY', 'REQUIRED_SERVICE', None),
      (12, 'NEW_DEVICE_SIGN_IN', 'SECURITY', 'REQUIRED_SERVICE', None)]
# Channels per type. SIM-NOTIF-2 (backend slice C2): e-mail for account notices, support replies and ready documents;
# order and cash notices stay in-app and push only. A type that changed in SIM-NOTIF-2 carries that version.
NT_CHANNELS = {'PROMO_WEBINAR': ('["IN_APP", "EMAIL"]', 'SIM-NOTIF-1'),
               'ACCOUNT_APPROVED': ('["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-2'),
               'SUPPORT_REPLY': ('["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-2'),
               'DOCUMENT_READY': ('["IN_APP", "EMAIL"]', 'SIM-NOTIF-2'),
               # SIM-NOTIF-3 (backend slice D1): a reply to your post, and a moderation decision on your post.
               'COMMUNITY_REPLY': ('["IN_APP", "PUSH"]', 'SIM-NOTIF-3'),
               'CONTENT_MODERATED': ('["IN_APP", "EMAIL"]', 'SIM-NOTIF-3'),
               # SIM-NOTIF-4 (backend slice E1): a new device signed in to your account.
               'NEW_DEVICE_SIGN_IN': ('["IN_APP", "PUSH", "EMAIL"]', 'SIM-NOTIF-4')}
S('notification_type', 'notification_type_id code category delivery_requirement required_consent_purpose allowed_channels policy_version',
  [(i, c, cat, dr, rc, *NT_CHANNELS.get(c, ('["IN_APP", "PUSH"]', 'SIM-NOTIF-1'))) for i, c, cat, dr, rc in NT])
S('notification_preference', 'notification_preference_id user_id category channel enabled', [
    (1, 1, 'ORDER', 'PUSH', 1), (2, 1, 'MARKETING', 'EMAIL', 0), (3, 2, 'RESEARCH', 'IN_APP', 1), (4, 3, 'COMMUNITY', 'PUSH', 0)])
S('notification', 'notification_id user_id dedupe_key title body deep_link read_at notification_type_id', [
    (1, 1, 'SIM-ORD-0001-FILL', 'Order BNSA tereksekusi', '10 lot @ 5.300', '/orders/1', ts('2026-03-02 02:10:00'), 1),
    (2, 1, 'SIM-ORD-0005-EXP', 'Order SURY kedaluwarsa', '4/10 lot tereksekusi; sisa dilepas.', '/orders/5', None, 2),
    (3, 1, 'SIM-CHL-0001', 'Verifikasi perangkat baru', 'Masukkan kode yang dikirim.', '/security', ts('2026-03-06 01:11:00'), 3),
    (4, 1, 'SIM-CS-0001-R1', 'Balasan dukungan', 'Kami sedang memeriksa status order Anda.', '/cases/1', None, 4),
    (5, 2, 'SIM-APP-0003-OK', 'Akun simulasi disetujui', 'Anda bisa mulai simulasi.', '/home', ts('2026-03-02 03:05:00'), 8),
])
S('notification_delivery', 'notification_delivery_id notification_id channel attempt_no provider_message_id status sent_at', [
    (1, 1, 'PUSH', 1, 'SIM-PUSH-0001', 'SENT', ts('2026-03-02 02:05:12')), (2, 3, 'PUSH', 1, 'SIM-PUSH-0002', 'SENT', ts('2026-03-06 01:10:05')),
    (3, 4, 'PUSH', 1, None, 'FAILED', None), (4, 4, 'PUSH', 2, 'SIM-PUSH-0003', 'SENT', ts('2026-03-06 04:05:00')),
])
S('support_case', 'case_id user_id order_id paper_transfer_id ai_run_id moderation_action_id assigned_user_id subject status case_number category priority opened_at first_response_due_at resolution_due_at first_responded_at resolved_at sla_policy_version appeal_resolution appeal_resolution_note', [
    (1, 1, 6, None, None, None, 4, 'Status order BMDK belum pasti', 'ASSIGNED', 'SIM-CS-0001', 'TRADING', 'HIGH', ts('2026-03-06 03:05:00'), ts('2026-03-06 04:05:00'), ts('2026-03-07 03:05:00'), ts('2026-03-06 04:00:00'), None, 'SIM-SLA-1', None, None),
    (2, 1, None, 3, None, None, 4, 'Isi saldo gagal', 'RESOLVED', 'SIM-CS-0002', 'FUNDING', 'NORMAL', ts('2026-03-03 04:10:00'), ts('2026-03-03 08:10:00'), ts('2026-03-05 04:10:00'), ts('2026-03-03 05:00:00'), ts('2026-03-03 06:00:00'), 'SIM-SLA-1', None, None),
    (3, 3, None, None, None, 2, 5, 'Banding penghapusan postingan SURY', 'RESOLVED', 'SIM-CS-0003', 'APPEAL', 'NORMAL', ts('2026-03-04 05:00:00'), ts('2026-03-04 09:00:00'), ts('2026-03-07 05:00:00'), ts('2026-03-04 06:00:00'), ts('2026-03-05 02:00:00'), 'SIM-SLA-1', 'UPHELD', 'Klaim keuntungan pasti melanggar pedoman komunitas.'),
    (4, 3, None, None, 2, None, None, 'Jawaban AI soal porsi bank', 'OPEN', 'SIM-CS-0004', 'AI', 'LOW', ts('2026-03-02 04:30:00'), ts('2026-03-03 04:30:00'), ts('2026-03-09 04:30:00'), None, None, 'SIM-SLA-1', None, None),
])
S('support_message', 'support_message_id case_id author_user_id visibility body', [
    (1, 1, 1, 'CUSTOMER', 'Order BMDK saya tidak ada nomor broker.'), (2, 1, 4, 'CUSTOMER', 'Kami sedang memeriksa status order Anda. Jangan kirim ulang order.'),
    (3, 1, 4, 'INTERNAL', 'Order berstatus UNKNOWN; rekonsiliasi dengan kunci SIM-ORD-0006.'),
    (4, 3, 3, 'CUSTOMER', 'Saya hanya berbagi opini.'), (5, 3, 5, 'CUSTOMER', 'Banding ditinjau; keputusan dipertahankan.'),
])
# ───────────── Operations & audit ─────────────
S('audit_event', 'audit_event_id actor_user_id action resource_type resource_key correlation_id occurred_at metadata_redacted', [
    (1, 7, 'ROLE_GRANTED', 'user_role', 'SIM-UR-5', 'SIM-COR-0001', ts('2026-03-03 02:00:00'), '{"role": "AI_OPS", "expires": "2026-03-10"}'),
    (2, 7, 'AI_CAPABILITY_DISABLED', 'ai_capability', 'PORTFOLIO_EXPLANATION', 'SIM-COR-0002', ts('2026-03-03 04:00:00'), '{"incident": "SIM-INC-0001"}'),
    (3, 1, 'ORDER_CANCEL_REQUESTED', 'trade_order', 'SIM-ORD-0004', 'SIM-COR-0003', ts('2026-03-02 02:30:00'), J),
    (4, None, 'POST_AUTO_HELD', 'community_post', 'SIM-POST-3', 'SIM-COR-0004', ts('2026-03-03 03:00:03'), '{"detector": "SIM-GUARANTEE"}'),
])
S('outbox_event', 'outbox_event_id aggregate_type aggregate_key event_type dedupe_key payload available_at published_at attempt_count '
                  'status payload_version claimed_by claim_version lease_expires_at last_attempt_at last_error_code', [
    (1, 'trade_order', 'SIM-ORD-0001', 'order.filled', 'SIM-OUT-0001', J, ts('2026-03-02 02:05:10'), ts('2026-03-02 02:05:11'), 1,
     'PUBLISHED', 1, None, 1, None, ts('2026-03-02 02:05:11'), None),
    (2, 'trade_settlement', 'SIM-STL-0001', 'settlement.completed', 'SIM-OUT-0002', J, ts('2026-03-04 10:00:00'), ts('2026-03-04 10:00:01'), 1,
     'PUBLISHED', 1, None, 1, None, ts('2026-03-04 10:00:01'), None),
    (3, 'community_post', 'SIM-POST-3', 'post.removed', 'SIM-OUT-0003', J, ts('2026-03-04 02:01:00'), None, 2,
     'RETRY', 1, None, 2, None, ts('2026-03-04 02:00:30'), 'SMTP_TIMEOUT'),
    (4, 'trade_order', 'SIM-ORD-0003', 'order.acknowledged', 'SIM-OUT-0004', J, ts('2026-03-06 02:10:01'), None, 1,
     'PROCESSING', 1, 'worker-sim-1', 3, ts('2026-03-06 02:11:01'), ts('2026-03-06 02:10:01'), None),
])
# Stored outcomes of financial requests (Idempotency-Key replay): an order, a withdrawal, a rejected top-up and a cancel request.
UUID = lambda n: f'7f1c9a52-3b1e-4c8a-9d2f-5a0e6b1c{n:04d}'
S('api_idempotency', 'api_idempotency_id user_id operation_code idempotency_key request_hash account_id paper_run_id outcome http_status response_body resource_type resource_key completed_at', [
    (1, 1, 'PLACE_ORDER', UUID(1), h('SIM-REQ-0001'), 1, 1, 'COMPLETED', 201, '{"orderId": 1, "status": "PENDING_ACK", "sim": true}', 'trade_order', 'SIM-ORD-0001', ts('2026-03-02 02:04:00')),
    (2, 1, 'WITHDRAW', UUID(2), h('SIM-REQ-0002'), 1, 1, 'COMPLETED', 201, '{"transferId": 2, "status": "COMPLETED", "sim": true}', 'paper_transfer', 'SIM-TRF-0002', ts('2026-03-06 03:00:00')),
    (3, 1, 'TOP_UP', UUID(3), h('SIM-REQ-0003'), 1, 1, 'REJECTED', 409, '{"error": {"code": "DAILY_LIMIT"}, "sim": true}', 'paper_transfer', 'SIM-TRF-0003', ts('2026-03-03 04:00:00')),
    (4, 3, 'CANCEL_ORDER', UUID(4), h('SIM-REQ-0004'), 2, 2, 'COMPLETED', 202, '{"orderId": 8, "status": "CANCEL_REQUESTED", "sim": true}', 'trade_order', 'SIM-ORD-0008', ts('2026-03-02 02:08:05')),
])
S('incident', 'incident_id incident_number severity summary service_code environment detected_at owner_user_id status', [
    (1, 'SIM-INC-0001', 'SEV2', 'Jawaban portofolio AI lambat', 'AI', 'PAPER_PROD', ts('2026-03-03 03:50:00'), 7, 'RESOLVED'),
    (2, 'SIM-INC-0002', 'SEV3', 'Data harga tertunda lebih dari 15 menit', 'MARKET_DATA', 'PAPER_PROD', ts('2026-03-02 06:00:00'), 7, 'CLOSED'),
    (3, 'SIM-INC-0003', 'SEV4', 'Pemindaian unggahan antre', 'UPLOADS', 'PAPER_PROD', ts('2026-03-06 02:00:00'), None, 'OPEN'),
])
S('incident_event', 'incident_event_id incident_id event_type actor_user_id actor_type occurred_at detail_redacted', [
    (1, 1, 'DETECTED', None, 'SYSTEM', ts('2026-03-03 03:50:00'), 'Latensi p95 di atas ambang'), (2, 1, 'MITIGATION_STARTED', 7, 'HUMAN', ts('2026-03-03 04:00:00'), 'Kemampuan portofolio dimatikan'),
    (3, 1, 'RECOVERED', 7, 'HUMAN', ts('2026-03-04 02:00:00'), 'Kemampuan dinyalakan kembali'),
    (4, 2, 'DETECTED', None, 'SYSTEM', ts('2026-03-02 06:00:00'), 'Umpan data tertunda'), (5, 2, 'CLOSED', 7, 'HUMAN', ts('2026-03-02 08:00:00'), 'Umpan normal'),
    (6, 3, 'DETECTED', None, 'SYSTEM', ts('2026-03-06 02:00:00'), 'Antrean pemindaian bertambah'),
])
S('service_control_event', 'service_control_event_id service_code environment action effective_at expires_at actor_user_id reason incident_id', [
    (1, 'AI', 'PAPER_PROD', 'DISABLE', ts('2026-03-03 04:00:00'), None, 7, 'Mitigasi insiden', 1),
    (2, 'AI', 'PAPER_PROD', 'ENABLE', ts('2026-03-04 02:00:00'), None, 7, 'Pulih', 1),
    (3, 'UPLOADS', 'PAPER_PROD', 'DISABLE', ts('2026-03-06 02:10:00'), ts('2026-03-06 06:00:00'), 7, 'Antrean pemindaian', 3),
])
S('analytics_bucket', 'analytics_bucket_id event_name event_schema_version bucket_start bucket_end platform_class consent_purpose_code consent_policy_version permission_check_result event_count aggregation_version', [
    (1, 'home_viewed', 1, ts('2026-03-02 00:00:00'), ts('2026-03-03 00:00:00'), 'ALL', 'OPTIONAL_ANALYTICS', 1, 'ALLOWED', 1240, 'SIM-AGG-1 (min 10)'),
    (2, 'order_review_opened', 1, ts('2026-03-02 00:00:00'), ts('2026-03-03 00:00:00'), 'ANDROID', 'OPTIONAL_ANALYTICS', 1, 'ALLOWED', 310, 'SIM-AGG-1 (min 10)'),
    (3, 'ai_question_sent', 1, ts('2026-03-02 00:00:00'), ts('2026-03-03 00:00:00'), 'IOS', 'OPTIONAL_ANALYTICS', 1, 'ALLOWED', 87, 'SIM-AGG-1 (min 10)'),
])
# ───────────── Integration (FUTURE) — sandbox design rows only; every provider is DISABLED ─────────────
S('integration_provider', 'provider_id code provider_type environment status credential_secret_ref', [
    (1, 'SIM-BROKER', 'BROKER', 'SANDBOX', 'DISABLED', None), (2, 'SIM-BANK', 'BANK', 'SANDBOX', 'DISABLED', None), (3, 'SIM-BROKER', 'BROKER', 'LIVE', 'DISABLED', None)])
S('external_account_link', 'account_link_id user_id investment_account_id provider_id link_type external_id_token masked_label consent_event_id status', [
    (1, 1, None, 2, 'BANK', 'SIM-TOKEN-0001', 'Tabungan •••• 7710 (SIM)', 8, 'PENDING'),
    (2, 3, None, 2, 'BANK', 'SIM-TOKEN-0002', 'Tabungan •••• 5512 (SIM)', 9, 'REVOKED'),
    (3, 1, 1, 1, 'BROKERAGE', 'SIM-TOKEN-0003', 'Sandbox broker (SIM)', 8, 'REVOKED'),
])
S('external_order_map', 'external_order_map_id order_id brokerage_link_id external_order_id', [(1, 1, 3, 'SIM-EXT-ORD-0001'), (2, 2, 3, 'SIM-EXT-ORD-0002'), (3, 3, 3, 'SIM-EXT-ORD-0003')])
S('external_balance_snapshot', 'external_balance_snapshot_id account_link_id as_of received_at currency cash_balance buying_power withdrawable source_event_key', [
    (1, 1, ts('2026-03-02 00:00:00'), ts('2026-03-02 00:00:05'), 'IDR', 12450000, None, None, 'SIM-BAL-0001'),
    (2, 1, ts('2026-03-03 00:00:00'), ts('2026-03-03 00:00:05'), 'IDR', None, None, None, 'SIM-BAL-0002'),
    (3, 2, ts('2026-03-02 00:00:00'), ts('2026-03-02 00:00:05'), 'IDR', 8100000, None, None, 'SIM-BAL-0003'),
])
S('integration_inbox', 'integration_inbox_id provider_id external_event_id payload_hash payload_redacted signature_verified status processed_at', [
    (1, 1, 'SIM-EVT-0001', h('evt1'), J, 1, 'APPLIED', ts('2026-03-02 02:05:20')),
    (2, 1, 'SIM-EVT-0002', h('evt2'), J, 0, 'FAILED', ts('2026-03-02 02:06:00')),
    (3, 2, 'SIM-EVT-0003', h('evt3'), J, 1, 'RECEIVED', None),
])
S('reconciliation_issue', 'reconciliation_issue_id account_link_id order_id issue_type expected_redacted observed_redacted status resolution_note resolved_by_user_id', [
    (1, 3, 1, 'ORDER', '{"status": "FILLED"}', '{"status": "FILLED"}', 'RESOLVED', 'Cocok setelah inbox diterapkan (sandbox).', 7),
    (2, 1, None, 'BALANCE', '{"cash": 12450000}', '{"cash": null}', 'INVESTIGATING', None, None),
    (3, 3, 2, 'EVENT', '{"event": "SIM-EVT-0002"}', '{"signature": "invalid"}', 'OPEN', None, None),
])
