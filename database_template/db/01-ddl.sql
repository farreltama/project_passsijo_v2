-- 01 DDL (Lab sesi 22) · BIONS ERD v1.1 · dibuat otomatis dari satu definisi skema (tools/schema_v11.json)
-- Awalan tabel BNS_ (BIONS). 119 tabel, 218 foreign key. Target: Oracle Database 23ai Free (PASSSIJO_DEV @ FREEPDB1).
-- Aman dijalankan ulang: hapus view, lalu tabel (CASCADE CONSTRAINTS memutus FK melingkar), lalu buat parent -> child.
-- Konvensi: PK <nama>_id NUMBER identity mulai 1001 (seed memakai id < 1000), waktu dalam UTC, uang NUMBER(15,2),
--           boolean NUMBER(1) 0/1, JSON disimpan di VARCHAR2(4000) dengan CHECK (kolom IS JSON).

-- 1. Hapus objek lama
DROP VIEW IF EXISTS bns_query_utama;
DROP VIEW IF EXISTS bns_cek_validasi;
DROP VIEW IF EXISTS bns_lap_tanpa_pasangan;
DROP VIEW IF EXISTS bns_lap_ringkasan;
DROP TABLE IF EXISTS bns_support_message CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_support_case CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_user_restriction_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_moderation_action CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_service_control_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_feedback_review CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_feedback CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_citation CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_answer_part CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_tool_call CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_run CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_research_link CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_financial_metric_value CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_company_financial_snapshot CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_risk_assessment CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_application_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_account_application CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_reconciliation_issue CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_integration_inbox CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_external_balance_snapshot CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_external_order_map CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_external_account_link CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_integration_provider CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_analytics_bucket CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_incident_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_incident CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_api_idempotency CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_outbox_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_audit_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_notification_delivery CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_notification CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_notification_preference CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_notification_type CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_evaluation_result CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_evaluation_run CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_capability_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_capability CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_model_release CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_message CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ai_conversation CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_trading_idea CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_research_workflow_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_document_author CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_research_author CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_research_access_grant CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_document_instrument CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_document_chunk CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_document_version CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_research_document CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_automated_content_flag CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_content_report CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_topic CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_topic_follow CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_community_topic CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_profile_relation CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_bookmark CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_reaction CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_attachment CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_instrument CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_post_revision CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_community_post CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_public_profile CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_stored_file CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_document_generation_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_generated_document CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_trade_settlement CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_order_reservation CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_fill_charge CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_execution_fill CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_order_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_trade_order CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_fee_schedule CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_snapshot_holding CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_portfolio_snapshot CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_position CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_paper_transfer CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ledger_entry CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ledger_journal CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_ledger_account CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_paper_cash_account CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_paper_run CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_simulation_policy CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_investment_account CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_dividend_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_financial_metric_definition CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_watchlist_item CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_watchlist CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_order_book_level CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_order_book_snapshot CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_index_constituent CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_index_daily_bar CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_market_index CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_market_daily_bar CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_market_quote CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_market_dataset CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument_notation_assignment CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_special_notation CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument_board_assignment CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_listing_board CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument_sector_assignment CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_sector CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument_suspension CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument_rule CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_instrument CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_session_phase CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_trading_session CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_venue CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_consent_event CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_consent_policy CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_push_registration CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_refresh_token CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_auth_session CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_user_preference CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_device_verification CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_device CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_user_role CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_role CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_auth_identity CASCADE CONSTRAINTS PURGE;
DROP TABLE IF EXISTS bns_app_users CASCADE CONSTRAINTS PURGE;

-- 2. Buat tabel (parent dulu, child sesudahnya)

-- ───────── Identity & access ─────────
CREATE TABLE bns_app_users (
  user_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  username VARCHAR2(50) NOT NULL,
  password_hash VARCHAR2(200),
  role VARCHAR2(20) NOT NULL,
  status VARCHAR2(24) DEFAULT 'ACTIVE' NOT NULL,
  email_normalized VARCHAR2(400),
  email_verified_at TIMESTAMP,
  closed_at TIMESTAMP,
  failed_login_count NUMBER(10) DEFAULT 0 NOT NULL,
  locked_until TIMESTAMP,
  password_changed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_app_users PRIMARY KEY (user_id),
  CONSTRAINT uq_bns_app_users_username UNIQUE (username),
  CONSTRAINT uq_bns_app_users_email_normalized UNIQUE (email_normalized),
  CONSTRAINT ck_bns_app_users_password_hash CHECK (password_hash IS NULL OR (LENGTH(password_hash) = 60 AND SUBSTR(password_hash, 1, 4) IN ('$2a$', '$2b$', '$2y$'))),
  CONSTRAINT ck_bns_app_users_role CHECK (role IN ('CUSTOMER', 'STAFF', 'SYSTEM')),
  CONSTRAINT ck_bns_app_users_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'CLOSED')),
  CONSTRAINT ck_bns_app_users_failed_login_count CHECK (failed_login_count >= 0)
);
COMMENT ON TABLE bns_app_users IS 'Private application identity; never use this table as a public community profile.';
COMMENT ON COLUMN bns_app_users.user_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_app_users.username IS 'Unique sign-in name for the demo/lab login. Simulated values only.';
COMMENT ON COLUMN bns_app_users.password_hash IS 'bcrypt hash (cost 12 or higher) of the local sign-in password; never the password itself. NULL when the user has no local password: identity-provider users, SYSTEM actors and demo users before the backend seed sets one.';
COMMENT ON COLUMN bns_app_users.role IS 'Login tier: CUSTOMER app, STAFF console or SYSTEM actor. Staff duties come from time-bound user_role grants.';
COMMENT ON COLUMN bns_app_users.status IS 'ACTIVE / SUSPENDED / CLOSED.';
COMMENT ON COLUMN bns_app_users.email_normalized IS 'Optional normalized contact; verify before use.';
COMMENT ON COLUMN bns_app_users.email_verified_at IS 'Verification completion.';
COMMENT ON COLUMN bns_app_users.closed_at IS 'Logical closure time.';
COMMENT ON COLUMN bns_app_users.failed_login_count IS 'Consecutive failed local sign-ins; reset to 0 after a successful sign-in.';
COMMENT ON COLUMN bns_app_users.locked_until IS 'Local sign-in is refused until this time after too many failed attempts.';
COMMENT ON COLUMN bns_app_users.password_changed_at IS 'Last password change; sessions issued before it are revoked.';
COMMENT ON COLUMN bns_app_users.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_auth_identity (
  auth_identity_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  issuer VARCHAR2(200) NOT NULL,
  subject VARCHAR2(400) NOT NULL,
  last_authenticated_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_auth_identity PRIMARY KEY (auth_identity_id),
  CONSTRAINT uq_bns_auth_identity_issuer_subject UNIQUE (issuer, subject),
  CONSTRAINT fk_bns_auth_identity_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id)
);
COMMENT ON TABLE bns_auth_identity IS 'Maps an external identity-provider subject to a local user.';
COMMENT ON COLUMN bns_auth_identity.auth_identity_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_auth_identity.user_id IS 'Owner.';
COMMENT ON COLUMN bns_auth_identity.issuer IS 'Identity-provider issuer.';
COMMENT ON COLUMN bns_auth_identity.subject IS 'Provider subject; not a display name.';
COMMENT ON COLUMN bns_auth_identity.last_authenticated_at IS 'Latest verified authentication.';
COMMENT ON COLUMN bns_auth_identity.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_role (
  role_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(40) NOT NULL,
  description VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_role PRIMARY KEY (role_id),
  CONSTRAINT uq_bns_role_code UNIQUE (code),
  CONSTRAINT ck_bns_role_code CHECK (code IN ('CUSTOMER', 'MODERATOR', 'SUPPORT', 'RESEARCH_PUBLISHER', 'COMPLIANCE', 'TRADING_OPS', 'AI_OPS', 'SECURITY_OPS', 'ADMIN'))
);
COMMENT ON TABLE bns_role IS 'Staff or application role catalog.';
COMMENT ON COLUMN bns_role.role_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_role.code IS 'CUSTOMER / MODERATOR / SUPPORT / RESEARCH_PUBLISHER / COMPLIANCE / TRADING_OPS / AI_OPS / SECURITY_OPS / ADMIN.';
COMMENT ON COLUMN bns_role.description IS 'Role purpose.';
COMMENT ON COLUMN bns_role.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_user_role (
  user_role_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  role_id NUMBER NOT NULL,
  granted_by_user_id NUMBER,
  revoked_at TIMESTAMP,
  valid_from TIMESTAMP NOT NULL,
  expires_at TIMESTAMP,
  grant_reason VARCHAR2(400) NOT NULL,
  approval_reference VARCHAR2(120),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_user_role PRIMARY KEY (user_role_id),
  CONSTRAINT fk_bns_user_role_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_user_role_role FOREIGN KEY (role_id) REFERENCES bns_role (role_id),
  CONSTRAINT fk_bns_user_role_granted_by_user FOREIGN KEY (granted_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_user_role_window CHECK (expires_at IS NULL OR expires_at > valid_from),
  CONSTRAINT ck_bns_user_role_revoked CHECK (revoked_at IS NULL OR revoked_at >= valid_from)
);
COMMENT ON TABLE bns_user_role IS 'Auditable role grant; permission evaluation is server-side.';
COMMENT ON COLUMN bns_user_role.user_role_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_user_role.user_id IS 'Recipient.';
COMMENT ON COLUMN bns_user_role.role_id IS 'Assigned role.';
COMMENT ON COLUMN bns_user_role.granted_by_user_id IS 'Approving staff; null for system grants.';
COMMENT ON COLUMN bns_user_role.revoked_at IS 'Null means active.';
COMMENT ON COLUMN bns_user_role.valid_from IS 'Start of the grant window.';
COMMENT ON COLUMN bns_user_role.expires_at IS 'End of the grant window; checked at authorization time.';
COMMENT ON COLUMN bns_user_role.grant_reason IS 'Why access was granted.';
COMMENT ON COLUMN bns_user_role.approval_reference IS 'Approval ticket or request reference.';
COMMENT ON COLUMN bns_user_role.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_device (
  device_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  device_key_hash VARCHAR2(120) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  last_seen_at TIMESTAMP,
  client_type VARCHAR2(8),
  label VARCHAR2(60),
  trusted_at TIMESTAMP,
  revoked_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_device PRIMARY KEY (device_id),
  CONSTRAINT uq_bns_device_user_id_device_key_hash UNIQUE (user_id, device_key_hash),
  CONSTRAINT fk_bns_device_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_device_status CHECK (status IN ('TRUSTED', 'REVOKED', 'PENDING')),
  CONSTRAINT ck_bns_device_client_type CHECK (client_type IN ('WEB', 'MOBILE')),
  CONSTRAINT ck_bns_device_revoked CHECK ((status = 'REVOKED' AND revoked_at IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL))
);
COMMENT ON TABLE bns_device IS 'Registered device metadata for session and fraud controls.';
COMMENT ON COLUMN bns_device.device_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_device.user_id IS 'Owner.';
COMMENT ON COLUMN bns_device.device_key_hash IS 'SHA-256 (hex) of the random device key that only the client keeps; the key itself is never stored.';
COMMENT ON COLUMN bns_device.status IS 'TRUSTED / REVOKED / PENDING.';
COMMENT ON COLUMN bns_device.last_seen_at IS 'Last observed use.';
COMMENT ON COLUMN bns_device.client_type IS 'WEB = browser (the key is in an HttpOnly cookie); MOBILE = app (the key is in secure storage). Empty for rows from before backend slice E1.';
COMMENT ON COLUMN bns_device.label IS 'Name the owner gave the device, e.g. "Pixel 8". Plain text, shown only to the owner.';
COMMENT ON COLUMN bns_device.trusted_at IS 'When the device last passed verification.';
COMMENT ON COLUMN bns_device.revoked_at IS 'When the owner removed the device; its sessions and push registrations end at the same time.';
COMMENT ON COLUMN bns_device.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_device_verification (
  device_verification_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  device_id NUMBER NOT NULL,
  user_id NUMBER NOT NULL,
  purpose VARCHAR2(24) NOT NULL,
  method VARCHAR2(12) NOT NULL,
  challenge_reference VARCHAR2(120) NOT NULL,
  code_hash VARCHAR2(64) NOT NULL,
  client_type VARCHAR2(8) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  status VARCHAR2(12) DEFAULT 'PENDING' NOT NULL,
  attempt_count NUMBER(10) DEFAULT 0 NOT NULL,
  verified_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_device_verification PRIMARY KEY (device_verification_id),
  CONSTRAINT uq_bns_device_verification_challenge_reference UNIQUE (challenge_reference),
  CONSTRAINT fk_bns_device_verification_device FOREIGN KEY (device_id) REFERENCES bns_device (device_id),
  CONSTRAINT fk_bns_device_verification_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_device_verification_purpose CHECK (purpose IN ('NEW_DEVICE_SIGN_IN', 'STAFF_SIGN_IN', 'RECOVERY', 'SENSITIVE_ACTION')),
  CONSTRAINT ck_bns_device_verification_method CHECK (method IN ('OTP_SMS', 'OTP_EMAIL', 'PUSH')),
  CONSTRAINT ck_bns_device_verification_code_hash CHECK (LENGTH(code_hash) = 64),
  CONSTRAINT ck_bns_device_verification_client_type CHECK (client_type IN ('WEB', 'MOBILE')),
  CONSTRAINT ck_bns_device_verification_status CHECK (status IN ('PENDING', 'VERIFIED', 'EXPIRED', 'FAILED', 'CANCELED')),
  CONSTRAINT ck_bns_device_verification_attempt_count CHECK (attempt_count BETWEEN 0 AND 5),
  CONSTRAINT ck_bns_device_verification_verified CHECK ((status = 'VERIFIED' AND verified_at IS NOT NULL AND verified_at <= expires_at) OR (status <> 'VERIFIED' AND verified_at IS NULL))
);
COMMENT ON TABLE bns_device_verification IS 'Single-use verification challenge for a new device or sensitive action.';
COMMENT ON COLUMN bns_device_verification.device_verification_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_device_verification.device_id IS 'Device being verified.';
COMMENT ON COLUMN bns_device_verification.user_id IS 'Owner; must equal device.user_id.';
COMMENT ON COLUMN bns_device_verification.purpose IS 'Why verification is required. STAFF_SIGN_IN = the code every staff sign-in needs (backend slice E1).';
COMMENT ON COLUMN bns_device_verification.method IS 'Verification channel.';
COMMENT ON COLUMN bns_device_verification.challenge_reference IS 'SHA-256 (hex) of the random challenge id the client holds, or an opaque provider handle; never the OTP itself.';
COMMENT ON COLUMN bns_device_verification.code_hash IS 'SHA-256 (hex) of the challenge id and the one-time code together; the code itself is never stored.';
COMMENT ON COLUMN bns_device_verification.client_type IS 'Client that asked to sign in; the session made after verification has the same type.';
COMMENT ON COLUMN bns_device_verification.expires_at IS 'Challenge expiry.';
COMMENT ON COLUMN bns_device_verification.status IS 'Challenge state.';
COMMENT ON COLUMN bns_device_verification.attempt_count IS 'Attempts used (limit 5).';
COMMENT ON COLUMN bns_device_verification.verified_at IS 'Successful verification time.';
COMMENT ON COLUMN bns_device_verification.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_user_preference (
  user_preference_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  language_code VARCHAR2(8) DEFAULT 'id' NOT NULL,
  hide_balances NUMBER(1) DEFAULT 0 NOT NULL,
  text_scale NUMBER(3,2) DEFAULT 1 NOT NULL,
  theme VARCHAR2(8) DEFAULT 'SYSTEM' NOT NULL,
  compact_layout NUMBER(1) DEFAULT 0 NOT NULL,
  updated_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_user_preference PRIMARY KEY (user_preference_id),
  CONSTRAINT uq_bns_user_preference_user_id UNIQUE (user_id),
  CONSTRAINT fk_bns_user_preference_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_user_preference_language_code CHECK (language_code IN ('id', 'en')),
  CONSTRAINT ck_bns_user_preference_hide_balances CHECK (hide_balances IN (0, 1)),
  CONSTRAINT ck_bns_user_preference_text_scale CHECK (text_scale BETWEEN 0.85 AND 1.5),
  CONSTRAINT ck_bns_user_preference_theme CHECK (theme IN ('SYSTEM', 'LIGHT', 'DARK')),
  CONSTRAINT ck_bns_user_preference_compact_layout CHECK (compact_layout IN (0, 1))
);
COMMENT ON TABLE bns_user_preference IS 'Display preferences of one user.';
COMMENT ON COLUMN bns_user_preference.user_preference_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_user_preference.user_id IS 'Owner.';
COMMENT ON COLUMN bns_user_preference.language_code IS 'Interface language.';
COMMENT ON COLUMN bns_user_preference.hide_balances IS 'Display preference only; not an authorization control.';
COMMENT ON COLUMN bns_user_preference.text_scale IS 'Text size multiplier.';
COMMENT ON COLUMN bns_user_preference.theme IS 'Colour theme.';
COMMENT ON COLUMN bns_user_preference.compact_layout IS '1 = denser lists and tables in the web app.';
COMMENT ON COLUMN bns_user_preference.updated_at IS 'Last change.';
COMMENT ON COLUMN bns_user_preference.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_auth_session (
  auth_session_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  auth_method VARCHAR2(20) NOT NULL,
  auth_identity_id NUMBER,
  device_id NUMBER,
  client_type VARCHAR2(8) NOT NULL,
  status VARCHAR2(12) DEFAULT 'ACTIVE' NOT NULL,
  issued_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  last_seen_at TIMESTAMP,
  mfa_verified_at TIMESTAMP,
  revoked_at TIMESTAMP,
  revoke_reason VARCHAR2(20),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_auth_session PRIMARY KEY (auth_session_id),
  CONSTRAINT fk_bns_auth_session_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_auth_session_auth_identity FOREIGN KEY (auth_identity_id) REFERENCES bns_auth_identity (auth_identity_id),
  CONSTRAINT fk_bns_auth_session_device FOREIGN KEY (device_id) REFERENCES bns_device (device_id),
  CONSTRAINT ck_bns_auth_session_auth_method CHECK (auth_method IN ('PASSWORD', 'IDENTITY_PROVIDER')),
  CONSTRAINT ck_bns_auth_session_client_type CHECK (client_type IN ('WEB', 'MOBILE')),
  CONSTRAINT ck_bns_auth_session_status CHECK (status IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
  CONSTRAINT ck_bns_auth_session_revoke_reason CHECK (revoke_reason IN ('LOGOUT', 'LOGOUT_ALL', 'ADMIN_REVOKED', 'REFRESH_REUSE', 'PASSWORD_CHANGED', 'ACCOUNT_DISABLED', 'DEVICE_REVOKED')),
  CONSTRAINT ck_bns_auth_session_window CHECK (expires_at > issued_at),
  CONSTRAINT ck_bns_auth_session_revoked CHECK ((status = 'REVOKED' AND revoked_at IS NOT NULL AND revoke_reason IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL AND revoke_reason IS NULL)),
  CONSTRAINT ck_bns_auth_session_method CHECK ((auth_method = 'IDENTITY_PROVIDER' AND auth_identity_id IS NOT NULL) OR (auth_method = 'PASSWORD' AND auth_identity_id IS NULL))
);
COMMENT ON TABLE bns_auth_session IS 'Server-side sign-in session; the JWT sid claim points here so logout and revocation take effect immediately.';
COMMENT ON COLUMN bns_auth_session.auth_session_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_auth_session.user_id IS 'Signed-in user.';
COMMENT ON COLUMN bns_auth_session.auth_method IS 'How the user proved identity. PASSWORD = local bcrypt sign-in; IDENTITY_PROVIDER = external sign-in through auth_identity.';
COMMENT ON COLUMN bns_auth_session.auth_identity_id IS 'External identity used; required for IDENTITY_PROVIDER.';
COMMENT ON COLUMN bns_auth_session.device_id IS 'Device the session was started on. Every session from backend slice E1 on has one; older rows may be empty.';
COMMENT ON COLUMN bns_auth_session.client_type IS 'WEB = browser (refresh token in an HttpOnly cookie); MOBILE = app (refresh token in secure storage).';
COMMENT ON COLUMN bns_auth_session.status IS 'ACTIVE = usable; REVOKED = ended by logout or a security action; EXPIRED = lifetime ended.';
COMMENT ON COLUMN bns_auth_session.issued_at IS 'Sign-in time.';
COMMENT ON COLUMN bns_auth_session.expires_at IS 'Absolute end of the session (proposed 7 days); refreshing never extends it.';
COMMENT ON COLUMN bns_auth_session.last_seen_at IS 'Last authenticated request or refresh.';
COMMENT ON COLUMN bns_auth_session.mfa_verified_at IS 'When the OTP or new-device step succeeded for this session; staff routes require it.';
COMMENT ON COLUMN bns_auth_session.revoked_at IS 'Revocation time.';
COMMENT ON COLUMN bns_auth_session.revoke_reason IS 'Why the session was revoked. DEVICE_REVOKED = the owner removed the device it was started on.';
COMMENT ON COLUMN bns_auth_session.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_refresh_token (
  refresh_token_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  auth_session_id NUMBER NOT NULL,
  token_hash VARCHAR2(64) NOT NULL,
  parent_token_id NUMBER,
  status VARCHAR2(12) DEFAULT 'ACTIVE' NOT NULL,
  issued_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  used_at TIMESTAMP,
  revoked_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_refresh_token PRIMARY KEY (refresh_token_id),
  CONSTRAINT uq_bns_refresh_token_token_hash UNIQUE (token_hash),
  CONSTRAINT fk_bns_refresh_token_auth_session FOREIGN KEY (auth_session_id) REFERENCES bns_auth_session (auth_session_id),
  CONSTRAINT fk_bns_refresh_token_parent_token FOREIGN KEY (parent_token_id) REFERENCES bns_refresh_token (refresh_token_id),
  CONSTRAINT ck_bns_refresh_token_token_hash CHECK (LENGTH(token_hash) = 64),
  CONSTRAINT ck_bns_refresh_token_status CHECK (status IN ('ACTIVE', 'ROTATED', 'REVOKED', 'EXPIRED')),
  CONSTRAINT ck_bns_refresh_token_window CHECK (expires_at > issued_at),
  CONSTRAINT ck_bns_refresh_token_not_self CHECK (parent_token_id IS NULL OR parent_token_id <> refresh_token_id),
  CONSTRAINT ck_bns_refresh_token_rotated CHECK ((status = 'ROTATED' AND used_at IS NOT NULL) OR (status <> 'ROTATED' AND used_at IS NULL)),
  CONSTRAINT ck_bns_refresh_token_revoked CHECK ((status = 'REVOKED' AND revoked_at IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL))
);
COMMENT ON TABLE bns_refresh_token IS 'One opaque refresh token of a session, stored only as a hash and replaced on every use.';
COMMENT ON COLUMN bns_refresh_token.refresh_token_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_refresh_token.auth_session_id IS 'Session the token belongs to.';
COMMENT ON COLUMN bns_refresh_token.token_hash IS 'SHA-256 (hex) of the random token; the token itself is never stored.';
COMMENT ON COLUMN bns_refresh_token.parent_token_id IS 'Token this one replaced (rotation chain); empty for the first token of a session.';
COMMENT ON COLUMN bns_refresh_token.status IS 'ACTIVE = can be used once; ROTATED = used and replaced; REVOKED = ended with its session; EXPIRED = lifetime ended.';
COMMENT ON COLUMN bns_refresh_token.issued_at IS 'Issue time.';
COMMENT ON COLUMN bns_refresh_token.expires_at IS 'Expiry; never later than the session expires_at.';
COMMENT ON COLUMN bns_refresh_token.used_at IS 'When it was exchanged for a new token.';
COMMENT ON COLUMN bns_refresh_token.revoked_at IS 'Revocation time.';
COMMENT ON COLUMN bns_refresh_token.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_push_registration (
  push_registration_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  device_id NUMBER NOT NULL,
  provider VARCHAR2(12) NOT NULL,
  platform VARCHAR2(12) NOT NULL,
  token VARCHAR2(1000) NOT NULL,
  token_hash VARCHAR2(64) NOT NULL,
  status VARCHAR2(12) DEFAULT 'ACTIVE' NOT NULL,
  registered_at TIMESTAMP NOT NULL,
  last_seen_at TIMESTAMP NOT NULL,
  revoked_at TIMESTAMP,
  revoke_reason VARCHAR2(16),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_push_registration PRIMARY KEY (push_registration_id),
  CONSTRAINT fk_bns_push_registration_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_push_registration_device FOREIGN KEY (device_id) REFERENCES bns_device (device_id),
  CONSTRAINT ck_bns_push_registration_provider CHECK (provider IN ('FCM')),
  CONSTRAINT ck_bns_push_registration_platform CHECK (platform IN ('ANDROID', 'IOS', 'WEB')),
  CONSTRAINT ck_bns_push_registration_token_hash CHECK (LENGTH(token_hash) = 64),
  CONSTRAINT ck_bns_push_registration_status CHECK (status IN ('ACTIVE', 'REVOKED', 'INVALID')),
  CONSTRAINT ck_bns_push_registration_revoke_reason CHECK (revoke_reason IN ('LOGOUT', 'DEVICE_REVOKED', 'REPLACED', 'USER_REMOVED', 'INVALID_TOKEN')),
  CONSTRAINT ck_bns_push_registration_ended CHECK ((status = 'ACTIVE' AND revoked_at IS NULL AND revoke_reason IS NULL) OR (status <> 'ACTIVE' AND revoked_at IS NOT NULL AND revoke_reason IS NOT NULL))
);
COMMENT ON TABLE bns_push_registration IS 'One push-notification token of a signed-in device (Firebase Cloud Messaging).';
COMMENT ON COLUMN bns_push_registration.push_registration_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_push_registration.user_id IS 'Owner; must equal device.user_id.';
COMMENT ON COLUMN bns_push_registration.device_id IS 'Device that registered the token.';
COMMENT ON COLUMN bns_push_registration.provider IS 'Push service. FCM = Firebase Cloud Messaging.';
COMMENT ON COLUMN bns_push_registration.platform IS 'Platform the token was made on.';
COMMENT ON COLUMN bns_push_registration.token IS 'Token from the push service. It only lets the server send to this app, so it is kept to send with; never shown again in full.';
COMMENT ON COLUMN bns_push_registration.token_hash IS 'SHA-256 (hex) of the token, to find the same token again.';
COMMENT ON COLUMN bns_push_registration.status IS 'ACTIVE = may be sent to; REVOKED = ended by logout, the device being removed or a newer token; INVALID = the push service refused it.';
COMMENT ON COLUMN bns_push_registration.registered_at IS 'When the token was registered.';
COMMENT ON COLUMN bns_push_registration.last_seen_at IS 'Last time the device registered this token again.';
COMMENT ON COLUMN bns_push_registration.revoked_at IS 'When the token stopped being used.';
COMMENT ON COLUMN bns_push_registration.revoke_reason IS 'Why the token stopped being used.';
COMMENT ON COLUMN bns_push_registration.created_at IS 'UTC creation timestamp.';

-- ───────── Consent & onboarding ─────────
CREATE TABLE bns_consent_policy (
  consent_policy_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  purpose_code VARCHAR2(48) NOT NULL,
  version NUMBER(10) NOT NULL,
  text_uri VARCHAR2(500) NOT NULL,
  text_sha256 VARCHAR2(64) NOT NULL,
  published_at TIMESTAMP NOT NULL,
  policy_kind VARCHAR2(12) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_consent_policy PRIMARY KEY (consent_policy_id),
  CONSTRAINT uq_bns_consent_policy_purpose_code_version UNIQUE (purpose_code, version),
  CONSTRAINT ck_bns_consent_policy_purpose_code CHECK (purpose_code IN ('PORTFOLIO_AI', 'ACCOUNT_LINK', 'OPTIONAL_ANALYTICS', 'WONDR_IDENTITY_SHARE', 'WONDR_PORTFOLIO_DISPLAY', 'TERMS_ACCEPTANCE', 'MARKETING_COMMUNICATIONS')),
  CONSTRAINT ck_bns_consent_policy_policy_kind CHECK (policy_kind IN ('CONSENT', 'TERMS', 'NOTICE'))
);
COMMENT ON TABLE bns_consent_policy IS 'Immutable version of a purpose-specific consent text.';
COMMENT ON COLUMN bns_consent_policy.consent_policy_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_consent_policy.purpose_code IS 'PORTFOLIO_AI / ACCOUNT_LINK / OPTIONAL_ANALYTICS / WONDR_IDENTITY_SHARE / WONDR_PORTFOLIO_DISPLAY / TERMS_ACCEPTANCE / MARKETING_COMMUNICATIONS.';
COMMENT ON COLUMN bns_consent_policy.version IS 'Published version.';
COMMENT ON COLUMN bns_consent_policy.text_uri IS 'Controlled copy of displayed text.';
COMMENT ON COLUMN bns_consent_policy.text_sha256 IS 'Digest of displayed text.';
COMMENT ON COLUMN bns_consent_policy.published_at IS 'Publication time.';
COMMENT ON COLUMN bns_consent_policy.policy_kind IS 'CONSENT (revocable permission), TERMS (accepted version) or NOTICE (information only).';
COMMENT ON COLUMN bns_consent_policy.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_consent_event (
  consent_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  consent_policy_id NUMBER NOT NULL,
  action VARCHAR2(16) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  sequence_no NUMBER(19) NOT NULL,
  evidence_ref VARCHAR2(500),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_consent_event PRIMARY KEY (consent_event_id),
  CONSTRAINT fk_bns_consent_event_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_consent_event_consent_policy FOREIGN KEY (consent_policy_id) REFERENCES bns_consent_policy (consent_policy_id),
  CONSTRAINT ck_bns_consent_event_action CHECK (action IN ('GRANT', 'REVOKE', 'ACCEPT', 'DECLINE'))
);
COMMENT ON TABLE bns_consent_event IS 'Append-only consent decision history.';
COMMENT ON COLUMN bns_consent_event.consent_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_consent_event.user_id IS 'Data subject.';
COMMENT ON COLUMN bns_consent_event.consent_policy_id IS 'Exact text version.';
COMMENT ON COLUMN bns_consent_event.action IS 'GRANT / REVOKE (CONSENT policies), ACCEPT / DECLINE (TERMS policies).';
COMMENT ON COLUMN bns_consent_event.occurred_at IS 'Effective decision time.';
COMMENT ON COLUMN bns_consent_event.sequence_no IS 'Monotonic sequence within user and purpose.';
COMMENT ON COLUMN bns_consent_event.evidence_ref IS 'Protected evidence reference.';
COMMENT ON COLUMN bns_consent_event.created_at IS 'UTC creation timestamp.';

-- ───────── Market reference ─────────
CREATE TABLE bns_venue (
  venue_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(16) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  time_zone VARCHAR2(60) NOT NULL,
  calendar_version VARCHAR2(60) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_venue PRIMARY KEY (venue_id),
  CONSTRAINT uq_bns_venue_code UNIQUE (code)
);
COMMENT ON TABLE bns_venue IS 'Market and time-zone reference; simulation uses a versioned calendar.';
COMMENT ON COLUMN bns_venue.venue_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_venue.code IS 'Venue code.';
COMMENT ON COLUMN bns_venue.name IS 'Display name.';
COMMENT ON COLUMN bns_venue.time_zone IS 'IANA time zone.';
COMMENT ON COLUMN bns_venue.calendar_version IS 'Calendar source/version.';
COMMENT ON COLUMN bns_venue.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_trading_session (
  session_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  venue_id NUMBER NOT NULL,
  session_date DATE NOT NULL,
  is_settlement_day NUMBER(1) NOT NULL,
  opens_at TIMESTAMP,
  closes_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_trading_session PRIMARY KEY (session_id),
  CONSTRAINT uq_bns_trading_session_venue_id_session_date UNIQUE (venue_id, session_date),
  CONSTRAINT fk_bns_trading_session_venue FOREIGN KEY (venue_id) REFERENCES bns_venue (venue_id),
  CONSTRAINT ck_bns_trading_session_is_settlement_day CHECK (is_settlement_day IN (0, 1))
);
COMMENT ON TABLE bns_trading_session IS 'Explicit trading and settlement calendar dates.';
COMMENT ON COLUMN bns_trading_session.session_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_trading_session.venue_id IS 'Venue.';
COMMENT ON COLUMN bns_trading_session.session_date IS 'Local business date.';
COMMENT ON COLUMN bns_trading_session.is_settlement_day IS 'Whether settlement can occur.';
COMMENT ON COLUMN bns_trading_session.opens_at IS 'Session opening; null when closed.';
COMMENT ON COLUMN bns_trading_session.closes_at IS 'Session close; null when closed.';
COMMENT ON COLUMN bns_trading_session.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_session_phase (
  session_phase_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  session_id NUMBER NOT NULL,
  phase_code VARCHAR2(16) NOT NULL,
  sequence_no NUMBER(10) NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP NOT NULL,
  accepts_orders NUMBER(1) NOT NULL,
  allows_matching NUMBER(1) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_session_phase PRIMARY KEY (session_phase_id),
  CONSTRAINT uq_bns_session_phase_session_id_sequence_no UNIQUE (session_id, sequence_no),
  CONSTRAINT uq_bns_session_phase_session_id_phase_code UNIQUE (session_id, phase_code),
  CONSTRAINT fk_bns_session_phase_session FOREIGN KEY (session_id) REFERENCES bns_trading_session (session_id),
  CONSTRAINT ck_bns_session_phase_phase_code CHECK (phase_code IN ('PRE_OPENING', 'SESSION_1', 'BREAK', 'SESSION_2', 'PRE_CLOSING', 'POST_TRADING')),
  CONSTRAINT ck_bns_session_phase_accepts_orders CHECK (accepts_orders IN (0, 1)),
  CONSTRAINT ck_bns_session_phase_allows_matching CHECK (allows_matching IN (0, 1)),
  CONSTRAINT ck_bns_session_phase_time CHECK (ends_at > starts_at)
);
COMMENT ON TABLE bns_session_phase IS 'Ordered intraday phase of a trading session.';
COMMENT ON COLUMN bns_session_phase.session_phase_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_session_phase.session_id IS 'Session.';
COMMENT ON COLUMN bns_session_phase.phase_code IS 'Phase.';
COMMENT ON COLUMN bns_session_phase.sequence_no IS 'Phase order.';
COMMENT ON COLUMN bns_session_phase.starts_at IS 'Phase start.';
COMMENT ON COLUMN bns_session_phase.ends_at IS 'Phase end.';
COMMENT ON COLUMN bns_session_phase.accepts_orders IS '1 when orders are accepted.';
COMMENT ON COLUMN bns_session_phase.allows_matching IS '1 when matching runs.';
COMMENT ON COLUMN bns_session_phase.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument (
  instrument_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  venue_id NUMBER NOT NULL,
  symbol VARCHAR2(32) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  asset_type VARCHAR2(24) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument PRIMARY KEY (instrument_id),
  CONSTRAINT uq_bns_instrument_venue_id_symbol UNIQUE (venue_id, symbol),
  CONSTRAINT fk_bns_instrument_venue FOREIGN KEY (venue_id) REFERENCES bns_venue (venue_id),
  CONSTRAINT ck_bns_instrument_asset_type CHECK (asset_type IN ('EQUITY')),
  CONSTRAINT ck_bns_instrument_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_instrument_status CHECK (status IN ('ACTIVE', 'SUSPENDED', 'DELISTED'))
);
COMMENT ON TABLE bns_instrument IS 'Security master; symbols may change while the identifier remains stable.';
COMMENT ON COLUMN bns_instrument.instrument_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument.venue_id IS 'Listing venue.';
COMMENT ON COLUMN bns_instrument.symbol IS 'Current ticker.';
COMMENT ON COLUMN bns_instrument.name IS 'Issuer/instrument display name.';
COMMENT ON COLUMN bns_instrument.asset_type IS 'Initial scope EQUITY.';
COMMENT ON COLUMN bns_instrument.currency IS 'Quotation currency.';
COMMENT ON COLUMN bns_instrument.status IS 'ACTIVE / SUSPENDED / DELISTED.';
COMMENT ON COLUMN bns_instrument.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument_rule (
  instrument_rule_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  effective_from TIMESTAMP NOT NULL,
  effective_to TIMESTAMP,
  lot_size NUMBER(10) NOT NULL,
  price_step_rules VARCHAR2(4000) NOT NULL,
  settlement_days NUMBER(10) NOT NULL,
  price_limit_method VARCHAR2(30) NOT NULL,
  price_limit_parameters VARCHAR2(4000) NOT NULL,
  rule_source_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument_rule PRIMARY KEY (instrument_rule_id),
  CONSTRAINT fk_bns_instrument_rule_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT ck_bns_instrument_rule_price_step_rules_json CHECK (price_step_rules IS JSON),
  CONSTRAINT ck_bns_instrument_rule_price_limit_method CHECK (price_limit_method IN ('PERCENT_OF_REFERENCE', 'TABLE_BY_PRICE_BAND')),
  CONSTRAINT ck_bns_instrument_rule_price_limit_parameters_json CHECK (price_limit_parameters IS JSON),
  CONSTRAINT ck_bns_instrument_rule_lot CHECK (lot_size > 0),
  CONSTRAINT ck_bns_instrument_rule_settle_days CHECK (settlement_days >= 0),
  CONSTRAINT ck_bns_instrument_rule_window CHECK (effective_to IS NULL OR effective_to > effective_from)
);
COMMENT ON TABLE bns_instrument_rule IS 'Versioned lot, price-step and settlement configuration for the simulator.';
COMMENT ON COLUMN bns_instrument_rule.instrument_rule_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument_rule.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_instrument_rule.effective_from IS 'Rule start.';
COMMENT ON COLUMN bns_instrument_rule.effective_to IS 'Exclusive end.';
COMMENT ON COLUMN bns_instrument_rule.lot_size IS 'Positive shares per lot.';
COMMENT ON COLUMN bns_instrument_rule.price_step_rules IS 'Validated price-band schema.';
COMMENT ON COLUMN bns_instrument_rule.settlement_days IS 'Nonnegative settlement business-day count.';
COMMENT ON COLUMN bns_instrument_rule.price_limit_method IS 'How daily price limits are derived from the reference price.';
COMMENT ON COLUMN bns_instrument_rule.price_limit_parameters IS 'Versioned limit parameters (validated JSON).';
COMMENT ON COLUMN bns_instrument_rule.rule_source_reference IS 'Source of the rule set (simulated rule book for the paper MVP).';
COMMENT ON COLUMN bns_instrument_rule.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument_suspension (
  instrument_suspension_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  scope VARCHAR2(16) NOT NULL,
  reason_code VARCHAR2(24) NOT NULL,
  source_reference VARCHAR2(500) NOT NULL,
  recorded_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument_suspension PRIMARY KEY (instrument_suspension_id),
  CONSTRAINT fk_bns_instrument_suspension_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT ck_bns_instrument_suspension_scope CHECK (scope IN ('FULL', 'REGULAR_MARKET')),
  CONSTRAINT ck_bns_instrument_suspension_reason_code CHECK (reason_code IN ('ANNOUNCEMENT', 'UNUSUAL_ACTIVITY', 'LISTING_OBLIGATION', 'OTHER')),
  CONSTRAINT ck_bns_instrument_suspension_time CHECK (ends_at IS NULL OR ends_at > starts_at)
);
COMMENT ON TABLE bns_instrument_suspension IS 'Trading suspension history with effective times.';
COMMENT ON COLUMN bns_instrument_suspension.instrument_suspension_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument_suspension.instrument_id IS 'Suspended instrument.';
COMMENT ON COLUMN bns_instrument_suspension.starts_at IS 'Start.';
COMMENT ON COLUMN bns_instrument_suspension.ends_at IS 'End; null while in force.';
COMMENT ON COLUMN bns_instrument_suspension.scope IS 'Suspension scope.';
COMMENT ON COLUMN bns_instrument_suspension.reason_code IS 'Reason.';
COMMENT ON COLUMN bns_instrument_suspension.source_reference IS 'Exchange announcement reference (simulated).';
COMMENT ON COLUMN bns_instrument_suspension.recorded_at IS 'Ingestion time.';
COMMENT ON COLUMN bns_instrument_suspension.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_sector (
  sector_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(20) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  classification_scheme VARCHAR2(60) NOT NULL,
  scheme_version VARCHAR2(30) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_sector PRIMARY KEY (sector_id),
  CONSTRAINT uq_bns_sector_code UNIQUE (code)
);
COMMENT ON TABLE bns_sector IS 'Sector in an identified classification scheme.';
COMMENT ON COLUMN bns_sector.sector_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_sector.code IS 'Sector code.';
COMMENT ON COLUMN bns_sector.name IS 'Sector name.';
COMMENT ON COLUMN bns_sector.classification_scheme IS 'Classification system.';
COMMENT ON COLUMN bns_sector.scheme_version IS 'Scheme version.';
COMMENT ON COLUMN bns_sector.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument_sector_assignment (
  instrument_sector_assignment_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  sector_id NUMBER NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  source_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument_sector_assignment PRIMARY KEY (instrument_sector_assignment_id),
  CONSTRAINT uq_bns_instrument_sector_assignment_instrument_id_sector_id_valid_from UNIQUE (instrument_id, sector_id, valid_from),
  CONSTRAINT fk_bns_instrument_sector_assignment_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_instrument_sector_assignment_sector FOREIGN KEY (sector_id) REFERENCES bns_sector (sector_id),
  CONSTRAINT ck_bns_instrument_sector_assignment_dates CHECK (valid_to IS NULL OR valid_to > valid_from)
);
COMMENT ON TABLE bns_instrument_sector_assignment IS 'Dated sector membership of an instrument.';
COMMENT ON COLUMN bns_instrument_sector_assignment.instrument_sector_assignment_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument_sector_assignment.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_instrument_sector_assignment.sector_id IS 'Sector.';
COMMENT ON COLUMN bns_instrument_sector_assignment.valid_from IS 'Start date.';
COMMENT ON COLUMN bns_instrument_sector_assignment.valid_to IS 'End date (exclusive).';
COMMENT ON COLUMN bns_instrument_sector_assignment.source_reference IS 'Classification source.';
COMMENT ON COLUMN bns_instrument_sector_assignment.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_listing_board (
  board_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(20) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  description VARCHAR2(4000) NOT NULL,
  source_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_listing_board PRIMARY KEY (board_id),
  CONSTRAINT uq_bns_listing_board_code UNIQUE (code)
);
COMMENT ON TABLE bns_listing_board IS 'Exchange listing board.';
COMMENT ON COLUMN bns_listing_board.board_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_listing_board.code IS 'Board code.';
COMMENT ON COLUMN bns_listing_board.name IS 'Board name.';
COMMENT ON COLUMN bns_listing_board.description IS 'Meaning.';
COMMENT ON COLUMN bns_listing_board.source_reference IS 'Source.';
COMMENT ON COLUMN bns_listing_board.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument_board_assignment (
  instrument_board_assignment_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  board_id NUMBER NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  source_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument_board_assignment PRIMARY KEY (instrument_board_assignment_id),
  CONSTRAINT uq_bns_instrument_board_assignment_instrument_id_board_id_valid_from UNIQUE (instrument_id, board_id, valid_from),
  CONSTRAINT fk_bns_instrument_board_assignment_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_instrument_board_assignment_board FOREIGN KEY (board_id) REFERENCES bns_listing_board (board_id),
  CONSTRAINT ck_bns_instrument_board_assignment_dates CHECK (valid_to IS NULL OR valid_to > valid_from)
);
COMMENT ON TABLE bns_instrument_board_assignment IS 'Dated listing-board membership.';
COMMENT ON COLUMN bns_instrument_board_assignment.instrument_board_assignment_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument_board_assignment.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_instrument_board_assignment.board_id IS 'Board.';
COMMENT ON COLUMN bns_instrument_board_assignment.valid_from IS 'Start date.';
COMMENT ON COLUMN bns_instrument_board_assignment.valid_to IS 'End date.';
COMMENT ON COLUMN bns_instrument_board_assignment.source_reference IS 'Source.';
COMMENT ON COLUMN bns_instrument_board_assignment.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_special_notation (
  notation_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(4) NOT NULL,
  description VARCHAR2(4000) NOT NULL,
  definition_version VARCHAR2(30) NOT NULL,
  source_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_special_notation PRIMARY KEY (notation_id),
  CONSTRAINT uq_bns_special_notation_code UNIQUE (code)
);
COMMENT ON TABLE bns_special_notation IS 'Exchange special-notation code and its meaning.';
COMMENT ON COLUMN bns_special_notation.notation_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_special_notation.code IS 'Notation code.';
COMMENT ON COLUMN bns_special_notation.description IS 'Explanation shown beside the code.';
COMMENT ON COLUMN bns_special_notation.definition_version IS 'Definition version.';
COMMENT ON COLUMN bns_special_notation.source_reference IS 'Source.';
COMMENT ON COLUMN bns_special_notation.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_instrument_notation_assignment (
  instrument_notation_assignment_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  notation_id NUMBER NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  source_reference VARCHAR2(500) NOT NULL,
  is_simulated NUMBER(1) DEFAULT 1 NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_instrument_notation_assignment PRIMARY KEY (instrument_notation_assignment_id),
  CONSTRAINT uq_bns_instrument_notation_assignment_instrument_id_notation_id_valid_from UNIQUE (instrument_id, notation_id, valid_from),
  CONSTRAINT fk_bns_instrument_notation_assignment_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_instrument_notation_assignment_notation FOREIGN KEY (notation_id) REFERENCES bns_special_notation (notation_id),
  CONSTRAINT ck_bns_instrument_notation_assignment_is_simulated CHECK (is_simulated IN (0, 1)),
  CONSTRAINT ck_bns_instrument_notation_assignment_dates CHECK (valid_to IS NULL OR valid_to > valid_from)
);
COMMENT ON TABLE bns_instrument_notation_assignment IS 'Dated notation on an instrument; several may apply at once.';
COMMENT ON COLUMN bns_instrument_notation_assignment.instrument_notation_assignment_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_instrument_notation_assignment.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_instrument_notation_assignment.notation_id IS 'Notation.';
COMMENT ON COLUMN bns_instrument_notation_assignment.valid_from IS 'Start date.';
COMMENT ON COLUMN bns_instrument_notation_assignment.valid_to IS 'End date.';
COMMENT ON COLUMN bns_instrument_notation_assignment.source_reference IS 'Source.';
COMMENT ON COLUMN bns_instrument_notation_assignment.is_simulated IS '1 for demo assignments.';
COMMENT ON COLUMN bns_instrument_notation_assignment.created_at IS 'UTC creation timestamp.';

-- ───────── Market data ─────────
CREATE TABLE bns_market_dataset (
  dataset_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  name VARCHAR2(200) NOT NULL,
  data_mode VARCHAR2(24) NOT NULL,
  provider_name VARCHAR2(200) NOT NULL,
  license_reference VARCHAR2(500) NOT NULL,
  allowed_uses VARCHAR2(4000) NOT NULL,
  valid_until TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_market_dataset PRIMARY KEY (dataset_id),
  CONSTRAINT ck_bns_market_dataset_data_mode CHECK (data_mode IN ('SYNTHETIC', 'HISTORICAL', 'DELAYED', 'LIVE')),
  CONSTRAINT ck_bns_market_dataset_allowed_uses_json CHECK (allowed_uses IS JSON)
);
COMMENT ON TABLE bns_market_dataset IS 'Identifies synthetic, historical, delayed or live data and its permitted uses.';
COMMENT ON COLUMN bns_market_dataset.dataset_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_market_dataset.name IS 'Dataset name.';
COMMENT ON COLUMN bns_market_dataset.data_mode IS 'SYNTHETIC / HISTORICAL / DELAYED / LIVE.';
COMMENT ON COLUMN bns_market_dataset.provider_name IS 'Provider or synthetic generator.';
COMMENT ON COLUMN bns_market_dataset.license_reference IS 'Permission/contract or internally generated declaration.';
COMMENT ON COLUMN bns_market_dataset.allowed_uses IS 'Validated display, research and AI-use entitlements.';
COMMENT ON COLUMN bns_market_dataset.valid_until IS 'Entitlement expiry.';
COMMENT ON COLUMN bns_market_dataset.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_market_quote (
  quote_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  dataset_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  source_event_key VARCHAR2(120) NOT NULL,
  observed_at TIMESTAMP NOT NULL,
  received_at TIMESTAMP NOT NULL,
  last_price NUMBER(15,2) NOT NULL,
  bid_price NUMBER(15,2),
  ask_price NUMBER(15,2),
  session_phase_id NUMBER,
  trading_status VARCHAR2(16) NOT NULL,
  source_sequence NUMBER(19),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_market_quote PRIMARY KEY (quote_id),
  CONSTRAINT uq_bns_market_quote_dataset_id_source_event_key UNIQUE (dataset_id, source_event_key),
  CONSTRAINT fk_bns_market_quote_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT fk_bns_market_quote_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_market_quote_session_phase FOREIGN KEY (session_phase_id) REFERENCES bns_session_phase (session_phase_id),
  CONSTRAINT ck_bns_market_quote_trading_status CHECK (trading_status IN ('TRADING', 'HALTED', 'SUSPENDED', 'CLOSED')),
  CONSTRAINT ck_bns_market_quote_prices CHECK (last_price >= 0 AND (bid_price IS NULL OR bid_price >= 0) AND (ask_price IS NULL OR ask_price >= 0))
);
COMMENT ON TABLE bns_market_quote IS 'Timestamped input for display and reproducible simulation.';
COMMENT ON COLUMN bns_market_quote.quote_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_market_quote.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_market_quote.instrument_id IS 'Quoted security.';
COMMENT ON COLUMN bns_market_quote.source_event_key IS 'Provider/generator event key.';
COMMENT ON COLUMN bns_market_quote.observed_at IS 'Market observation time.';
COMMENT ON COLUMN bns_market_quote.received_at IS 'Ingestion time.';
COMMENT ON COLUMN bns_market_quote.last_price IS 'Nonnegative price.';
COMMENT ON COLUMN bns_market_quote.bid_price IS 'Optional best bid.';
COMMENT ON COLUMN bns_market_quote.ask_price IS 'Optional best ask.';
COMMENT ON COLUMN bns_market_quote.session_phase_id IS 'Phase in which the observation was made.';
COMMENT ON COLUMN bns_market_quote.trading_status IS 'Instrument trading status at observation time.';
COMMENT ON COLUMN bns_market_quote.source_sequence IS 'Provider/generator sequence for ordering.';
COMMENT ON COLUMN bns_market_quote.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_market_daily_bar (
  market_daily_bar_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  dataset_id NUMBER NOT NULL,
  session_id NUMBER NOT NULL,
  revision_no NUMBER(10) NOT NULL,
  open_price NUMBER(15,2),
  high_price NUMBER(15,2),
  low_price NUMBER(15,2),
  close_price NUMBER(15,2),
  previous_close NUMBER(15,2),
  volume NUMBER(19),
  frequency NUMBER(19),
  turnover NUMBER(15,2),
  limit_reference_price NUMBER(15,2),
  upper_limit NUMBER(15,2),
  lower_limit NUMBER(15,2),
  instrument_rule_id NUMBER NOT NULL,
  is_final NUMBER(1) NOT NULL,
  available_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_market_daily_bar PRIMARY KEY (market_daily_bar_id),
  CONSTRAINT uq_bns_market_daily_bar_instrument_id_dataset_id_session_id_revision_no UNIQUE (instrument_id, dataset_id, session_id, revision_no),
  CONSTRAINT fk_bns_market_daily_bar_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_market_daily_bar_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT fk_bns_market_daily_bar_session FOREIGN KEY (session_id) REFERENCES bns_trading_session (session_id),
  CONSTRAINT fk_bns_market_daily_bar_instrument_rule FOREIGN KEY (instrument_rule_id) REFERENCES bns_instrument_rule (instrument_rule_id),
  CONSTRAINT ck_bns_market_daily_bar_is_final CHECK (is_final IN (0, 1)),
  CONSTRAINT ck_bns_market_daily_bar_range CHECK (high_price IS NULL OR low_price IS NULL OR high_price >= low_price),
  CONSTRAINT ck_bns_market_daily_bar_limits CHECK (upper_limit IS NULL OR lower_limit IS NULL OR upper_limit >= lower_limit)
);
COMMENT ON TABLE bns_market_daily_bar IS 'Daily OHLCV statistics and price limits per instrument and session.';
COMMENT ON COLUMN bns_market_daily_bar.market_daily_bar_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_market_daily_bar.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_market_daily_bar.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_market_daily_bar.session_id IS 'Session.';
COMMENT ON COLUMN bns_market_daily_bar.revision_no IS 'Correction revision.';
COMMENT ON COLUMN bns_market_daily_bar.open_price IS 'Open.';
COMMENT ON COLUMN bns_market_daily_bar.high_price IS 'High.';
COMMENT ON COLUMN bns_market_daily_bar.low_price IS 'Low.';
COMMENT ON COLUMN bns_market_daily_bar.close_price IS 'Close.';
COMMENT ON COLUMN bns_market_daily_bar.previous_close IS 'Previous close.';
COMMENT ON COLUMN bns_market_daily_bar.volume IS 'Volume in shares.';
COMMENT ON COLUMN bns_market_daily_bar.frequency IS 'Number of trades.';
COMMENT ON COLUMN bns_market_daily_bar.turnover IS 'Traded value.';
COMMENT ON COLUMN bns_market_daily_bar.limit_reference_price IS 'Reference price for limits.';
COMMENT ON COLUMN bns_market_daily_bar.upper_limit IS 'Auto-reject upper limit.';
COMMENT ON COLUMN bns_market_daily_bar.lower_limit IS 'Auto-reject lower limit.';
COMMENT ON COLUMN bns_market_daily_bar.instrument_rule_id IS 'Rule version used for limits.';
COMMENT ON COLUMN bns_market_daily_bar.is_final IS '1 when final for the session.';
COMMENT ON COLUMN bns_market_daily_bar.available_at IS 'When the bar became available.';
COMMENT ON COLUMN bns_market_daily_bar.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_market_index (
  index_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(20) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  venue_id NUMBER NOT NULL,
  methodology_reference VARCHAR2(500) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_market_index PRIMARY KEY (index_id),
  CONSTRAINT uq_bns_market_index_code UNIQUE (code),
  CONSTRAINT fk_bns_market_index_venue FOREIGN KEY (venue_id) REFERENCES bns_venue (venue_id)
);
COMMENT ON TABLE bns_market_index IS 'Market index (e.g. the simulated composite); not a tradable equity.';
COMMENT ON COLUMN bns_market_index.index_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_market_index.code IS 'Index code.';
COMMENT ON COLUMN bns_market_index.name IS 'Index name.';
COMMENT ON COLUMN bns_market_index.venue_id IS 'Venue.';
COMMENT ON COLUMN bns_market_index.methodology_reference IS 'Methodology source.';
COMMENT ON COLUMN bns_market_index.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_index_daily_bar (
  index_daily_bar_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  index_id NUMBER NOT NULL,
  dataset_id NUMBER NOT NULL,
  session_id NUMBER NOT NULL,
  revision_no NUMBER(10) NOT NULL,
  open_level NUMBER(12,4),
  high_level NUMBER(12,4),
  low_level NUMBER(12,4),
  close_level NUMBER(12,4),
  previous_close NUMBER(12,4),
  available_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_index_daily_bar PRIMARY KEY (index_daily_bar_id),
  CONSTRAINT uq_bns_index_daily_bar_index_id_dataset_id_session_id_revision_no UNIQUE (index_id, dataset_id, session_id, revision_no),
  CONSTRAINT fk_bns_index_daily_bar_index FOREIGN KEY (index_id) REFERENCES bns_market_index (index_id),
  CONSTRAINT fk_bns_index_daily_bar_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT fk_bns_index_daily_bar_session FOREIGN KEY (session_id) REFERENCES bns_trading_session (session_id)
);
COMMENT ON TABLE bns_index_daily_bar IS 'Daily index levels per session.';
COMMENT ON COLUMN bns_index_daily_bar.index_daily_bar_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_index_daily_bar.index_id IS 'Index.';
COMMENT ON COLUMN bns_index_daily_bar.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_index_daily_bar.session_id IS 'Session.';
COMMENT ON COLUMN bns_index_daily_bar.revision_no IS 'Correction revision.';
COMMENT ON COLUMN bns_index_daily_bar.open_level IS 'Open.';
COMMENT ON COLUMN bns_index_daily_bar.high_level IS 'High.';
COMMENT ON COLUMN bns_index_daily_bar.low_level IS 'Low.';
COMMENT ON COLUMN bns_index_daily_bar.close_level IS 'Close.';
COMMENT ON COLUMN bns_index_daily_bar.previous_close IS 'Previous close.';
COMMENT ON COLUMN bns_index_daily_bar.available_at IS 'Availability time.';
COMMENT ON COLUMN bns_index_daily_bar.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_index_constituent (
  index_constituent_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  index_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  index_shares NUMBER(19) NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_index_constituent PRIMARY KEY (index_constituent_id),
  CONSTRAINT uq_bns_index_constituent_index_id_instrument_id_valid_from UNIQUE (index_id, instrument_id, valid_from),
  CONSTRAINT fk_bns_index_constituent_index FOREIGN KEY (index_id) REFERENCES bns_market_index (index_id),
  CONSTRAINT fk_bns_index_constituent_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT ck_bns_index_constituent_index_shares CHECK (index_shares > 0),
  CONSTRAINT ck_bns_index_constituent_dates CHECK (valid_to IS NULL OR valid_to > valid_from)
);
COMMENT ON TABLE bns_index_constituent IS 'Member stocks of an index and their index weight, for a date range.';
COMMENT ON COLUMN bns_index_constituent.index_constituent_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_index_constituent.index_id IS 'Index.';
COMMENT ON COLUMN bns_index_constituent.instrument_id IS 'Member stock.';
COMMENT ON COLUMN bns_index_constituent.index_shares IS 'Shares counted in the index (simulated free float). The index weight of a member is price x index_shares.';
COMMENT ON COLUMN bns_index_constituent.valid_from IS 'First session date the member counts.';
COMMENT ON COLUMN bns_index_constituent.valid_to IS 'First session date it no longer counts (exclusive); null while it is a member.';
COMMENT ON COLUMN bns_index_constituent.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_order_book_snapshot (
  book_snapshot_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  dataset_id NUMBER NOT NULL,
  observed_at TIMESTAMP NOT NULL,
  received_at TIMESTAMP NOT NULL,
  source_sequence NUMBER(19) NOT NULL,
  depth_count NUMBER(10) NOT NULL,
  is_complete NUMBER(1) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_order_book_snapshot PRIMARY KEY (book_snapshot_id),
  CONSTRAINT uq_bns_order_book_snapshot_dataset_id_instrument_id_source_sequence UNIQUE (dataset_id, instrument_id, source_sequence),
  CONSTRAINT fk_bns_order_book_snapshot_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_order_book_snapshot_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT ck_bns_order_book_snapshot_depth_count CHECK (depth_count > 0),
  CONSTRAINT ck_bns_order_book_snapshot_is_complete CHECK (is_complete IN (0, 1))
);
COMMENT ON TABLE bns_order_book_snapshot IS 'Order-book depth snapshot (simulated in the paper MVP).';
COMMENT ON COLUMN bns_order_book_snapshot.book_snapshot_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_order_book_snapshot.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_order_book_snapshot.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_order_book_snapshot.observed_at IS 'Observation time.';
COMMENT ON COLUMN bns_order_book_snapshot.received_at IS 'Ingestion time.';
COMMENT ON COLUMN bns_order_book_snapshot.source_sequence IS 'Source sequence.';
COMMENT ON COLUMN bns_order_book_snapshot.depth_count IS 'Levels per side.';
COMMENT ON COLUMN bns_order_book_snapshot.is_complete IS '1 when every level was received.';
COMMENT ON COLUMN bns_order_book_snapshot.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_order_book_level (
  order_book_level_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  book_snapshot_id NUMBER NOT NULL,
  side VARCHAR2(4) NOT NULL,
  level_no NUMBER(10) NOT NULL,
  price NUMBER(15,2) NOT NULL,
  quantity NUMBER(19) NOT NULL,
  order_count NUMBER(19),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_order_book_level PRIMARY KEY (order_book_level_id),
  CONSTRAINT uq_bns_order_book_level_book_snapshot_id_side_level_no UNIQUE (book_snapshot_id, side, level_no),
  CONSTRAINT fk_bns_order_book_level_book_snapshot FOREIGN KEY (book_snapshot_id) REFERENCES bns_order_book_snapshot (book_snapshot_id),
  CONSTRAINT ck_bns_order_book_level_side CHECK (side IN ('BID', 'ASK')),
  CONSTRAINT ck_bns_order_book_level_level_no CHECK (level_no >= 1),
  CONSTRAINT ck_bns_order_book_level_price CHECK (price > 0),
  CONSTRAINT ck_bns_order_book_level_quantity CHECK (quantity > 0)
);
COMMENT ON TABLE bns_order_book_level IS 'One price level of an order-book snapshot.';
COMMENT ON COLUMN bns_order_book_level.order_book_level_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_order_book_level.book_snapshot_id IS 'Snapshot.';
COMMENT ON COLUMN bns_order_book_level.side IS 'Side.';
COMMENT ON COLUMN bns_order_book_level.level_no IS '1 = best price.';
COMMENT ON COLUMN bns_order_book_level.price IS 'Price.';
COMMENT ON COLUMN bns_order_book_level.quantity IS 'Quantity in shares.';
COMMENT ON COLUMN bns_order_book_level.order_count IS 'Orders at the level.';
COMMENT ON COLUMN bns_order_book_level.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_watchlist (
  watchlist_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  name VARCHAR2(80) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_watchlist PRIMARY KEY (watchlist_id),
  CONSTRAINT uq_bns_watchlist_user_id_name UNIQUE (user_id, name),
  CONSTRAINT fk_bns_watchlist_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id)
);
COMMENT ON TABLE bns_watchlist IS 'Customer-owned collection of instruments.';
COMMENT ON COLUMN bns_watchlist.watchlist_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_watchlist.user_id IS 'Owner.';
COMMENT ON COLUMN bns_watchlist.name IS 'User label.';
COMMENT ON COLUMN bns_watchlist.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_watchlist_item (
  watchlist_item_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  watchlist_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  sort_order NUMBER(10) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_watchlist_item PRIMARY KEY (watchlist_item_id),
  CONSTRAINT uq_bns_watchlist_item_watchlist_id_instrument_id UNIQUE (watchlist_id, instrument_id),
  CONSTRAINT fk_bns_watchlist_item_watchlist FOREIGN KEY (watchlist_id) REFERENCES bns_watchlist (watchlist_id),
  CONSTRAINT fk_bns_watchlist_item_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id)
);
COMMENT ON TABLE bns_watchlist_item IS 'Join table between watchlists and securities.';
COMMENT ON COLUMN bns_watchlist_item.watchlist_item_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_watchlist_item.watchlist_id IS 'Parent list.';
COMMENT ON COLUMN bns_watchlist_item.instrument_id IS 'Tracked instrument.';
COMMENT ON COLUMN bns_watchlist_item.sort_order IS 'Display ordering.';
COMMENT ON COLUMN bns_watchlist_item.created_at IS 'UTC creation timestamp.';

-- ───────── Fundamentals & corporate events ─────────
CREATE TABLE bns_financial_metric_definition (
  metric_definition_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(40) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  unit_type VARCHAR2(12) NOT NULL,
  description VARCHAR2(4000) NOT NULL,
  applicability VARCHAR2(10) NOT NULL,
  definition_version VARCHAR2(30) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_financial_metric_definition PRIMARY KEY (metric_definition_id),
  CONSTRAINT uq_bns_financial_metric_definition_code UNIQUE (code),
  CONSTRAINT ck_bns_financial_metric_definition_unit_type CHECK (unit_type IN ('CURRENCY', 'PER_SHARE', 'PERCENT', 'RATIO', 'SHARES')),
  CONSTRAINT ck_bns_financial_metric_definition_applicability CHECK (applicability IN ('ALL', 'BANK', 'NON_BANK'))
);
COMMENT ON TABLE bns_financial_metric_definition IS 'Definition of one financial metric.';
COMMENT ON COLUMN bns_financial_metric_definition.metric_definition_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_financial_metric_definition.code IS 'Metric code.';
COMMENT ON COLUMN bns_financial_metric_definition.name IS 'Metric name.';
COMMENT ON COLUMN bns_financial_metric_definition.unit_type IS 'Unit type.';
COMMENT ON COLUMN bns_financial_metric_definition.description IS 'Definition, including numerator and denominator.';
COMMENT ON COLUMN bns_financial_metric_definition.applicability IS 'Which issuers it applies to.';
COMMENT ON COLUMN bns_financial_metric_definition.definition_version IS 'Definition version.';
COMMENT ON COLUMN bns_financial_metric_definition.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_dividend_event (
  dividend_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  dataset_id NUMBER NOT NULL,
  source_event_key VARCHAR2(120) NOT NULL,
  revision_no NUMBER(10) NOT NULL,
  announcement_date DATE NOT NULL,
  cum_date DATE,
  ex_date DATE,
  record_date DATE,
  payment_date DATE,
  amount_per_share NUMBER(15,2),
  currency VARCHAR2(3) NOT NULL,
  status VARCHAR2(12) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_dividend_event PRIMARY KEY (dividend_event_id),
  CONSTRAINT uq_bns_dividend_event_dataset_id_source_event_key_revision_no UNIQUE (dataset_id, source_event_key, revision_no),
  CONSTRAINT fk_bns_dividend_event_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_dividend_event_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT ck_bns_dividend_event_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_dividend_event_status CHECK (status IN ('ANNOUNCED', 'REVISED', 'CANCELED', 'PAID'))
);
COMMENT ON TABLE bns_dividend_event IS 'Informational dividend calendar entry.';
COMMENT ON COLUMN bns_dividend_event.dividend_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_dividend_event.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_dividend_event.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_dividend_event.source_event_key IS 'Source event key.';
COMMENT ON COLUMN bns_dividend_event.revision_no IS 'Revision.';
COMMENT ON COLUMN bns_dividend_event.announcement_date IS 'Announcement.';
COMMENT ON COLUMN bns_dividend_event.cum_date IS 'Cum date.';
COMMENT ON COLUMN bns_dividend_event.ex_date IS 'Ex date.';
COMMENT ON COLUMN bns_dividend_event.record_date IS 'Record date.';
COMMENT ON COLUMN bns_dividend_event.payment_date IS 'Payment date.';
COMMENT ON COLUMN bns_dividend_event.amount_per_share IS 'Amount per share.';
COMMENT ON COLUMN bns_dividend_event.currency IS 'Currency.';
COMMENT ON COLUMN bns_dividend_event.status IS 'Event status.';
COMMENT ON COLUMN bns_dividend_event.created_at IS 'UTC creation timestamp.';

-- ───────── Accounts & ledger ─────────
CREATE TABLE bns_investment_account (
  account_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  account_mode VARCHAR2(16) NOT NULL,
  base_currency VARCHAR2(3) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  label VARCHAR2(80) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_investment_account PRIMARY KEY (account_id),
  CONSTRAINT fk_bns_investment_account_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_investment_account_account_mode CHECK (account_mode IN ('PAPER')),
  CONSTRAINT ck_bns_investment_account_base_currency CHECK (base_currency IN ('IDR')),
  CONSTRAINT ck_bns_investment_account_status CHECK (status IN ('ACTIVE', 'RESTRICTED', 'CLOSED'))
);
COMMENT ON TABLE bns_investment_account IS 'Account boundary for trading records. Paper and live deployments remain isolated.';
COMMENT ON COLUMN bns_investment_account.account_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_investment_account.user_id IS 'Sole owner in initial scope.';
COMMENT ON COLUMN bns_investment_account.account_mode IS 'PAPER only in this deployment; SANDBOX / LIVE belong to a separately authorized deployment.';
COMMENT ON COLUMN bns_investment_account.base_currency IS 'Initial scope IDR.';
COMMENT ON COLUMN bns_investment_account.status IS 'ACTIVE / RESTRICTED / CLOSED.';
COMMENT ON COLUMN bns_investment_account.label IS 'Customer-visible account label.';
COMMENT ON COLUMN bns_investment_account.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_simulation_policy (
  simulation_policy_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  version_code VARCHAR2(30) NOT NULL,
  status VARCHAR2(12) NOT NULL,
  effective_from TIMESTAMP NOT NULL,
  starting_cash NUMBER(15,2) NOT NULL,
  max_top_up_per_day NUMBER(15,2) NOT NULL,
  max_order_value NUMBER(15,2) NOT NULL,
  settlement_local_minute NUMBER(4) NOT NULL,
  quote_interval_seconds NUMBER(10) NOT NULL,
  max_quote_age_seconds NUMBER(10) NOT NULL,
  min_lots_per_tick NUMBER(10) NOT NULL,
  max_lots_per_tick NUMBER(10) NOT NULL,
  fill_price_rule VARCHAR2(24) NOT NULL,
  price_model VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_simulation_policy PRIMARY KEY (simulation_policy_id),
  CONSTRAINT uq_bns_simulation_policy_version_code UNIQUE (version_code),
  CONSTRAINT ck_bns_simulation_policy_status CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
  CONSTRAINT ck_bns_simulation_policy_starting_cash CHECK (starting_cash >= 0),
  CONSTRAINT ck_bns_simulation_policy_max_top_up_per_day CHECK (max_top_up_per_day > 0),
  CONSTRAINT ck_bns_simulation_policy_max_order_value CHECK (max_order_value > 0),
  CONSTRAINT ck_bns_simulation_policy_settlement_local_minute CHECK (settlement_local_minute BETWEEN 0 AND 1439),
  CONSTRAINT ck_bns_simulation_policy_quote_interval_seconds CHECK (quote_interval_seconds > 0),
  CONSTRAINT ck_bns_simulation_policy_max_quote_age_seconds CHECK (max_quote_age_seconds > 0),
  CONSTRAINT ck_bns_simulation_policy_min_lots_per_tick CHECK (min_lots_per_tick > 0),
  CONSTRAINT ck_bns_simulation_policy_fill_price_rule CHECK (fill_price_rule IN ('BUY_AT_ASK_SELL_AT_BID')),
  CONSTRAINT ck_bns_simulation_policy_price_model_json CHECK (price_model IS JSON),
  CONSTRAINT ck_bns_simulation_policy_lots CHECK (max_lots_per_tick >= min_lots_per_tick)
);
COMMENT ON TABLE bns_simulation_policy IS 'Versioned simulator rules: starting cash, funding limits, synthetic prices, matching and settlement time.';
COMMENT ON COLUMN bns_simulation_policy.simulation_policy_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_simulation_policy.version_code IS 'Rules version, for example SIM-RULES-1.2; paper_run.rules_version repeats it.';
COMMENT ON COLUMN bns_simulation_policy.status IS 'ACTIVE = used for new runs (only one); RETIRED = kept for older runs; DRAFT = not yet usable.';
COMMENT ON COLUMN bns_simulation_policy.effective_from IS 'When the version became usable for new runs.';
COMMENT ON COLUMN bns_simulation_policy.starting_cash IS 'Virtual cash posted by the SEED journal when a run starts (Rp).';
COMMENT ON COLUMN bns_simulation_policy.max_top_up_per_day IS 'Most virtual cash a run may top up per venue business day (Rp).';
COMMENT ON COLUMN bns_simulation_policy.max_order_value IS 'Upper bound of quantity x limit price for one order (Rp); buying power still applies.';
COMMENT ON COLUMN bns_simulation_policy.settlement_local_minute IS 'Settlement time on the due trading day, in minutes after local midnight of the venue (480 = 08:00 WIB).';
COMMENT ON COLUMN bns_simulation_policy.quote_interval_seconds IS 'How often the synthetic feed writes a new quote per instrument during matching phases.';
COMMENT ON COLUMN bns_simulation_policy.max_quote_age_seconds IS 'Older quotes never fill an order.';
COMMENT ON COLUMN bns_simulation_policy.min_lots_per_tick IS 'Smallest quantity (lots) the simulated market offers per quote.';
COMMENT ON COLUMN bns_simulation_policy.max_lots_per_tick IS 'Largest quantity (lots) offered per quote; larger orders fill in parts.';
COMMENT ON COLUMN bns_simulation_policy.fill_price_rule IS 'BUY_AT_ASK_SELL_AT_BID: a buy fills at the ask when ask <= limit; a sell fills at the bid when bid >= limit.';
COMMENT ON COLUMN bns_simulation_policy.price_model IS 'Synthetic price parameters (validated JSON): random-walk step size and probability, bid offset, phases, price-limit clamp.';
COMMENT ON COLUMN bns_simulation_policy.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_paper_run (
  paper_run_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  account_id NUMBER NOT NULL,
  dataset_id NUMBER NOT NULL,
  engine_version VARCHAR2(60) NOT NULL,
  rules_version VARCHAR2(60) NOT NULL,
  seed NUMBER(19) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  started_at TIMESTAMP NOT NULL,
  ended_at TIMESTAMP,
  cash_availability_policy VARCHAR2(20) DEFAULT 'SETTLED_ONLY' NOT NULL,
  simulation_policy_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_paper_run PRIMARY KEY (paper_run_id),
  CONSTRAINT fk_bns_paper_run_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_paper_run_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT fk_bns_paper_run_simulation_policy FOREIGN KEY (simulation_policy_id) REFERENCES bns_simulation_policy (simulation_policy_id),
  CONSTRAINT ck_bns_paper_run_status CHECK (status IN ('ACTIVE', 'ARCHIVED')),
  CONSTRAINT ck_bns_paper_run_cash_availability_policy CHECK (cash_availability_policy IN ('SETTLED_ONLY'))
);
COMMENT ON TABLE bns_paper_run IS 'Reproducible paper-trading simulation; reset creates a new run.';
COMMENT ON COLUMN bns_paper_run.paper_run_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_paper_run.account_id IS 'PAPER account.';
COMMENT ON COLUMN bns_paper_run.dataset_id IS 'Approved simulation input.';
COMMENT ON COLUMN bns_paper_run.engine_version IS 'Execution simulator version.';
COMMENT ON COLUMN bns_paper_run.rules_version IS 'Accounting and fill-policy version.';
COMMENT ON COLUMN bns_paper_run.seed IS 'Deterministic seed where relevant.';
COMMENT ON COLUMN bns_paper_run.status IS 'ACTIVE / ARCHIVED.';
COMMENT ON COLUMN bns_paper_run.started_at IS 'Simulation clock start.';
COMMENT ON COLUMN bns_paper_run.ended_at IS 'Archived time.';
COMMENT ON COLUMN bns_paper_run.cash_availability_policy IS 'Cash policy of this simulation. SETTLED_ONLY: unsettled sale proceeds never fund buys or withdrawals.';
COMMENT ON COLUMN bns_paper_run.simulation_policy_id IS 'Simulator rules this run follows (starting cash, limits, matching, settlement time); rules_version repeats its version_code.';
COMMENT ON COLUMN bns_paper_run.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_paper_cash_account (
  cash_account_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  paper_run_id NUMBER NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_paper_cash_account PRIMARY KEY (cash_account_id),
  CONSTRAINT uq_bns_paper_cash_account_paper_run_id_currency UNIQUE (paper_run_id, currency),
  CONSTRAINT fk_bns_paper_cash_account_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT ck_bns_paper_cash_account_currency CHECK (currency IN ('IDR'))
);
COMMENT ON TABLE bns_paper_cash_account IS 'Cash denomination within a paper run; actual money is never held here.';
COMMENT ON COLUMN bns_paper_cash_account.cash_account_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_paper_cash_account.paper_run_id IS 'Simulation owner.';
COMMENT ON COLUMN bns_paper_cash_account.currency IS 'Cash currency.';
COMMENT ON COLUMN bns_paper_cash_account.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ledger_account (
  ledger_account_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  paper_run_id NUMBER NOT NULL,
  paper_cash_account_id NUMBER,
  code VARCHAR2(48) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  normal_side VARCHAR2(8) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ledger_account PRIMARY KEY (ledger_account_id),
  CONSTRAINT uq_bns_ledger_account_paper_run_id_code_currency UNIQUE (paper_run_id, code, currency),
  CONSTRAINT fk_bns_ledger_account_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT fk_bns_ledger_account_paper_cash_account FOREIGN KEY (paper_cash_account_id) REFERENCES bns_paper_cash_account (cash_account_id),
  CONSTRAINT ck_bns_ledger_account_code CHECK (code IN ('SETTLED_CASH', 'RECEIVABLE', 'PAYABLE', 'INVESTMENT_COST', 'REALIZED_PNL', 'SEED_OFFSET')),
  CONSTRAINT ck_bns_ledger_account_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_ledger_account_normal_side CHECK (normal_side IN ('DEBIT', 'CREDIT'))
);
COMMENT ON TABLE bns_ledger_account IS 'Chart of accounts for a single paper run, including customer and balancing accounts.';
COMMENT ON COLUMN bns_ledger_account.ledger_account_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ledger_account.paper_run_id IS 'Owning simulation.';
COMMENT ON COLUMN bns_ledger_account.paper_cash_account_id IS 'Customer-cash account where applicable.';
COMMENT ON COLUMN bns_ledger_account.code IS 'SETTLED_CASH / RECEIVABLE / PAYABLE / INVESTMENT_COST / REALIZED_PNL / SEED_OFFSET.';
COMMENT ON COLUMN bns_ledger_account.currency IS 'Ledger currency.';
COMMENT ON COLUMN bns_ledger_account.normal_side IS 'DEBIT / CREDIT.';
COMMENT ON COLUMN bns_ledger_account.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ledger_journal (
  journal_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  paper_run_id NUMBER NOT NULL,
  event_key VARCHAR2(120) NOT NULL,
  event_type VARCHAR2(32) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  effective_at TIMESTAMP NOT NULL,
  reversal_of_id NUMBER,
  posted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ledger_journal PRIMARY KEY (journal_id),
  CONSTRAINT uq_bns_ledger_journal_paper_run_id_event_key UNIQUE (paper_run_id, event_key),
  CONSTRAINT fk_bns_ledger_journal_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT fk_bns_ledger_journal_reversal_of FOREIGN KEY (reversal_of_id) REFERENCES bns_ledger_journal (journal_id),
  CONSTRAINT ck_bns_ledger_journal_event_type CHECK (event_type IN ('SEED', 'TRANSFER', 'TRADE', 'SETTLEMENT', 'REVERSAL')),
  CONSTRAINT ck_bns_ledger_journal_status CHECK (status IN ('DRAFT', 'POSTED')),
  CONSTRAINT ck_bns_ledger_journal_posted CHECK ((status = 'POSTED' AND posted_at IS NOT NULL) OR (status = 'DRAFT' AND posted_at IS NULL)),
  CONSTRAINT ck_bns_ledger_journal_not_self CHECK (reversal_of_id IS NULL OR reversal_of_id <> journal_id)
);
COMMENT ON TABLE bns_ledger_journal IS 'Immutable balanced accounting event after posting.';
COMMENT ON COLUMN bns_ledger_journal.journal_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ledger_journal.paper_run_id IS 'Owning simulation.';
COMMENT ON COLUMN bns_ledger_journal.event_key IS 'Unique business event key.';
COMMENT ON COLUMN bns_ledger_journal.event_type IS 'SEED / TRANSFER / TRADE / SETTLEMENT / REVERSAL.';
COMMENT ON COLUMN bns_ledger_journal.status IS 'DRAFT / POSTED.';
COMMENT ON COLUMN bns_ledger_journal.effective_at IS 'Accounting event time.';
COMMENT ON COLUMN bns_ledger_journal.reversal_of_id IS 'Original journal, when reversed.';
COMMENT ON COLUMN bns_ledger_journal.posted_at IS 'Commit time.';
COMMENT ON COLUMN bns_ledger_journal.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ledger_entry (
  ledger_entry_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  journal_id NUMBER NOT NULL,
  ledger_account_id NUMBER NOT NULL,
  line_no NUMBER(10) NOT NULL,
  side VARCHAR2(8) NOT NULL,
  amount NUMBER(15,2) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ledger_entry PRIMARY KEY (ledger_entry_id),
  CONSTRAINT uq_bns_ledger_entry_journal_id_line_no UNIQUE (journal_id, line_no),
  CONSTRAINT fk_bns_ledger_entry_journal FOREIGN KEY (journal_id) REFERENCES bns_ledger_journal (journal_id),
  CONSTRAINT fk_bns_ledger_entry_ledger_account FOREIGN KEY (ledger_account_id) REFERENCES bns_ledger_account (ledger_account_id),
  CONSTRAINT ck_bns_ledger_entry_side CHECK (side IN ('DEBIT', 'CREDIT')),
  CONSTRAINT ck_bns_ledger_entry_amount CHECK (amount > 0)
);
COMMENT ON TABLE bns_ledger_entry IS 'Debit or credit line within a journal.';
COMMENT ON COLUMN bns_ledger_entry.ledger_entry_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ledger_entry.journal_id IS 'Header.';
COMMENT ON COLUMN bns_ledger_entry.ledger_account_id IS 'Account affected.';
COMMENT ON COLUMN bns_ledger_entry.line_no IS 'Line ordering within journal.';
COMMENT ON COLUMN bns_ledger_entry.side IS 'DEBIT / CREDIT.';
COMMENT ON COLUMN bns_ledger_entry.amount IS 'Strictly positive exact amount.';
COMMENT ON COLUMN bns_ledger_entry.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_paper_transfer (
  paper_transfer_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  cash_account_id NUMBER NOT NULL,
  idempotency_key VARCHAR2(120) NOT NULL,
  direction VARCHAR2(12) NOT NULL,
  amount NUMBER(15,2) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  journal_id NUMBER,
  simulated_bank_label VARCHAR2(200) NOT NULL,
  failure_code VARCHAR2(40),
  failure_message VARCHAR2(400),
  failed_at TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_paper_transfer PRIMARY KEY (paper_transfer_id),
  CONSTRAINT uq_bns_paper_transfer_journal_id UNIQUE (journal_id),
  CONSTRAINT uq_bns_paper_transfer_cash_account_id_idempotency_key UNIQUE (cash_account_id, idempotency_key),
  CONSTRAINT fk_bns_paper_transfer_cash_account FOREIGN KEY (cash_account_id) REFERENCES bns_paper_cash_account (cash_account_id),
  CONSTRAINT fk_bns_paper_transfer_journal FOREIGN KEY (journal_id) REFERENCES bns_ledger_journal (journal_id),
  CONSTRAINT ck_bns_paper_transfer_direction CHECK (direction IN ('TOP_UP', 'WITHDRAW')),
  CONSTRAINT ck_bns_paper_transfer_status CHECK (status IN ('REQUESTED', 'COMPLETED', 'FAILED')),
  CONSTRAINT ck_bns_paper_transfer_amount CHECK (amount > 0),
  CONSTRAINT ck_bns_paper_transfer_outcome CHECK ((status = 'REQUESTED' AND journal_id IS NULL AND failed_at IS NULL AND completed_at IS NULL) OR (status = 'COMPLETED' AND journal_id IS NOT NULL AND completed_at IS NOT NULL AND failed_at IS NULL) OR (status = 'FAILED' AND journal_id IS NULL AND failed_at IS NOT NULL AND failure_code IS NOT NULL))
);
COMMENT ON TABLE bns_paper_transfer IS 'Simulated top-up or withdrawal with an explicit fictional source/destination.';
COMMENT ON COLUMN bns_paper_transfer.paper_transfer_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_paper_transfer.cash_account_id IS 'Affected paper cash.';
COMMENT ON COLUMN bns_paper_transfer.idempotency_key IS 'Stable request identifier.';
COMMENT ON COLUMN bns_paper_transfer.direction IS 'TOP_UP / WITHDRAW.';
COMMENT ON COLUMN bns_paper_transfer.amount IS 'Strictly positive.';
COMMENT ON COLUMN bns_paper_transfer.status IS 'REQUESTED / COMPLETED / FAILED.';
COMMENT ON COLUMN bns_paper_transfer.journal_id IS 'Posted accounting result.';
COMMENT ON COLUMN bns_paper_transfer.simulated_bank_label IS 'For example wondr demo wallet; never a real account credential.';
COMMENT ON COLUMN bns_paper_transfer.failure_code IS 'Structured failure reason.';
COMMENT ON COLUMN bns_paper_transfer.failure_message IS 'Customer-safe failure explanation.';
COMMENT ON COLUMN bns_paper_transfer.failed_at IS 'Failure time.';
COMMENT ON COLUMN bns_paper_transfer.completed_at IS 'Completion time.';
COMMENT ON COLUMN bns_paper_transfer.created_at IS 'UTC creation timestamp.';

-- ───────── Portfolio ─────────
CREATE TABLE bns_position (
  position_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  paper_run_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  total_quantity NUMBER(19) NOT NULL,
  settled_quantity NUMBER(19) NOT NULL,
  cost_basis NUMBER(15,2) NOT NULL,
  realized_pnl NUMBER(15,2) NOT NULL,
  version NUMBER(19) DEFAULT 0 NOT NULL,
  as_of TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_position PRIMARY KEY (position_id),
  CONSTRAINT uq_bns_position_paper_run_id_instrument_id UNIQUE (paper_run_id, instrument_id),
  CONSTRAINT fk_bns_position_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT fk_bns_position_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT ck_bns_position_qty CHECK (total_quantity >= 0 AND settled_quantity >= 0 AND settled_quantity <= total_quantity)
);
COMMENT ON TABLE bns_position IS 'Rebuildable holding projection for a paper run and security.';
COMMENT ON COLUMN bns_position.position_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_position.paper_run_id IS 'Simulation.';
COMMENT ON COLUMN bns_position.instrument_id IS 'Security.';
COMMENT ON COLUMN bns_position.total_quantity IS 'Executed holding quantity.';
COMMENT ON COLUMN bns_position.settled_quantity IS 'Settled holding quantity.';
COMMENT ON COLUMN bns_position.cost_basis IS 'Remaining acquisition cost under documented average-cost policy.';
COMMENT ON COLUMN bns_position.realized_pnl IS 'Cumulative realized profit/loss.';
COMMENT ON COLUMN bns_position.version IS 'Concurrency version.';
COMMENT ON COLUMN bns_position.as_of IS 'Projection time.';
COMMENT ON COLUMN bns_position.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_portfolio_snapshot (
  snapshot_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  paper_run_id NUMBER NOT NULL,
  as_of TIMESTAMP NOT NULL,
  valuation_currency VARCHAR2(3) NOT NULL,
  cash_value NUMBER(15,2) NOT NULL,
  securities_value NUMBER(15,2) NOT NULL,
  method_version VARCHAR2(60) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_portfolio_snapshot PRIMARY KEY (snapshot_id),
  CONSTRAINT uq_bns_portfolio_snapshot_paper_run_id_as_of UNIQUE (paper_run_id, as_of),
  CONSTRAINT fk_bns_portfolio_snapshot_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT ck_bns_portfolio_snapshot_valuation_currency CHECK (valuation_currency IN ('IDR'))
);
COMMENT ON TABLE bns_portfolio_snapshot IS 'Historical valuation summary with source timing.';
COMMENT ON COLUMN bns_portfolio_snapshot.snapshot_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_portfolio_snapshot.paper_run_id IS 'Simulation.';
COMMENT ON COLUMN bns_portfolio_snapshot.as_of IS 'Valuation time.';
COMMENT ON COLUMN bns_portfolio_snapshot.valuation_currency IS 'Initial scope account base currency.';
COMMENT ON COLUMN bns_portfolio_snapshot.cash_value IS 'Cash component under declared method.';
COMMENT ON COLUMN bns_portfolio_snapshot.securities_value IS 'Sum of snapshot holding values.';
COMMENT ON COLUMN bns_portfolio_snapshot.method_version IS 'Calculation policy and rounding.';
COMMENT ON COLUMN bns_portfolio_snapshot.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_snapshot_holding (
  snapshot_holding_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  snapshot_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  quote_id NUMBER,
  quantity NUMBER(19) NOT NULL,
  market_value NUMBER(15,2),
  cost_basis NUMBER(15,2) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_snapshot_holding PRIMARY KEY (snapshot_holding_id),
  CONSTRAINT uq_bns_snapshot_holding_snapshot_id_instrument_id UNIQUE (snapshot_id, instrument_id),
  CONSTRAINT fk_bns_snapshot_holding_snapshot FOREIGN KEY (snapshot_id) REFERENCES bns_portfolio_snapshot (snapshot_id),
  CONSTRAINT fk_bns_snapshot_holding_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_snapshot_holding_quote FOREIGN KEY (quote_id) REFERENCES bns_market_quote (quote_id)
);
COMMENT ON TABLE bns_snapshot_holding IS 'Security-level detail behind a historical valuation.';
COMMENT ON COLUMN bns_snapshot_holding.snapshot_holding_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_snapshot_holding.snapshot_id IS 'Parent valuation.';
COMMENT ON COLUMN bns_snapshot_holding.instrument_id IS 'Security.';
COMMENT ON COLUMN bns_snapshot_holding.quote_id IS 'Valuation source; null only for explicitly unavailable valuation.';
COMMENT ON COLUMN bns_snapshot_holding.quantity IS 'Position at valuation time.';
COMMENT ON COLUMN bns_snapshot_holding.market_value IS 'Null when missing; never silently zero.';
COMMENT ON COLUMN bns_snapshot_holding.cost_basis IS 'Cost at snapshot time.';
COMMENT ON COLUMN bns_snapshot_holding.created_at IS 'UTC creation timestamp.';

-- ───────── Orders & execution ─────────
CREATE TABLE bns_fee_schedule (
  fee_schedule_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  name VARCHAR2(200) NOT NULL,
  version NUMBER(10) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  rules VARCHAR2(4000) NOT NULL,
  effective_from TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_fee_schedule PRIMARY KEY (fee_schedule_id),
  CONSTRAINT uq_bns_fee_schedule_name_version UNIQUE (name, version),
  CONSTRAINT ck_bns_fee_schedule_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_fee_schedule_rules_json CHECK (rules IS JSON)
);
COMMENT ON TABLE bns_fee_schedule IS 'Versioned simulation fee policy; not a claim about current broker charges.';
COMMENT ON COLUMN bns_fee_schedule.fee_schedule_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_fee_schedule.name IS 'Policy name.';
COMMENT ON COLUMN bns_fee_schedule.version IS 'Policy version.';
COMMENT ON COLUMN bns_fee_schedule.currency IS 'Fee currency.';
COMMENT ON COLUMN bns_fee_schedule.rules IS 'Validated fee components, rate bases and rounding.';
COMMENT ON COLUMN bns_fee_schedule.effective_from IS 'Start of validity.';
COMMENT ON COLUMN bns_fee_schedule.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_trade_order (
  order_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  account_id NUMBER NOT NULL,
  paper_run_id NUMBER,
  instrument_id NUMBER NOT NULL,
  instrument_rule_id NUMBER NOT NULL,
  fee_schedule_id NUMBER NOT NULL,
  client_order_key VARCHAR2(120) NOT NULL,
  side VARCHAR2(4) NOT NULL,
  order_type VARCHAR2(16) NOT NULL,
  quantity NUMBER(19) NOT NULL,
  limit_price NUMBER(15,2) NOT NULL,
  status VARCHAR2(32) NOT NULL,
  submitted_at TIMESTAMP,
  version NUMBER(19) DEFAULT 0 NOT NULL,
  time_in_force VARCHAR2(8) DEFAULT 'DAY' NOT NULL,
  session_id NUMBER NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  queued_at TIMESTAMP,
  cancel_requested_at TIMESTAMP,
  terminal_reason_code VARCHAR2(40),
  uncertain_since TIMESTAMP,
  last_confirmed_status VARCHAR2(32),
  uncertainty_reason_code VARCHAR2(40),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_trade_order PRIMARY KEY (order_id),
  CONSTRAINT uq_bns_trade_order_client_order_key_account_id UNIQUE (client_order_key, account_id),
  CONSTRAINT fk_bns_trade_order_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_trade_order_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT fk_bns_trade_order_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_trade_order_instrument_rule FOREIGN KEY (instrument_rule_id) REFERENCES bns_instrument_rule (instrument_rule_id),
  CONSTRAINT fk_bns_trade_order_fee_schedule FOREIGN KEY (fee_schedule_id) REFERENCES bns_fee_schedule (fee_schedule_id),
  CONSTRAINT fk_bns_trade_order_session FOREIGN KEY (session_id) REFERENCES bns_trading_session (session_id),
  CONSTRAINT ck_bns_trade_order_side CHECK (side IN ('BUY', 'SELL')),
  CONSTRAINT ck_bns_trade_order_order_type CHECK (order_type IN ('LIMIT')),
  CONSTRAINT ck_bns_trade_order_status CHECK (status IN ('QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'FILLED', 'CANCELED', 'REJECTED', 'EXPIRED', 'UNKNOWN')),
  CONSTRAINT ck_bns_trade_order_time_in_force CHECK (time_in_force IN ('DAY')),
  CONSTRAINT ck_bns_trade_order_qty CHECK (quantity > 0),
  CONSTRAINT ck_bns_trade_order_price CHECK (limit_price > 0),
  CONSTRAINT ck_bns_trade_order_queued CHECK (status <> 'QUEUED' OR queued_at IS NOT NULL),
  CONSTRAINT ck_bns_trade_order_unknown CHECK (status <> 'UNKNOWN' OR (uncertain_since IS NOT NULL AND last_confirmed_status IS NOT NULL))
);
COMMENT ON TABLE bns_trade_order IS 'Customer order intent plus current workflow projection.';
COMMENT ON COLUMN bns_trade_order.order_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_trade_order.account_id IS 'Owner account.';
COMMENT ON COLUMN bns_trade_order.paper_run_id IS 'Required for PAPER; forbidden for LIVE.';
COMMENT ON COLUMN bns_trade_order.instrument_id IS 'Security.';
COMMENT ON COLUMN bns_trade_order.instrument_rule_id IS 'Rule version at submission.';
COMMENT ON COLUMN bns_trade_order.fee_schedule_id IS 'Fee version.';
COMMENT ON COLUMN bns_trade_order.client_order_key IS 'Idempotent order request key.';
COMMENT ON COLUMN bns_trade_order.side IS 'BUY / SELL.';
COMMENT ON COLUMN bns_trade_order.order_type IS 'LIMIT in v1.';
COMMENT ON COLUMN bns_trade_order.quantity IS 'Shares; positive and multiple of lot size.';
COMMENT ON COLUMN bns_trade_order.limit_price IS 'Positive limit price.';
COMMENT ON COLUMN bns_trade_order.status IS 'QUEUED / PENDING_ACK / WORKING / PARTIALLY_FILLED / FILLED / CANCELED / REJECTED / EXPIRED / UNKNOWN (projection of order_event).';
COMMENT ON COLUMN bns_trade_order.submitted_at IS 'Submission time.';
COMMENT ON COLUMN bns_trade_order.version IS 'Optimistic concurrency version.';
COMMENT ON COLUMN bns_trade_order.time_in_force IS 'DAY only in v1.1.';
COMMENT ON COLUMN bns_trade_order.session_id IS 'Intended execution session. An after-close order belongs to the next eligible session.';
COMMENT ON COLUMN bns_trade_order.expires_at IS 'Expiry derived from that session''s order-validity policy.';
COMMENT ON COLUMN bns_trade_order.queued_at IS 'When the order was queued outside an eligible phase.';
COMMENT ON COLUMN bns_trade_order.cancel_requested_at IS 'Cancellation request time, tracked separately from status.';
COMMENT ON COLUMN bns_trade_order.terminal_reason_code IS 'Reason for rejection, cancellation or expiry.';
COMMENT ON COLUMN bns_trade_order.uncertain_since IS 'Start of an unresolved (UNKNOWN) outcome.';
COMMENT ON COLUMN bns_trade_order.last_confirmed_status IS 'Last confirmed state while UNKNOWN.';
COMMENT ON COLUMN bns_trade_order.uncertainty_reason_code IS 'Why the outcome is uncertain.';
COMMENT ON COLUMN bns_trade_order.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_order_event (
  order_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  order_id NUMBER NOT NULL,
  event_key VARCHAR2(120) NOT NULL,
  sequence_no NUMBER(19) NOT NULL,
  event_type VARCHAR2(32) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  reason_code VARCHAR2(120),
  payload VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_order_event PRIMARY KEY (order_event_id),
  CONSTRAINT uq_bns_order_event_order_id_event_key UNIQUE (order_id, event_key),
  CONSTRAINT uq_bns_order_event_order_id_sequence_no UNIQUE (order_id, sequence_no),
  CONSTRAINT fk_bns_order_event_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT ck_bns_order_event_event_type CHECK (event_type IN ('SUBMITTED', 'ACK', 'QUEUED', 'DISPATCHED', 'PARTIAL_FILL', 'FILL', 'CANCEL_REQUESTED', 'CANCEL_CONFIRMED', 'CANCEL_REJECTED', 'REJECTED', 'EXPIRED', 'STATUS_UNCERTAIN', 'STATUS_RECONCILED')),
  CONSTRAINT ck_bns_order_event_payload_json CHECK (payload IS JSON)
);
COMMENT ON TABLE bns_order_event IS 'Append-only order-state history, including rejection and uncertainty.';
COMMENT ON COLUMN bns_order_event.order_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_order_event.order_id IS 'Order.';
COMMENT ON COLUMN bns_order_event.event_key IS 'Unique local or upstream event identifier.';
COMMENT ON COLUMN bns_order_event.sequence_no IS 'Order-local sequence.';
COMMENT ON COLUMN bns_order_event.event_type IS 'SUBMITTED / ACK / QUEUED / DISPATCHED / PARTIAL_FILL / FILL / CANCEL_REQUESTED / CANCEL_CONFIRMED / CANCEL_REJECTED / REJECTED / EXPIRED / STATUS_UNCERTAIN / STATUS_RECONCILED.';
COMMENT ON COLUMN bns_order_event.occurred_at IS 'Event time.';
COMMENT ON COLUMN bns_order_event.reason_code IS 'Structured reason.';
COMMENT ON COLUMN bns_order_event.payload IS 'Redacted event detail and request hash when relevant.';
COMMENT ON COLUMN bns_order_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_execution_fill (
  fill_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  order_id NUMBER NOT NULL,
  execution_key VARCHAR2(120) NOT NULL,
  quantity NUMBER(19) NOT NULL,
  price NUMBER(15,2) NOT NULL,
  executed_at TIMESTAMP NOT NULL,
  quote_id NUMBER,
  trade_journal_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_execution_fill PRIMARY KEY (fill_id),
  CONSTRAINT uq_bns_execution_fill_trade_journal_id UNIQUE (trade_journal_id),
  CONSTRAINT uq_bns_execution_fill_order_id_execution_key UNIQUE (order_id, execution_key),
  CONSTRAINT fk_bns_execution_fill_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_execution_fill_quote FOREIGN KEY (quote_id) REFERENCES bns_market_quote (quote_id),
  CONSTRAINT fk_bns_execution_fill_trade_journal FOREIGN KEY (trade_journal_id) REFERENCES bns_ledger_journal (journal_id),
  CONSTRAINT ck_bns_execution_fill_qty CHECK (quantity > 0),
  CONSTRAINT ck_bns_execution_fill_price CHECK (price > 0)
);
COMMENT ON TABLE bns_execution_fill IS 'One actual simulated execution, or a future imported broker execution.';
COMMENT ON COLUMN bns_execution_fill.fill_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_execution_fill.order_id IS 'Executed order.';
COMMENT ON COLUMN bns_execution_fill.execution_key IS 'Stable execution identifier.';
COMMENT ON COLUMN bns_execution_fill.quantity IS 'Strictly positive filled shares.';
COMMENT ON COLUMN bns_execution_fill.price IS 'Strictly positive execution price.';
COMMENT ON COLUMN bns_execution_fill.executed_at IS 'Execution time.';
COMMENT ON COLUMN bns_execution_fill.quote_id IS 'Required source in simulator; external evidence for LIVE.';
COMMENT ON COLUMN bns_execution_fill.trade_journal_id IS 'Paper execution journal; null for imported LIVE records.';
COMMENT ON COLUMN bns_execution_fill.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_fill_charge (
  fill_charge_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  fill_id NUMBER NOT NULL,
  charge_code VARCHAR2(32) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  amount NUMBER(15,2) NOT NULL,
  calculation_detail VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_fill_charge PRIMARY KEY (fill_charge_id),
  CONSTRAINT uq_bns_fill_charge_fill_id_charge_code UNIQUE (fill_id, charge_code),
  CONSTRAINT fk_bns_fill_charge_fill FOREIGN KEY (fill_id) REFERENCES bns_execution_fill (fill_id),
  CONSTRAINT ck_bns_fill_charge_charge_code CHECK (charge_code IN ('BROKER', 'EXCHANGE', 'TAX', 'OTHER')),
  CONSTRAINT ck_bns_fill_charge_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_fill_charge_calculation_detail_json CHECK (calculation_detail IS JSON),
  CONSTRAINT ck_bns_fill_charge_amount CHECK (amount >= 0)
);
COMMENT ON TABLE bns_fill_charge IS 'Breakdown of simulated fees for a fill.';
COMMENT ON COLUMN bns_fill_charge.fill_charge_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_fill_charge.fill_id IS 'Parent fill.';
COMMENT ON COLUMN bns_fill_charge.charge_code IS 'BROKER / EXCHANGE / TAX / OTHER simulated component.';
COMMENT ON COLUMN bns_fill_charge.currency IS 'Charge currency.';
COMMENT ON COLUMN bns_fill_charge.amount IS 'Nonnegative charge.';
COMMENT ON COLUMN bns_fill_charge.calculation_detail IS 'Rate, base, rounding and rule reference.';
COMMENT ON COLUMN bns_fill_charge.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_order_reservation (
  order_reservation_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  order_id NUMBER NOT NULL,
  cash_account_id NUMBER,
  position_id NUMBER,
  reserved_cash NUMBER(15,2) NOT NULL,
  reserved_quantity NUMBER(19) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  version NUMBER(19) DEFAULT 0 NOT NULL,
  initial_reserved_cash NUMBER(15,2) DEFAULT 0 NOT NULL,
  initial_reserved_quantity NUMBER(19) DEFAULT 0 NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_order_reservation PRIMARY KEY (order_reservation_id),
  CONSTRAINT uq_bns_order_reservation_order_id UNIQUE (order_id),
  CONSTRAINT fk_bns_order_reservation_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_order_reservation_cash_account FOREIGN KEY (cash_account_id) REFERENCES bns_paper_cash_account (cash_account_id),
  CONSTRAINT fk_bns_order_reservation_position FOREIGN KEY (position_id) REFERENCES bns_position (position_id),
  CONSTRAINT ck_bns_order_reservation_status CHECK (status IN ('ACTIVE', 'RELEASED')),
  CONSTRAINT ck_bns_order_reservation_initial CHECK (initial_reserved_cash >= reserved_cash AND initial_reserved_quantity >= reserved_quantity),
  CONSTRAINT ck_bns_order_reservation_amounts CHECK (reserved_cash >= 0 AND reserved_quantity >= 0),
  CONSTRAINT ck_bns_order_reservation_target CHECK ((cash_account_id IS NOT NULL AND position_id IS NULL AND reserved_quantity = 0) OR (cash_account_id IS NULL AND position_id IS NOT NULL AND reserved_cash = 0))
);
COMMENT ON TABLE bns_order_reservation IS 'Cash or shares held against an open paper order.';
COMMENT ON COLUMN bns_order_reservation.order_reservation_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_order_reservation.order_id IS 'One reservation record per initial-scope order.';
COMMENT ON COLUMN bns_order_reservation.cash_account_id IS 'Present for BUY.';
COMMENT ON COLUMN bns_order_reservation.position_id IS 'Present for SELL.';
COMMENT ON COLUMN bns_order_reservation.reserved_cash IS 'Nonnegative remaining cash hold.';
COMMENT ON COLUMN bns_order_reservation.reserved_quantity IS 'Nonnegative remaining share hold.';
COMMENT ON COLUMN bns_order_reservation.status IS 'ACTIVE / RELEASED.';
COMMENT ON COLUMN bns_order_reservation.version IS 'Concurrency version.';
COMMENT ON COLUMN bns_order_reservation.initial_reserved_cash IS 'Cash held when the order was placed (Rp); reserved_cash is what is still held.';
COMMENT ON COLUMN bns_order_reservation.initial_reserved_quantity IS 'Shares held when the order was placed; reserved_quantity is what is still held.';
COMMENT ON COLUMN bns_order_reservation.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_trade_settlement (
  trade_settlement_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  fill_id NUMBER NOT NULL,
  due_session_id NUMBER NOT NULL,
  status VARCHAR2(24) NOT NULL,
  settled_at TIMESTAMP,
  settlement_journal_id NUMBER,
  due_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_trade_settlement PRIMARY KEY (trade_settlement_id),
  CONSTRAINT uq_bns_trade_settlement_fill_id UNIQUE (fill_id),
  CONSTRAINT uq_bns_trade_settlement_settlement_journal_id UNIQUE (settlement_journal_id),
  CONSTRAINT fk_bns_trade_settlement_fill FOREIGN KEY (fill_id) REFERENCES bns_execution_fill (fill_id),
  CONSTRAINT fk_bns_trade_settlement_due_session FOREIGN KEY (due_session_id) REFERENCES bns_trading_session (session_id),
  CONSTRAINT fk_bns_trade_settlement_settlement_journal FOREIGN KEY (settlement_journal_id) REFERENCES bns_ledger_journal (journal_id),
  CONSTRAINT ck_bns_trade_settlement_status CHECK (status IN ('PENDING', 'SETTLED', 'FAILED')),
  CONSTRAINT ck_bns_trade_settlement_settled CHECK ((status = 'SETTLED' AND settled_at IS NOT NULL AND settlement_journal_id IS NOT NULL) OR status <> 'SETTLED'),
  CONSTRAINT ck_bns_trade_settlement_due CHECK (status <> 'SETTLED' OR settled_at >= due_at)
);
COMMENT ON TABLE bns_trade_settlement IS 'Settlement obligation per fill in the initial simulation.';
COMMENT ON COLUMN bns_trade_settlement.trade_settlement_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_trade_settlement.fill_id IS 'Execution being settled.';
COMMENT ON COLUMN bns_trade_settlement.due_session_id IS 'Expected settlement business date.';
COMMENT ON COLUMN bns_trade_settlement.status IS 'PENDING / SETTLED / FAILED.';
COMMENT ON COLUMN bns_trade_settlement.settled_at IS 'Actual settlement time.';
COMMENT ON COLUMN bns_trade_settlement.settlement_journal_id IS 'Paper settlement journal.';
COMMENT ON COLUMN bns_trade_settlement.due_at IS 'UTC time the settlement worker may post it: the due trading day at the run policy settlement time (08:00 WIB under SIM-RULES-1.2).';
COMMENT ON COLUMN bns_trade_settlement.created_at IS 'UTC creation timestamp.';

-- ───────── Generated documents ─────────
CREATE TABLE bns_generated_document (
  generated_document_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  account_id NUMBER NOT NULL,
  paper_run_id NUMBER,
  document_type VARCHAR2(20) NOT NULL,
  order_id NUMBER,
  period_start DATE,
  period_end DATE,
  version_no NUMBER(10) NOT NULL,
  template_version VARCHAR2(30) NOT NULL,
  data_cutoff_at TIMESTAMP NOT NULL,
  status VARCHAR2(12) NOT NULL,
  storage_key VARCHAR2(500),
  sha256 VARCHAR2(64),
  supersedes_document_id NUMBER,
  is_simulated NUMBER(1) DEFAULT 1 NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_generated_document PRIMARY KEY (generated_document_id),
  CONSTRAINT fk_bns_generated_document_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_generated_document_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT fk_bns_generated_document_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_generated_document_supersedes_document FOREIGN KEY (supersedes_document_id) REFERENCES bns_generated_document (generated_document_id),
  CONSTRAINT ck_bns_generated_document_document_type CHECK (document_type IN ('TRADE_CONFIRMATION', 'MONTHLY_STATEMENT')),
  CONSTRAINT ck_bns_generated_document_status CHECK (status IN ('PENDING', 'GENERATED', 'FAILED', 'SUPERSEDED')),
  CONSTRAINT ck_bns_generated_document_is_simulated CHECK (is_simulated IN (0, 1)),
  CONSTRAINT ck_bns_generated_document_confirm CHECK (document_type <> 'TRADE_CONFIRMATION' OR order_id IS NOT NULL),
  CONSTRAINT ck_bns_generated_document_statement CHECK (document_type <> 'MONTHLY_STATEMENT' OR (period_start IS NOT NULL AND period_end IS NOT NULL AND paper_run_id IS NOT NULL AND period_end >= period_start)),
  CONSTRAINT ck_bns_generated_document_stored CHECK (status <> 'GENERATED' OR (storage_key IS NOT NULL AND sha256 IS NOT NULL))
);
COMMENT ON TABLE bns_generated_document IS 'Generated trade confirmation or monthly statement (labelled simulated for paper).';
COMMENT ON COLUMN bns_generated_document.generated_document_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_generated_document.account_id IS 'Account.';
COMMENT ON COLUMN bns_generated_document.paper_run_id IS 'Simulation run.';
COMMENT ON COLUMN bns_generated_document.document_type IS 'Type.';
COMMENT ON COLUMN bns_generated_document.order_id IS 'Order for confirmations.';
COMMENT ON COLUMN bns_generated_document.period_start IS 'Statement period start.';
COMMENT ON COLUMN bns_generated_document.period_end IS 'Statement period end.';
COMMENT ON COLUMN bns_generated_document.version_no IS 'Version.';
COMMENT ON COLUMN bns_generated_document.template_version IS 'Template.';
COMMENT ON COLUMN bns_generated_document.data_cutoff_at IS 'Data cutoff.';
COMMENT ON COLUMN bns_generated_document.status IS 'Status.';
COMMENT ON COLUMN bns_generated_document.storage_key IS 'Protected object key.';
COMMENT ON COLUMN bns_generated_document.sha256 IS 'Content digest.';
COMMENT ON COLUMN bns_generated_document.supersedes_document_id IS 'Earlier version replaced.';
COMMENT ON COLUMN bns_generated_document.is_simulated IS '1 = visibly labelled simulated.';
COMMENT ON COLUMN bns_generated_document.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_document_generation_event (
  document_generation_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  generated_document_id NUMBER NOT NULL,
  attempt_no NUMBER(10) NOT NULL,
  event_type VARCHAR2(10) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  error_code VARCHAR2(40),
  error_detail_redacted VARCHAR2(1000),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_document_generation_event PRIMARY KEY (document_generation_event_id),
  CONSTRAINT uq_bns_document_generation_event_generated_document_id_attempt_no_event_type UNIQUE (generated_document_id, attempt_no, event_type),
  CONSTRAINT fk_bns_document_generation_event_generated_document FOREIGN KEY (generated_document_id) REFERENCES bns_generated_document (generated_document_id),
  CONSTRAINT ck_bns_document_generation_event_event_type CHECK (event_type IN ('REQUESTED', 'STARTED', 'SUCCEEDED', 'FAILED')),
  CONSTRAINT ck_bns_document_generation_event_error CHECK (event_type <> 'FAILED' OR error_code IS NOT NULL)
);
COMMENT ON TABLE bns_document_generation_event IS 'Append-only generation and retry history of a generated document.';
COMMENT ON COLUMN bns_document_generation_event.document_generation_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_document_generation_event.generated_document_id IS 'Document.';
COMMENT ON COLUMN bns_document_generation_event.attempt_no IS 'Attempt.';
COMMENT ON COLUMN bns_document_generation_event.event_type IS 'Event.';
COMMENT ON COLUMN bns_document_generation_event.occurred_at IS 'Time.';
COMMENT ON COLUMN bns_document_generation_event.error_code IS 'Error code.';
COMMENT ON COLUMN bns_document_generation_event.error_detail_redacted IS 'Redacted error.';
COMMENT ON COLUMN bns_document_generation_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_stored_file (
  stored_file_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  purpose VARCHAR2(20) NOT NULL,
  uploaded_by_user_id NUMBER NOT NULL,
  storage_key VARCHAR2(500) NOT NULL,
  declared_type VARCHAR2(120) NOT NULL,
  detected_type VARCHAR2(120) NOT NULL,
  size_bytes NUMBER(12) NOT NULL,
  sha256 VARCHAR2(64) NOT NULL,
  status VARCHAR2(12) DEFAULT 'PENDING' NOT NULL,
  scan_attempts NUMBER(10) DEFAULT 0 NOT NULL,
  next_scan_at TIMESTAMP,
  scanner VARCHAR2(120),
  scan_result VARCHAR2(200),
  scanned_at TIMESTAMP,
  purged_at TIMESTAMP,
  purge_reason VARCHAR2(12),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_stored_file PRIMARY KEY (stored_file_id),
  CONSTRAINT uq_bns_stored_file_storage_key UNIQUE (storage_key),
  CONSTRAINT fk_bns_stored_file_uploaded_by_user FOREIGN KEY (uploaded_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_stored_file_purpose CHECK (purpose IN ('RESEARCH_VERSION', 'POST_ATTACHMENT')),
  CONSTRAINT ck_bns_stored_file_detected_type CHECK (detected_type IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  CONSTRAINT ck_bns_stored_file_size_bytes CHECK (size_bytes > 0),
  CONSTRAINT ck_bns_stored_file_sha256 CHECK (LENGTH(sha256) = 64),
  CONSTRAINT ck_bns_stored_file_status CHECK (status IN ('PENDING', 'CLEAN', 'BLOCKED', 'FAILED')),
  CONSTRAINT ck_bns_stored_file_scan_attempts CHECK (scan_attempts BETWEEN 0 AND 10),
  CONSTRAINT ck_bns_stored_file_purge_reason CHECK (purge_reason IN ('BLOCKED', 'ABANDONED')),
  CONSTRAINT ck_bns_stored_file_scanned CHECK (status NOT IN ('CLEAN', 'BLOCKED') OR (scanned_at IS NOT NULL AND scanner IS NOT NULL)),
  CONSTRAINT ck_bns_stored_file_blocked CHECK (status <> 'BLOCKED' OR purged_at IS NOT NULL),
  CONSTRAINT ck_bns_stored_file_purged CHECK ((purged_at IS NULL AND purge_reason IS NULL) OR (purged_at IS NOT NULL AND purge_reason IS NOT NULL))
);
COMMENT ON TABLE bns_stored_file IS 'One uploaded file: where it is kept, what it really is, and the result of its virus scan.';
COMMENT ON COLUMN bns_stored_file.stored_file_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_stored_file.purpose IS 'What the file was uploaded for; decides the allowed types and size.';
COMMENT ON COLUMN bns_stored_file.uploaded_by_user_id IS 'Uploader. Only the uploader may attach the file to something.';
COMMENT ON COLUMN bns_stored_file.storage_key IS 'Server-made key in the private file store; never a public URL and never a name from the client.';
COMMENT ON COLUMN bns_stored_file.declared_type IS 'Content-Type sent by the client (kept as evidence, not trusted).';
COMMENT ON COLUMN bns_stored_file.detected_type IS 'Type found from the first bytes of the content.';
COMMENT ON COLUMN bns_stored_file.size_bytes IS 'Actual size counted while receiving.';
COMMENT ON COLUMN bns_stored_file.sha256 IS 'SHA-256 (hex) of the content, computed while receiving.';
COMMENT ON COLUMN bns_stored_file.status IS 'PENDING = quarantined, waiting for a scan; CLEAN = scanned, no threat found; BLOCKED = threat found, content deleted; FAILED = no scan result after the last attempt, stays quarantined.';
COMMENT ON COLUMN bns_stored_file.scan_attempts IS 'Scan attempts so far.';
COMMENT ON COLUMN bns_stored_file.next_scan_at IS 'Earliest time of the next scan attempt (backoff after a scanner error).';
COMMENT ON COLUMN bns_stored_file.scanner IS 'Scanner and signature version of the latest attempt, e.g. ClamAV 1.5.5/28200.';
COMMENT ON COLUMN bns_stored_file.scan_result IS 'Signature found, or the safe error kind of a failed attempt.';
COMMENT ON COLUMN bns_stored_file.scanned_at IS 'When the deciding scan finished.';
COMMENT ON COLUMN bns_stored_file.purged_at IS 'When the content was deleted from storage; the row stays as evidence.';
COMMENT ON COLUMN bns_stored_file.purge_reason IS 'BLOCKED = threat found; ABANDONED = never attached within the retention time.';
COMMENT ON COLUMN bns_stored_file.created_at IS 'UTC creation timestamp.';

-- ───────── Community ─────────
CREATE TABLE bns_public_profile (
  profile_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  handle VARCHAR2(40) NOT NULL,
  display_name VARCHAR2(80) NOT NULL,
  bio VARCHAR2(4000),
  badge_type VARCHAR2(24) NOT NULL,
  badge_verified_by_user_id NUMBER,
  cover_code VARCHAR2(20),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_public_profile PRIMARY KEY (profile_id),
  CONSTRAINT uq_bns_public_profile_user_id UNIQUE (user_id),
  CONSTRAINT uq_bns_public_profile_handle UNIQUE (handle),
  CONSTRAINT fk_bns_public_profile_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_public_profile_badge_verified_by_user FOREIGN KEY (badge_verified_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_public_profile_badge_type CHECK (badge_type IN ('NONE', 'OFFICIAL', 'APPROVED_ANALYST')),
  CONSTRAINT ck_bns_public_profile_cover_code CHECK (cover_code IN ('portofolio', 'beranda', 'pasar', 'order'))
);
COMMENT ON TABLE bns_public_profile IS 'Public-facing identity separated from financial details.';
COMMENT ON COLUMN bns_public_profile.profile_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_public_profile.user_id IS 'Private owner mapping.';
COMMENT ON COLUMN bns_public_profile.handle IS 'Case-normalized public handle.';
COMMENT ON COLUMN bns_public_profile.display_name IS 'Public name.';
COMMENT ON COLUMN bns_public_profile.bio IS 'Public biography.';
COMMENT ON COLUMN bns_public_profile.badge_type IS 'NONE / OFFICIAL / APPROVED_ANALYST.';
COMMENT ON COLUMN bns_public_profile.badge_verified_by_user_id IS 'Internal approver.';
COMMENT ON COLUMN bns_public_profile.cover_code IS 'Cover picture chosen from the app illustrations; null = the app picks one from the handle.';
COMMENT ON COLUMN bns_public_profile.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_community_post (
  post_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  author_profile_id NUMBER NOT NULL,
  parent_post_id NUMBER,
  status VARCHAR2(24) NOT NULL,
  published_at TIMESTAMP,
  current_revision_no NUMBER(10),
  deleted_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_community_post PRIMARY KEY (post_id),
  CONSTRAINT fk_bns_community_post_author_profile FOREIGN KEY (author_profile_id) REFERENCES bns_public_profile (profile_id),
  CONSTRAINT fk_bns_community_post_parent_post FOREIGN KEY (parent_post_id) REFERENCES bns_community_post (post_id),
  CONSTRAINT ck_bns_community_post_status CHECK (status IN ('DRAFT', 'HELD_FOR_REVIEW', 'PUBLISHED', 'HIDDEN', 'REMOVED', 'DELETED')),
  CONSTRAINT ck_bns_community_post_published CHECK (status NOT IN ('PUBLISHED', 'HIDDEN') OR current_revision_no IS NOT NULL),
  CONSTRAINT ck_bns_community_post_deleted CHECK ((status = 'DELETED' AND deleted_at IS NOT NULL) OR (status <> 'DELETED' AND deleted_at IS NULL))
);
COMMENT ON TABLE bns_community_post IS 'Common content record for posts and replies; one table enforces moderation targets.';
COMMENT ON COLUMN bns_community_post.post_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_community_post.author_profile_id IS 'Author.';
COMMENT ON COLUMN bns_community_post.parent_post_id IS 'Null for root; otherwise a reply.';
COMMENT ON COLUMN bns_community_post.status IS 'DRAFT / HELD_FOR_REVIEW / PUBLISHED / HIDDEN / REMOVED (by a moderator) / DELETED (by its author).';
COMMENT ON COLUMN bns_community_post.published_at IS 'First publication.';
COMMENT ON COLUMN bns_community_post.current_revision_no IS 'Latest approved/displayed revision; null only while creating a draft.';
COMMENT ON COLUMN bns_community_post.deleted_at IS 'When the author deleted the post; null otherwise.';
COMMENT ON COLUMN bns_community_post.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_revision (
  post_revision_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_id NUMBER NOT NULL,
  revision_no NUMBER(10) NOT NULL,
  body VARCHAR2(4000) NOT NULL,
  thesis VARCHAR2(4000),
  risk_statement VARCHAR2(4000),
  conflict_disclosure VARCHAR2(4000) NOT NULL,
  edited_by_user_id NUMBER NOT NULL,
  title VARCHAR2(200),
  evidence_text VARCHAR2(4000),
  investment_horizon VARCHAR2(200),
  is_sponsored NUMBER(1) DEFAULT 0 NOT NULL,
  sponsor_name VARCHAR2(200),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_revision PRIMARY KEY (post_revision_id),
  CONSTRAINT uq_bns_post_revision_post_id_revision_no UNIQUE (post_id, revision_no),
  CONSTRAINT fk_bns_post_revision_post FOREIGN KEY (post_id) REFERENCES bns_community_post (post_id),
  CONSTRAINT fk_bns_post_revision_edited_by_user FOREIGN KEY (edited_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_post_revision_is_sponsored CHECK (is_sponsored IN (0, 1)),
  CONSTRAINT ck_bns_post_revision_sponsor CHECK (is_sponsored = 0 OR sponsor_name IS NOT NULL)
);
COMMENT ON TABLE bns_post_revision IS 'Versioned content, evidence and conflict disclosure.';
COMMENT ON COLUMN bns_post_revision.post_revision_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_revision.post_id IS 'Parent content.';
COMMENT ON COLUMN bns_post_revision.revision_no IS 'Monotonic version.';
COMMENT ON COLUMN bns_post_revision.body IS 'User content, treated as untrusted input.';
COMMENT ON COLUMN bns_post_revision.thesis IS 'Optional structured thesis.';
COMMENT ON COLUMN bns_post_revision.risk_statement IS 'Declared risks.';
COMMENT ON COLUMN bns_post_revision.conflict_disclosure IS 'Declared sponsorship/holding conflict or none declared.';
COMMENT ON COLUMN bns_post_revision.edited_by_user_id IS 'Editor.';
COMMENT ON COLUMN bns_post_revision.title IS 'Optional post title.';
COMMENT ON COLUMN bns_post_revision.evidence_text IS 'Evidence offered for the thesis.';
COMMENT ON COLUMN bns_post_revision.investment_horizon IS 'Stated time horizon.';
COMMENT ON COLUMN bns_post_revision.is_sponsored IS '1 when the post is sponsored.';
COMMENT ON COLUMN bns_post_revision.sponsor_name IS 'Sponsor identity; required when sponsored.';
COMMENT ON COLUMN bns_post_revision.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_instrument (
  post_instrument_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_instrument PRIMARY KEY (post_instrument_id),
  CONSTRAINT uq_bns_post_instrument_post_id_instrument_id UNIQUE (post_id, instrument_id),
  CONSTRAINT fk_bns_post_instrument_post FOREIGN KEY (post_id) REFERENCES bns_community_post (post_id),
  CONSTRAINT fk_bns_post_instrument_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id)
);
COMMENT ON TABLE bns_post_instrument IS 'Many-to-many ticker tagging.';
COMMENT ON COLUMN bns_post_instrument.post_instrument_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_instrument.post_id IS 'Post.';
COMMENT ON COLUMN bns_post_instrument.instrument_id IS 'Tagged instrument.';
COMMENT ON COLUMN bns_post_instrument.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_attachment (
  post_attachment_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_revision_id NUMBER NOT NULL,
  storage_key VARCHAR2(500) NOT NULL,
  mime_type VARCHAR2(120) NOT NULL,
  sha256 VARCHAR2(64) NOT NULL,
  scan_status VARCHAR2(16) NOT NULL,
  stored_file_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_attachment PRIMARY KEY (post_attachment_id),
  CONSTRAINT fk_bns_post_attachment_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT fk_bns_post_attachment_stored_file FOREIGN KEY (stored_file_id) REFERENCES bns_stored_file (stored_file_id),
  CONSTRAINT ck_bns_post_attachment_scan_status CHECK (scan_status IN ('PENDING', 'CLEAN', 'BLOCKED'))
);
COMMENT ON TABLE bns_post_attachment IS 'Controlled uploaded media; no public raw storage credentials.';
COMMENT ON COLUMN bns_post_attachment.post_attachment_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_attachment.post_revision_id IS 'Version containing attachment.';
COMMENT ON COLUMN bns_post_attachment.storage_key IS 'Private object-store key.';
COMMENT ON COLUMN bns_post_attachment.mime_type IS 'Validated content type.';
COMMENT ON COLUMN bns_post_attachment.sha256 IS 'Content digest.';
COMMENT ON COLUMN bns_post_attachment.scan_status IS 'PENDING / CLEAN / BLOCKED.';
COMMENT ON COLUMN bns_post_attachment.stored_file_id IS 'The uploaded file (scan state, size, hash). Seed rows written before slice D2 have none.';
COMMENT ON COLUMN bns_post_attachment.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_reaction (
  post_reaction_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  profile_id NUMBER NOT NULL,
  post_id NUMBER NOT NULL,
  reaction_type VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_reaction PRIMARY KEY (post_reaction_id),
  CONSTRAINT uq_bns_post_reaction_profile_id_post_id UNIQUE (profile_id, post_id),
  CONSTRAINT fk_bns_post_reaction_profile FOREIGN KEY (profile_id) REFERENCES bns_public_profile (profile_id),
  CONSTRAINT fk_bns_post_reaction_post FOREIGN KEY (post_id) REFERENCES bns_community_post (post_id),
  CONSTRAINT ck_bns_post_reaction_reaction_type CHECK (reaction_type IN ('LIKE', 'USEFUL'))
);
COMMENT ON TABLE bns_post_reaction IS 'One reaction per profile and post in v1.';
COMMENT ON COLUMN bns_post_reaction.post_reaction_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_reaction.profile_id IS 'Reacting profile.';
COMMENT ON COLUMN bns_post_reaction.post_id IS 'Target.';
COMMENT ON COLUMN bns_post_reaction.reaction_type IS 'LIKE / USEFUL.';
COMMENT ON COLUMN bns_post_reaction.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_bookmark (
  post_bookmark_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  post_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_bookmark PRIMARY KEY (post_bookmark_id),
  CONSTRAINT uq_bns_post_bookmark_user_id_post_id UNIQUE (user_id, post_id),
  CONSTRAINT fk_bns_post_bookmark_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_post_bookmark_post FOREIGN KEY (post_id) REFERENCES bns_community_post (post_id)
);
COMMENT ON TABLE bns_post_bookmark IS 'Private saved content.';
COMMENT ON COLUMN bns_post_bookmark.post_bookmark_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_bookmark.user_id IS 'Owner.';
COMMENT ON COLUMN bns_post_bookmark.post_id IS 'Saved post.';
COMMENT ON COLUMN bns_post_bookmark.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_profile_relation (
  profile_relation_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  actor_profile_id NUMBER NOT NULL,
  target_profile_id NUMBER NOT NULL,
  relation_type VARCHAR2(8) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_profile_relation PRIMARY KEY (profile_relation_id),
  CONSTRAINT uq_bns_profile_relation_actor_profile_id_target_profile_id_relation_type UNIQUE (actor_profile_id, target_profile_id, relation_type),
  CONSTRAINT fk_bns_profile_relation_actor_profile FOREIGN KEY (actor_profile_id) REFERENCES bns_public_profile (profile_id),
  CONSTRAINT fk_bns_profile_relation_target_profile FOREIGN KEY (target_profile_id) REFERENCES bns_public_profile (profile_id),
  CONSTRAINT ck_bns_profile_relation_relation_type CHECK (relation_type IN ('FOLLOW', 'BLOCK')),
  CONSTRAINT ck_bns_profile_relation_not_self CHECK (actor_profile_id <> target_profile_id)
);
COMMENT ON TABLE bns_profile_relation IS 'Follow/block relationship with explicit actor and target.';
COMMENT ON COLUMN bns_profile_relation.profile_relation_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_profile_relation.actor_profile_id IS 'Initiator.';
COMMENT ON COLUMN bns_profile_relation.target_profile_id IS 'Target.';
COMMENT ON COLUMN bns_profile_relation.relation_type IS 'FOLLOW / BLOCK.';
COMMENT ON COLUMN bns_profile_relation.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_community_topic (
  topic_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  slug VARCHAR2(60) NOT NULL,
  name VARCHAR2(200) NOT NULL,
  description VARCHAR2(4000),
  status VARCHAR2(8) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_community_topic PRIMARY KEY (topic_id),
  CONSTRAINT uq_bns_community_topic_slug UNIQUE (slug),
  CONSTRAINT ck_bns_community_topic_status CHECK (status IN ('ACTIVE', 'RETIRED'))
);
COMMENT ON TABLE bns_community_topic IS 'Governed discussion topic.';
COMMENT ON COLUMN bns_community_topic.topic_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_community_topic.slug IS 'URL-safe key.';
COMMENT ON COLUMN bns_community_topic.name IS 'Topic name.';
COMMENT ON COLUMN bns_community_topic.description IS 'Topic description.';
COMMENT ON COLUMN bns_community_topic.status IS 'Status.';
COMMENT ON COLUMN bns_community_topic.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_topic_follow (
  topic_follow_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  topic_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_topic_follow PRIMARY KEY (topic_follow_id),
  CONSTRAINT uq_bns_topic_follow_user_id_topic_id UNIQUE (user_id, topic_id),
  CONSTRAINT fk_bns_topic_follow_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_topic_follow_topic FOREIGN KEY (topic_id) REFERENCES bns_community_topic (topic_id)
);
COMMENT ON TABLE bns_topic_follow IS 'User follows a topic.';
COMMENT ON COLUMN bns_topic_follow.topic_follow_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_topic_follow.user_id IS 'Follower.';
COMMENT ON COLUMN bns_topic_follow.topic_id IS 'Topic.';
COMMENT ON COLUMN bns_topic_follow.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_post_topic (
  post_topic_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_id NUMBER NOT NULL,
  topic_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_topic PRIMARY KEY (post_topic_id),
  CONSTRAINT uq_bns_post_topic_post_id_topic_id UNIQUE (post_id, topic_id),
  CONSTRAINT fk_bns_post_topic_post FOREIGN KEY (post_id) REFERENCES bns_community_post (post_id),
  CONSTRAINT fk_bns_post_topic_topic FOREIGN KEY (topic_id) REFERENCES bns_community_topic (topic_id)
);
COMMENT ON TABLE bns_post_topic IS 'Topic tag on a post.';
COMMENT ON COLUMN bns_post_topic.post_topic_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_topic.post_id IS 'Post.';
COMMENT ON COLUMN bns_post_topic.topic_id IS 'Topic.';
COMMENT ON COLUMN bns_post_topic.created_at IS 'UTC creation timestamp.';

-- ───────── Moderation ─────────
CREATE TABLE bns_content_report (
  report_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  reporter_user_id NUMBER NOT NULL,
  post_revision_id NUMBER NOT NULL,
  reason_code VARCHAR2(32) NOT NULL,
  detail VARCHAR2(4000),
  status VARCHAR2(24) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_content_report PRIMARY KEY (report_id),
  CONSTRAINT uq_bns_content_report_reporter_user_id_post_revision_id UNIQUE (reporter_user_id, post_revision_id),
  CONSTRAINT fk_bns_content_report_reporter_user FOREIGN KEY (reporter_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_content_report_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT ck_bns_content_report_reason_code CHECK (reason_code IN ('MISLEADING', 'SPAM', 'GUARANTEED_PROFIT', 'MANIPULATION', 'SUSPECTED_INSIDER_INFORMATION', 'ABUSE', 'IMPERSONATION', 'OTHER')),
  CONSTRAINT ck_bns_content_report_status CHECK (status IN ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'))
);
COMMENT ON TABLE bns_content_report IS 'Customer report on a post or reply.';
COMMENT ON COLUMN bns_content_report.report_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_content_report.reporter_user_id IS 'Reporter.';
COMMENT ON COLUMN bns_content_report.post_revision_id IS 'Exact reported content version.';
COMMENT ON COLUMN bns_content_report.reason_code IS 'MISLEADING / SPAM / GUARANTEED_PROFIT / MANIPULATION / SUSPECTED_INSIDER_INFORMATION / ABUSE / IMPERSONATION / OTHER.';
COMMENT ON COLUMN bns_content_report.detail IS 'Private report evidence.';
COMMENT ON COLUMN bns_content_report.status IS 'OPEN / REVIEWING / RESOLVED / DISMISSED.';
COMMENT ON COLUMN bns_content_report.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_automated_content_flag (
  automated_flag_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_revision_id NUMBER NOT NULL,
  detector_code VARCHAR2(60) NOT NULL,
  detector_version VARCHAR2(30) NOT NULL,
  reason_code VARCHAR2(32) NOT NULL,
  score NUMBER(5,4),
  evidence_redacted VARCHAR2(4000) NOT NULL,
  detected_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_automated_content_flag PRIMARY KEY (automated_flag_id),
  CONSTRAINT fk_bns_automated_content_flag_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT ck_bns_automated_content_flag_reason_code CHECK (reason_code IN ('MISLEADING', 'SPAM', 'GUARANTEED_PROFIT', 'MANIPULATION', 'SUSPECTED_INSIDER_INFORMATION', 'ABUSE', 'IMPERSONATION', 'OTHER')),
  CONSTRAINT ck_bns_automated_content_flag_score CHECK (score IS NULL OR score BETWEEN 0 AND 1),
  CONSTRAINT ck_bns_automated_content_flag_evidence_redacted_json CHECK (evidence_redacted IS JSON)
);
COMMENT ON TABLE bns_automated_content_flag IS 'Append-only automated screening evidence for a post revision.';
COMMENT ON COLUMN bns_automated_content_flag.automated_flag_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_automated_content_flag.post_revision_id IS 'Screened revision.';
COMMENT ON COLUMN bns_automated_content_flag.detector_code IS 'Detector.';
COMMENT ON COLUMN bns_automated_content_flag.detector_version IS 'Detector version.';
COMMENT ON COLUMN bns_automated_content_flag.reason_code IS 'Reason.';
COMMENT ON COLUMN bns_automated_content_flag.score IS 'Detector score 0–1.';
COMMENT ON COLUMN bns_automated_content_flag.evidence_redacted IS 'Redacted evidence (validated JSON).';
COMMENT ON COLUMN bns_automated_content_flag.detected_at IS 'Detection time.';
COMMENT ON COLUMN bns_automated_content_flag.created_at IS 'UTC creation timestamp.';

-- ───────── Research ─────────
CREATE TABLE bns_research_document (
  document_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  title VARCHAR2(200) NOT NULL,
  publisher VARCHAR2(200) NOT NULL,
  canonical_url VARCHAR2(500),
  access_class VARCHAR2(24) NOT NULL,
  license_reference VARCHAR2(500) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  document_type VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_research_document PRIMARY KEY (document_id),
  CONSTRAINT ck_bns_research_document_access_class CHECK (access_class IN ('PUBLIC', 'ENTITLED', 'INTERNAL')),
  CONSTRAINT ck_bns_research_document_status CHECK (status IN ('DRAFT', 'APPROVED', 'WITHDRAWN')),
  CONSTRAINT ck_bns_research_document_document_type CHECK (document_type IN ('TRADING_IDEA', 'MARKET_BRIEF', 'COMPANY', 'SECTOR', 'DISCLOSURE', 'EDUCATION'))
);
COMMENT ON TABLE bns_research_document IS 'Research/disclosure identity and access policy.';
COMMENT ON COLUMN bns_research_document.document_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_research_document.title IS 'Document title.';
COMMENT ON COLUMN bns_research_document.publisher IS 'Publisher name.';
COMMENT ON COLUMN bns_research_document.canonical_url IS 'Source URL.';
COMMENT ON COLUMN bns_research_document.access_class IS 'PUBLIC / ENTITLED / INTERNAL.';
COMMENT ON COLUMN bns_research_document.license_reference IS 'Approved usage basis.';
COMMENT ON COLUMN bns_research_document.status IS 'DRAFT / APPROVED / WITHDRAWN.';
COMMENT ON COLUMN bns_research_document.document_type IS 'Research document type.';
COMMENT ON COLUMN bns_research_document.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_document_version (
  document_version_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_id NUMBER NOT NULL,
  version_no NUMBER(10) NOT NULL,
  published_at TIMESTAMP,
  reporting_period VARCHAR2(48),
  storage_key VARCHAR2(500) NOT NULL,
  sha256 VARCHAR2(64) NOT NULL,
  approved_by_user_id NUMBER,
  workflow_status VARCHAR2(20) NOT NULL,
  scheduled_publish_at TIMESTAMP,
  archived_at TIMESTAMP,
  stored_file_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_document_version PRIMARY KEY (document_version_id),
  CONSTRAINT uq_bns_document_version_stored_file_id UNIQUE (stored_file_id),
  CONSTRAINT uq_bns_document_version_document_id_version_no UNIQUE (document_id, version_no),
  CONSTRAINT fk_bns_document_version_document FOREIGN KEY (document_id) REFERENCES bns_research_document (document_id),
  CONSTRAINT fk_bns_document_version_approved_by_user FOREIGN KEY (approved_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_document_version_stored_file FOREIGN KEY (stored_file_id) REFERENCES bns_stored_file (stored_file_id),
  CONSTRAINT ck_bns_document_version_workflow_status CHECK (workflow_status IN ('DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'WITHDRAWN', 'ARCHIVED', 'SUPERSEDED')),
  CONSTRAINT ck_bns_document_version_published CHECK (workflow_status NOT IN ('PUBLISHED', 'SUPERSEDED') OR published_at IS NOT NULL)
);
COMMENT ON TABLE bns_document_version IS 'Immutable version of source material.';
COMMENT ON COLUMN bns_document_version.document_version_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_document_version.document_id IS 'Parent.';
COMMENT ON COLUMN bns_document_version.version_no IS 'Version number.';
COMMENT ON COLUMN bns_document_version.published_at IS 'Publication time; null until published.';
COMMENT ON COLUMN bns_document_version.reporting_period IS 'Financial period, if relevant.';
COMMENT ON COLUMN bns_document_version.storage_key IS 'Protected source object.';
COMMENT ON COLUMN bns_document_version.sha256 IS 'Source hash.';
COMMENT ON COLUMN bns_document_version.approved_by_user_id IS 'Internal reviewer.';
COMMENT ON COLUMN bns_document_version.workflow_status IS 'Projection of research_workflow_event.';
COMMENT ON COLUMN bns_document_version.scheduled_publish_at IS 'Planned publication time.';
COMMENT ON COLUMN bns_document_version.archived_at IS 'Archive time.';
COMMENT ON COLUMN bns_document_version.stored_file_id IS 'The uploaded PDF of this version (scan state, size, hash). Seed rows written before slice D2 have none.';
COMMENT ON COLUMN bns_document_version.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_document_chunk (
  chunk_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_version_id NUMBER NOT NULL,
  chunk_no NUMBER(10) NOT NULL,
  page_or_section VARCHAR2(500) NOT NULL,
  text_content VARCHAR2(4000) NOT NULL,
  embedding_model VARCHAR2(60),
  embedding_ref VARCHAR2(500),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_document_chunk PRIMARY KEY (chunk_id),
  CONSTRAINT uq_bns_document_chunk_document_version_id_chunk_no UNIQUE (document_version_id, chunk_no),
  CONSTRAINT fk_bns_document_chunk_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id)
);
COMMENT ON TABLE bns_document_chunk IS 'Retrievable passage with exact location and embedding metadata.';
COMMENT ON COLUMN bns_document_chunk.chunk_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_document_chunk.document_version_id IS 'Source version.';
COMMENT ON COLUMN bns_document_chunk.chunk_no IS 'Stable passage number.';
COMMENT ON COLUMN bns_document_chunk.page_or_section IS 'Human-readable source locator.';
COMMENT ON COLUMN bns_document_chunk.text_content IS 'Extracted passage.';
COMMENT ON COLUMN bns_document_chunk.embedding_model IS 'Model/version used.';
COMMENT ON COLUMN bns_document_chunk.embedding_ref IS 'Vector-store identifier or later pgvector column.';
COMMENT ON COLUMN bns_document_chunk.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_document_instrument (
  document_instrument_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_document_instrument PRIMARY KEY (document_instrument_id),
  CONSTRAINT uq_bns_document_instrument_document_id_instrument_id UNIQUE (document_id, instrument_id),
  CONSTRAINT fk_bns_document_instrument_document FOREIGN KEY (document_id) REFERENCES bns_research_document (document_id),
  CONSTRAINT fk_bns_document_instrument_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id)
);
COMMENT ON TABLE bns_document_instrument IS 'Securities covered by research.';
COMMENT ON COLUMN bns_document_instrument.document_instrument_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_document_instrument.document_id IS 'Research.';
COMMENT ON COLUMN bns_document_instrument.instrument_id IS 'Security.';
COMMENT ON COLUMN bns_document_instrument.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_research_access_grant (
  research_access_grant_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  document_id NUMBER NOT NULL,
  valid_from TIMESTAMP NOT NULL,
  valid_until TIMESTAMP,
  revoked_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_research_access_grant PRIMARY KEY (research_access_grant_id),
  CONSTRAINT fk_bns_research_access_grant_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_research_access_grant_document FOREIGN KEY (document_id) REFERENCES bns_research_document (document_id)
);
COMMENT ON TABLE bns_research_access_grant IS 'Explicit entitlement for restricted customer research.';
COMMENT ON COLUMN bns_research_access_grant.research_access_grant_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_research_access_grant.user_id IS 'Recipient.';
COMMENT ON COLUMN bns_research_access_grant.document_id IS 'Authorized document.';
COMMENT ON COLUMN bns_research_access_grant.valid_from IS 'Access start.';
COMMENT ON COLUMN bns_research_access_grant.valid_until IS 'Access end.';
COMMENT ON COLUMN bns_research_access_grant.revoked_at IS 'Revocation.';
COMMENT ON COLUMN bns_research_access_grant.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_research_author (
  author_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER,
  display_name VARCHAR2(200) NOT NULL,
  organization VARCHAR2(200),
  author_type VARCHAR2(20) NOT NULL,
  credential_reference VARCHAR2(200),
  credential_verified_at TIMESTAMP,
  status VARCHAR2(8) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_research_author PRIMARY KEY (author_id),
  CONSTRAINT fk_bns_research_author_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_research_author_author_type CHECK (author_type IN ('INTERNAL_ANALYST', 'EXTERNAL_ANALYST', 'EDITORIAL')),
  CONSTRAINT ck_bns_research_author_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
);
COMMENT ON TABLE bns_research_author IS 'Internal or external research author.';
COMMENT ON COLUMN bns_research_author.author_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_research_author.user_id IS 'Internal user, if any.';
COMMENT ON COLUMN bns_research_author.display_name IS 'Displayed name.';
COMMENT ON COLUMN bns_research_author.organization IS 'Organization.';
COMMENT ON COLUMN bns_research_author.author_type IS 'Author type.';
COMMENT ON COLUMN bns_research_author.credential_reference IS 'Credential (e.g. licence) reference.';
COMMENT ON COLUMN bns_research_author.credential_verified_at IS 'Verification time; a displayed credential requires it.';
COMMENT ON COLUMN bns_research_author.status IS 'Status.';
COMMENT ON COLUMN bns_research_author.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_document_author (
  document_author_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_version_id NUMBER NOT NULL,
  author_id NUMBER NOT NULL,
  author_order NUMBER(10) NOT NULL,
  contribution_role VARCHAR2(10) NOT NULL,
  conflict_disclosure VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_document_author PRIMARY KEY (document_author_id),
  CONSTRAINT uq_bns_document_author_document_version_id_author_id UNIQUE (document_version_id, author_id),
  CONSTRAINT uq_bns_document_author_document_version_id_author_order UNIQUE (document_version_id, author_order),
  CONSTRAINT fk_bns_document_author_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT fk_bns_document_author_author FOREIGN KEY (author_id) REFERENCES bns_research_author (author_id),
  CONSTRAINT ck_bns_document_author_contribution_role CHECK (contribution_role IN ('LEAD', 'CO_AUTHOR', 'REVIEWER'))
);
COMMENT ON TABLE bns_document_author IS 'Author credit and conflict disclosure for one document version.';
COMMENT ON COLUMN bns_document_author.document_author_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_document_author.document_version_id IS 'Version.';
COMMENT ON COLUMN bns_document_author.author_id IS 'Author.';
COMMENT ON COLUMN bns_document_author.author_order IS 'Credit order.';
COMMENT ON COLUMN bns_document_author.contribution_role IS 'Role.';
COMMENT ON COLUMN bns_document_author.conflict_disclosure IS 'Disclosure applicable to this version.';
COMMENT ON COLUMN bns_document_author.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_research_workflow_event (
  research_workflow_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_version_id NUMBER NOT NULL,
  actor_user_id NUMBER NOT NULL,
  event_type VARCHAR2(20) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  reason VARCHAR2(400),
  supersedes_version_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_research_workflow_event PRIMARY KEY (research_workflow_event_id),
  CONSTRAINT fk_bns_research_workflow_event_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT fk_bns_research_workflow_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_research_workflow_event_supersedes_version FOREIGN KEY (supersedes_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT ck_bns_research_workflow_event_event_type CHECK (event_type IN ('DRAFT_CREATED', 'SUBMITTED', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'WITHDRAWN', 'ARCHIVED', 'SUPERSEDED')),
  CONSTRAINT ck_bns_research_workflow_event_not_self CHECK (supersedes_version_id IS NULL OR supersedes_version_id <> document_version_id)
);
COMMENT ON TABLE bns_research_workflow_event IS 'Append-only research review and publication event.';
COMMENT ON COLUMN bns_research_workflow_event.research_workflow_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_research_workflow_event.document_version_id IS 'Version.';
COMMENT ON COLUMN bns_research_workflow_event.actor_user_id IS 'Actor.';
COMMENT ON COLUMN bns_research_workflow_event.event_type IS 'Event.';
COMMENT ON COLUMN bns_research_workflow_event.occurred_at IS 'Event time.';
COMMENT ON COLUMN bns_research_workflow_event.reason IS 'Reason or correction note.';
COMMENT ON COLUMN bns_research_workflow_event.supersedes_version_id IS 'Version this correction replaces.';
COMMENT ON COLUMN bns_research_workflow_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_trading_idea (
  trading_idea_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  document_version_id NUMBER NOT NULL,
  instrument_id NUMBER NOT NULL,
  direction VARCHAR2(4) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  entry_low NUMBER(15,2),
  entry_high NUMBER(15,2),
  target_price NUMBER(15,2),
  stop_price NUMBER(15,2),
  valid_from TIMESTAMP NOT NULL,
  valid_until TIMESTAMP NOT NULL,
  investment_horizon VARCHAR2(200) NOT NULL,
  risk_statement VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_trading_idea PRIMARY KEY (trading_idea_id),
  CONSTRAINT uq_bns_trading_idea_document_version_id_instrument_id UNIQUE (document_version_id, instrument_id),
  CONSTRAINT fk_bns_trading_idea_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT fk_bns_trading_idea_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT ck_bns_trading_idea_direction CHECK (direction IN ('BUY', 'SELL')),
  CONSTRAINT ck_bns_trading_idea_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_trading_idea_valid CHECK (valid_until > valid_from),
  CONSTRAINT ck_bns_trading_idea_entry CHECK (entry_low IS NULL OR entry_high IS NULL OR entry_low <= entry_high),
  CONSTRAINT ck_bns_trading_idea_buy CHECK (direction <> 'BUY' OR ((stop_price IS NULL OR entry_low IS NULL OR stop_price < entry_low) AND (target_price IS NULL OR entry_high IS NULL OR target_price > entry_high))),
  CONSTRAINT ck_bns_trading_idea_sell CHECK (direction <> 'SELL' OR ((stop_price IS NULL OR entry_high IS NULL OR stop_price > entry_high) AND (target_price IS NULL OR entry_low IS NULL OR target_price < entry_low)))
);
COMMENT ON TABLE bns_trading_idea IS 'Structured trading idea inside a research version.';
COMMENT ON COLUMN bns_trading_idea.trading_idea_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_trading_idea.document_version_id IS 'Research version.';
COMMENT ON COLUMN bns_trading_idea.instrument_id IS 'Instrument.';
COMMENT ON COLUMN bns_trading_idea.direction IS 'Direction.';
COMMENT ON COLUMN bns_trading_idea.currency IS 'Currency.';
COMMENT ON COLUMN bns_trading_idea.entry_low IS 'Entry range low.';
COMMENT ON COLUMN bns_trading_idea.entry_high IS 'Entry range high.';
COMMENT ON COLUMN bns_trading_idea.target_price IS 'Target.';
COMMENT ON COLUMN bns_trading_idea.stop_price IS 'Stop.';
COMMENT ON COLUMN bns_trading_idea.valid_from IS 'Validity start.';
COMMENT ON COLUMN bns_trading_idea.valid_until IS 'Validity end.';
COMMENT ON COLUMN bns_trading_idea.investment_horizon IS 'Horizon.';
COMMENT ON COLUMN bns_trading_idea.risk_statement IS 'Risks.';
COMMENT ON COLUMN bns_trading_idea.created_at IS 'UTC creation timestamp.';

-- ───────── AI conversation & provenance ─────────
CREATE TABLE bns_ai_conversation (
  conversation_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  account_id NUMBER,
  title VARCHAR2(200) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  instrument_id NUMBER,
  post_revision_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_conversation PRIMARY KEY (conversation_id),
  CONSTRAINT fk_bns_ai_conversation_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_ai_conversation_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_ai_conversation_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_ai_conversation_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT ck_bns_ai_conversation_status CHECK (status IN ('ACTIVE', 'ARCHIVED'))
);
COMMENT ON TABLE bns_ai_conversation IS 'Private user-owned discussion.';
COMMENT ON COLUMN bns_ai_conversation.conversation_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_conversation.user_id IS 'Owner.';
COMMENT ON COLUMN bns_ai_conversation.account_id IS 'Optional portfolio context.';
COMMENT ON COLUMN bns_ai_conversation.title IS 'Conversation label.';
COMMENT ON COLUMN bns_ai_conversation.status IS 'ACTIVE / ARCHIVED.';
COMMENT ON COLUMN bns_ai_conversation.instrument_id IS 'Contextual default: stock being discussed. Not an authorization.';
COMMENT ON COLUMN bns_ai_conversation.post_revision_id IS 'Contextual default: post being explained.';
COMMENT ON COLUMN bns_ai_conversation.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_message (
  message_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  conversation_id NUMBER NOT NULL,
  sequence_no NUMBER(10) NOT NULL,
  role VARCHAR2(16) NOT NULL,
  body VARCHAR2(4000) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_message PRIMARY KEY (message_id),
  CONSTRAINT uq_bns_ai_message_conversation_id_sequence_no UNIQUE (conversation_id, sequence_no),
  CONSTRAINT fk_bns_ai_message_conversation FOREIGN KEY (conversation_id) REFERENCES bns_ai_conversation (conversation_id),
  CONSTRAINT ck_bns_ai_message_role CHECK (role IN ('USER', 'ASSISTANT')),
  CONSTRAINT ck_bns_ai_message_status CHECK (status IN ('PENDING', 'COMPLETE', 'FAILED'))
);
COMMENT ON TABLE bns_ai_message IS 'User or assistant message, including pending and failed responses.';
COMMENT ON COLUMN bns_ai_message.message_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_message.conversation_id IS 'Thread.';
COMMENT ON COLUMN bns_ai_message.sequence_no IS 'Conversation order.';
COMMENT ON COLUMN bns_ai_message.role IS 'USER / ASSISTANT.';
COMMENT ON COLUMN bns_ai_message.body IS 'Redacted customer-visible text.';
COMMENT ON COLUMN bns_ai_message.status IS 'PENDING / COMPLETE / FAILED.';
COMMENT ON COLUMN bns_ai_message.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_model_release (
  model_release_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  provider VARCHAR2(200) NOT NULL,
  model_identifier VARCHAR2(200) NOT NULL,
  prompt_policy_version VARCHAR2(60) NOT NULL,
  evaluation_reference VARCHAR2(60) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_model_release PRIMARY KEY (model_release_id),
  CONSTRAINT uq_bns_ai_model_release_provider_model_identifier_prompt_policy_version UNIQUE (provider, model_identifier, prompt_policy_version),
  CONSTRAINT ck_bns_ai_model_release_status CHECK (status IN ('APPROVED', 'DISABLED'))
);
COMMENT ON TABLE bns_ai_model_release IS 'Approved model and policy configuration.';
COMMENT ON COLUMN bns_ai_model_release.model_release_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_model_release.provider IS 'Approved provider or local runtime.';
COMMENT ON COLUMN bns_ai_model_release.model_identifier IS 'Exact deployed model/version.';
COMMENT ON COLUMN bns_ai_model_release.prompt_policy_version IS 'System policy/template version.';
COMMENT ON COLUMN bns_ai_model_release.evaluation_reference IS 'Evaluation evidence.';
COMMENT ON COLUMN bns_ai_model_release.status IS 'APPROVED / DISABLED.';
COMMENT ON COLUMN bns_ai_model_release.created_at IS 'UTC creation timestamp.';

-- ───────── AI governance ─────────
CREATE TABLE bns_ai_capability (
  capability_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(40) NOT NULL,
  description VARCHAR2(400) NOT NULL,
  risk_tier VARCHAR2(8) NOT NULL,
  default_enabled NUMBER(1) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_capability PRIMARY KEY (capability_id),
  CONSTRAINT uq_bns_ai_capability_code UNIQUE (code),
  CONSTRAINT ck_bns_ai_capability_code CHECK (code IN ('EDUCATION', 'DOCUMENT_SUMMARY', 'COMPANY_COMPARISON', 'PORTFOLIO_EXPLANATION', 'COMMUNITY_POST_EXPLANATION')),
  CONSTRAINT ck_bns_ai_capability_risk_tier CHECK (risk_tier IN ('LOW', 'MEDIUM', 'HIGH')),
  CONSTRAINT ck_bns_ai_capability_default_enabled CHECK (default_enabled IN (0, 1))
);
COMMENT ON TABLE bns_ai_capability IS 'AI capability that can be enabled or disabled.';
COMMENT ON COLUMN bns_ai_capability.capability_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_capability.code IS 'Capability code.';
COMMENT ON COLUMN bns_ai_capability.description IS 'What it does.';
COMMENT ON COLUMN bns_ai_capability.risk_tier IS 'Risk tier.';
COMMENT ON COLUMN bns_ai_capability.default_enabled IS 'Default state.';
COMMENT ON COLUMN bns_ai_capability.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_capability_event (
  ai_capability_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  capability_id NUMBER NOT NULL,
  environment VARCHAR2(12) NOT NULL,
  action VARCHAR2(8) NOT NULL,
  effective_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP,
  actor_user_id NUMBER NOT NULL,
  reason VARCHAR2(400) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_capability_event PRIMARY KEY (ai_capability_event_id),
  CONSTRAINT fk_bns_ai_capability_event_capability FOREIGN KEY (capability_id) REFERENCES bns_ai_capability (capability_id),
  CONSTRAINT fk_bns_ai_capability_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_ai_capability_event_environment CHECK (environment IN ('DEV', 'TEST', 'PAPER_PROD')),
  CONSTRAINT ck_bns_ai_capability_event_action CHECK (action IN ('ENABLE', 'DISABLE')),
  CONSTRAINT ck_bns_ai_capability_event_time CHECK (expires_at IS NULL OR expires_at > effective_at)
);
COMMENT ON TABLE bns_ai_capability_event IS 'Append-only enable/disable history of an AI capability.';
COMMENT ON COLUMN bns_ai_capability_event.ai_capability_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_capability_event.capability_id IS 'Capability.';
COMMENT ON COLUMN bns_ai_capability_event.environment IS 'Environment.';
COMMENT ON COLUMN bns_ai_capability_event.action IS 'Action.';
COMMENT ON COLUMN bns_ai_capability_event.effective_at IS 'Effective time.';
COMMENT ON COLUMN bns_ai_capability_event.expires_at IS 'Optional expiry.';
COMMENT ON COLUMN bns_ai_capability_event.actor_user_id IS 'Operator.';
COMMENT ON COLUMN bns_ai_capability_event.reason IS 'Reason.';
COMMENT ON COLUMN bns_ai_capability_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_evaluation_run (
  evaluation_run_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  model_release_id NUMBER NOT NULL,
  capability_id NUMBER NOT NULL,
  dataset_uri VARCHAR2(500) NOT NULL,
  dataset_sha256 VARCHAR2(64) NOT NULL,
  evaluator_version VARCHAR2(30) NOT NULL,
  thresholds VARCHAR2(4000) NOT NULL,
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  status VARCHAR2(8) NOT NULL,
  summary_metrics VARCHAR2(4000),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_evaluation_run PRIMARY KEY (evaluation_run_id),
  CONSTRAINT fk_bns_ai_evaluation_run_model_release FOREIGN KEY (model_release_id) REFERENCES bns_ai_model_release (model_release_id),
  CONSTRAINT fk_bns_ai_evaluation_run_capability FOREIGN KEY (capability_id) REFERENCES bns_ai_capability (capability_id),
  CONSTRAINT ck_bns_ai_evaluation_run_thresholds_json CHECK (thresholds IS JSON),
  CONSTRAINT ck_bns_ai_evaluation_run_status CHECK (status IN ('RUNNING', 'PASSED', 'FAILED', 'ABORTED')),
  CONSTRAINT ck_bns_ai_evaluation_run_summary_metrics_json CHECK (summary_metrics IS JSON),
  CONSTRAINT ck_bns_ai_evaluation_run_done CHECK (status = 'RUNNING' OR (completed_at IS NOT NULL AND summary_metrics IS NOT NULL))
);
COMMENT ON TABLE bns_ai_evaluation_run IS 'Frozen evaluation of a model release for one capability.';
COMMENT ON COLUMN bns_ai_evaluation_run.evaluation_run_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_evaluation_run.model_release_id IS 'Release evaluated.';
COMMENT ON COLUMN bns_ai_evaluation_run.capability_id IS 'Capability.';
COMMENT ON COLUMN bns_ai_evaluation_run.dataset_uri IS 'Frozen evaluation dataset.';
COMMENT ON COLUMN bns_ai_evaluation_run.dataset_sha256 IS 'Dataset digest.';
COMMENT ON COLUMN bns_ai_evaluation_run.evaluator_version IS 'Evaluator version.';
COMMENT ON COLUMN bns_ai_evaluation_run.thresholds IS 'Pass criteria (validated JSON).';
COMMENT ON COLUMN bns_ai_evaluation_run.started_at IS 'Start.';
COMMENT ON COLUMN bns_ai_evaluation_run.completed_at IS 'Completion.';
COMMENT ON COLUMN bns_ai_evaluation_run.status IS 'Result.';
COMMENT ON COLUMN bns_ai_evaluation_run.summary_metrics IS 'Summary metrics (validated JSON).';
COMMENT ON COLUMN bns_ai_evaluation_run.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_evaluation_result (
  ai_evaluation_result_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  evaluation_run_id NUMBER NOT NULL,
  test_case_key VARCHAR2(120) NOT NULL,
  metric_code VARCHAR2(40) NOT NULL,
  score NUMBER(7,4),
  passed NUMBER(1) NOT NULL,
  failure_reason VARCHAR2(400),
  evidence_reference VARCHAR2(500),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_evaluation_result PRIMARY KEY (ai_evaluation_result_id),
  CONSTRAINT uq_bns_ai_evaluation_result_evaluation_run_id_test_case_key_metric_code UNIQUE (evaluation_run_id, test_case_key, metric_code),
  CONSTRAINT fk_bns_ai_evaluation_result_evaluation_run FOREIGN KEY (evaluation_run_id) REFERENCES bns_ai_evaluation_run (evaluation_run_id),
  CONSTRAINT ck_bns_ai_evaluation_result_passed CHECK (passed IN (0, 1))
);
COMMENT ON TABLE bns_ai_evaluation_result IS 'One metric result for one evaluation test case.';
COMMENT ON COLUMN bns_ai_evaluation_result.ai_evaluation_result_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_evaluation_result.evaluation_run_id IS 'Run.';
COMMENT ON COLUMN bns_ai_evaluation_result.test_case_key IS 'Test case.';
COMMENT ON COLUMN bns_ai_evaluation_result.metric_code IS 'Metric.';
COMMENT ON COLUMN bns_ai_evaluation_result.score IS 'Score.';
COMMENT ON COLUMN bns_ai_evaluation_result.passed IS '1 when passed.';
COMMENT ON COLUMN bns_ai_evaluation_result.failure_reason IS 'Failure reason.';
COMMENT ON COLUMN bns_ai_evaluation_result.evidence_reference IS 'Protected evidence.';
COMMENT ON COLUMN bns_ai_evaluation_result.created_at IS 'UTC creation timestamp.';

-- ───────── Notifications & support ─────────
CREATE TABLE bns_notification_type (
  notification_type_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(40) NOT NULL,
  category VARCHAR2(12) NOT NULL,
  delivery_requirement VARCHAR2(16) NOT NULL,
  required_consent_purpose VARCHAR2(48),
  allowed_channels VARCHAR2(4000) NOT NULL,
  policy_version VARCHAR2(30) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_notification_type PRIMARY KEY (notification_type_id),
  CONSTRAINT uq_bns_notification_type_code UNIQUE (code),
  CONSTRAINT ck_bns_notification_type_category CHECK (category IN ('ACCOUNT', 'ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SECURITY', 'SUPPORT', 'MARKETING')),
  CONSTRAINT ck_bns_notification_type_delivery_requirement CHECK (delivery_requirement IN ('REQUIRED_SERVICE', 'OPTIONAL')),
  CONSTRAINT ck_bns_notification_type_required_consent_purpose CHECK (required_consent_purpose IN ('PORTFOLIO_AI', 'ACCOUNT_LINK', 'OPTIONAL_ANALYTICS', 'WONDR_IDENTITY_SHARE', 'WONDR_PORTFOLIO_DISPLAY', 'TERMS_ACCEPTANCE', 'MARKETING_COMMUNICATIONS')),
  CONSTRAINT ck_bns_notification_type_allowed_channels_json CHECK (allowed_channels IS JSON),
  CONSTRAINT ck_bns_notification_type_marketing CHECK (category <> 'MARKETING' OR (delivery_requirement = 'OPTIONAL' AND required_consent_purpose = 'MARKETING_COMMUNICATIONS'))
);
COMMENT ON TABLE bns_notification_type IS 'Notification event type with category and delivery rules.';
COMMENT ON COLUMN bns_notification_type.notification_type_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_notification_type.code IS 'Stable event type, e.g. ORDER_FILLED.';
COMMENT ON COLUMN bns_notification_type.category IS 'Category.';
COMMENT ON COLUMN bns_notification_type.delivery_requirement IS 'Delivery requirement.';
COMMENT ON COLUMN bns_notification_type.required_consent_purpose IS 'Permission needed for optional delivery.';
COMMENT ON COLUMN bns_notification_type.allowed_channels IS 'Approved channels (validated JSON).';
COMMENT ON COLUMN bns_notification_type.policy_version IS 'Delivery rule version.';
COMMENT ON COLUMN bns_notification_type.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_notification_preference (
  notification_preference_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  category VARCHAR2(32) NOT NULL,
  channel VARCHAR2(16) NOT NULL,
  enabled NUMBER(1) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_notification_preference PRIMARY KEY (notification_preference_id),
  CONSTRAINT uq_bns_notification_preference_user_id_category_channel UNIQUE (user_id, category, channel),
  CONSTRAINT fk_bns_notification_preference_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_notification_preference_category CHECK (category IN ('ACCOUNT', 'ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SECURITY', 'SUPPORT', 'MARKETING')),
  CONSTRAINT ck_bns_notification_preference_channel CHECK (channel IN ('IN_APP', 'PUSH', 'EMAIL')),
  CONSTRAINT ck_bns_notification_preference_enabled CHECK (enabled IN (0, 1))
);
COMMENT ON TABLE bns_notification_preference IS 'Customer preferences by category and channel.';
COMMENT ON COLUMN bns_notification_preference.notification_preference_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_notification_preference.user_id IS 'Recipient.';
COMMENT ON COLUMN bns_notification_preference.category IS 'ACCOUNT / ORDER / CASH / COMMUNITY / RESEARCH / SECURITY / SUPPORT / MARKETING.';
COMMENT ON COLUMN bns_notification_preference.channel IS 'IN_APP / PUSH / EMAIL.';
COMMENT ON COLUMN bns_notification_preference.enabled IS 'Preference value.';
COMMENT ON COLUMN bns_notification_preference.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_notification (
  notification_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  dedupe_key VARCHAR2(120) NOT NULL,
  title VARCHAR2(200) NOT NULL,
  body VARCHAR2(4000) NOT NULL,
  deep_link VARCHAR2(500),
  read_at TIMESTAMP,
  notification_type_id NUMBER NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_notification PRIMARY KEY (notification_id),
  CONSTRAINT uq_bns_notification_user_id_dedupe_key UNIQUE (user_id, dedupe_key),
  CONSTRAINT fk_bns_notification_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_notification_notification_type FOREIGN KEY (notification_type_id) REFERENCES bns_notification_type (notification_type_id)
);
COMMENT ON TABLE bns_notification IS 'Recipient-scoped message and read state.';
COMMENT ON COLUMN bns_notification.notification_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_notification.user_id IS 'Recipient.';
COMMENT ON COLUMN bns_notification.dedupe_key IS 'Business event recipient key.';
COMMENT ON COLUMN bns_notification.title IS 'Safe message title.';
COMMENT ON COLUMN bns_notification.body IS 'Minimal message content.';
COMMENT ON COLUMN bns_notification.deep_link IS 'Allowlisted internal route.';
COMMENT ON COLUMN bns_notification.read_at IS 'Customer read time.';
COMMENT ON COLUMN bns_notification.notification_type_id IS 'Event type; carries category and delivery rules.';
COMMENT ON COLUMN bns_notification.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_notification_delivery (
  notification_delivery_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  notification_id NUMBER NOT NULL,
  channel VARCHAR2(16) NOT NULL,
  attempt_no NUMBER(10) NOT NULL,
  provider_message_id VARCHAR2(120),
  status VARCHAR2(16) NOT NULL,
  sent_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_notification_delivery PRIMARY KEY (notification_delivery_id),
  CONSTRAINT uq_bns_notification_delivery_notification_id_channel_attempt_no UNIQUE (notification_id, channel, attempt_no),
  CONSTRAINT fk_bns_notification_delivery_notification FOREIGN KEY (notification_id) REFERENCES bns_notification (notification_id),
  CONSTRAINT ck_bns_notification_delivery_channel CHECK (channel IN ('PUSH', 'EMAIL')),
  CONSTRAINT ck_bns_notification_delivery_status CHECK (status IN ('QUEUED', 'SENT', 'FAILED'))
);
COMMENT ON TABLE bns_notification_delivery IS 'Channel-specific send attempt history.';
COMMENT ON COLUMN bns_notification_delivery.notification_delivery_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_notification_delivery.notification_id IS 'Message.';
COMMENT ON COLUMN bns_notification_delivery.channel IS 'PUSH / EMAIL.';
COMMENT ON COLUMN bns_notification_delivery.attempt_no IS 'Retry number.';
COMMENT ON COLUMN bns_notification_delivery.provider_message_id IS 'External delivery ID.';
COMMENT ON COLUMN bns_notification_delivery.status IS 'QUEUED / SENT / FAILED.';
COMMENT ON COLUMN bns_notification_delivery.sent_at IS 'Send time.';
COMMENT ON COLUMN bns_notification_delivery.created_at IS 'UTC creation timestamp.';

-- ───────── Operations & audit ─────────
CREATE TABLE bns_audit_event (
  audit_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  actor_user_id NUMBER,
  action VARCHAR2(64) NOT NULL,
  resource_type VARCHAR2(120) NOT NULL,
  resource_key VARCHAR2(120) NOT NULL,
  correlation_id VARCHAR2(120) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  metadata_redacted VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_audit_event PRIMARY KEY (audit_event_id),
  CONSTRAINT fk_bns_audit_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_audit_event_metadata_redacted_json CHECK (metadata_redacted IS JSON)
);
COMMENT ON TABLE bns_audit_event IS 'Append-only security/administrative audit facts.';
COMMENT ON COLUMN bns_audit_event.audit_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_audit_event.actor_user_id IS 'Null for system actor.';
COMMENT ON COLUMN bns_audit_event.action IS 'Recorded operation.';
COMMENT ON COLUMN bns_audit_event.resource_type IS 'Audit descriptor, deliberately not a relational FK.';
COMMENT ON COLUMN bns_audit_event.resource_key IS 'Stable opaque resource reference.';
COMMENT ON COLUMN bns_audit_event.correlation_id IS 'Request/event trace identifier.';
COMMENT ON COLUMN bns_audit_event.occurred_at IS 'Event time.';
COMMENT ON COLUMN bns_audit_event.metadata_redacted IS 'Minimal evidence; exclude secrets.';
COMMENT ON COLUMN bns_audit_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_outbox_event (
  outbox_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  aggregate_type VARCHAR2(120) NOT NULL,
  aggregate_key VARCHAR2(120) NOT NULL,
  event_type VARCHAR2(120) NOT NULL,
  dedupe_key VARCHAR2(120) NOT NULL,
  payload VARCHAR2(4000) NOT NULL,
  available_at TIMESTAMP NOT NULL,
  published_at TIMESTAMP,
  attempt_count NUMBER(10) NOT NULL,
  status VARCHAR2(12) DEFAULT 'PENDING' NOT NULL,
  payload_version NUMBER(10) DEFAULT 1 NOT NULL,
  claimed_by VARCHAR2(120),
  claim_version NUMBER(19) DEFAULT 0 NOT NULL,
  lease_expires_at TIMESTAMP,
  last_attempt_at TIMESTAMP,
  last_error_code VARCHAR2(40),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_outbox_event PRIMARY KEY (outbox_event_id),
  CONSTRAINT uq_bns_outbox_event_dedupe_key UNIQUE (dedupe_key),
  CONSTRAINT ck_bns_outbox_event_payload_json CHECK (payload IS JSON),
  CONSTRAINT ck_bns_outbox_event_status CHECK (status IN ('PENDING', 'PROCESSING', 'RETRY', 'PUBLISHED', 'DEAD')),
  CONSTRAINT ck_bns_outbox_event_claim CHECK ((status = 'PROCESSING' AND claimed_by IS NOT NULL AND lease_expires_at IS NOT NULL) OR (status <> 'PROCESSING' AND claimed_by IS NULL AND lease_expires_at IS NULL)),
  CONSTRAINT ck_bns_outbox_event_published CHECK ((status = 'PUBLISHED' AND published_at IS NOT NULL) OR (status <> 'PUBLISHED' AND published_at IS NULL)),
  CONSTRAINT ck_bns_outbox_event_attempts CHECK (attempt_count >= 0)
);
COMMENT ON TABLE bns_outbox_event IS 'Transactional event outbox for reliable async processing.';
COMMENT ON COLUMN bns_outbox_event.outbox_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_outbox_event.aggregate_type IS 'Source entity type descriptor.';
COMMENT ON COLUMN bns_outbox_event.aggregate_key IS 'Source entity key descriptor.';
COMMENT ON COLUMN bns_outbox_event.event_type IS 'Domain event name.';
COMMENT ON COLUMN bns_outbox_event.dedupe_key IS 'Stable published business event key.';
COMMENT ON COLUMN bns_outbox_event.payload IS 'Minimal event payload.';
COMMENT ON COLUMN bns_outbox_event.available_at IS 'Earliest processing time.';
COMMENT ON COLUMN bns_outbox_event.published_at IS 'Successful handoff.';
COMMENT ON COLUMN bns_outbox_event.attempt_count IS 'Delivery attempts.';
COMMENT ON COLUMN bns_outbox_event.status IS 'PENDING = waiting; PROCESSING = claimed by a worker; RETRY = failed, tried again from available_at; PUBLISHED = handled; DEAD = retries exhausted, needs an operator.';
COMMENT ON COLUMN bns_outbox_event.payload_version IS 'Schema version of payload.';
COMMENT ON COLUMN bns_outbox_event.claimed_by IS 'Worker instance that holds the current claim.';
COMMENT ON COLUMN bns_outbox_event.claim_version IS 'Fencing counter, increased on every claim; completing the event must match it.';
COMMENT ON COLUMN bns_outbox_event.lease_expires_at IS 'End of the claim; after it another worker may take the event.';
COMMENT ON COLUMN bns_outbox_event.last_attempt_at IS 'Time of the latest processing attempt.';
COMMENT ON COLUMN bns_outbox_event.last_error_code IS 'Safe error category of the latest failure (never a provider response body).';
COMMENT ON COLUMN bns_outbox_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_api_idempotency (
  api_idempotency_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  operation_code VARCHAR2(24) NOT NULL,
  idempotency_key VARCHAR2(120) NOT NULL,
  request_hash VARCHAR2(64) NOT NULL,
  account_id NUMBER,
  paper_run_id NUMBER,
  outcome VARCHAR2(12) NOT NULL,
  http_status NUMBER(3) NOT NULL,
  response_body VARCHAR2(4000) NOT NULL,
  resource_type VARCHAR2(40),
  resource_key VARCHAR2(120),
  completed_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_api_idempotency PRIMARY KEY (api_idempotency_id),
  CONSTRAINT uq_bns_api_idempotency_user_id_operation_code_idempotency_key UNIQUE (user_id, operation_code, idempotency_key),
  CONSTRAINT fk_bns_api_idempotency_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_api_idempotency_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_api_idempotency_paper_run FOREIGN KEY (paper_run_id) REFERENCES bns_paper_run (paper_run_id),
  CONSTRAINT ck_bns_api_idempotency_operation_code CHECK (operation_code IN ('PLACE_ORDER', 'CANCEL_ORDER', 'TOP_UP', 'WITHDRAW', 'RESET_RUN', 'OPEN_ACCOUNT')),
  CONSTRAINT ck_bns_api_idempotency_request_hash CHECK (LENGTH(request_hash) = 64),
  CONSTRAINT ck_bns_api_idempotency_outcome CHECK (outcome IN ('COMPLETED', 'REJECTED')),
  CONSTRAINT ck_bns_api_idempotency_http_status CHECK (http_status BETWEEN 200 AND 599),
  CONSTRAINT ck_bns_api_idempotency_response_body_json CHECK (response_body IS JSON),
  CONSTRAINT ck_bns_api_idempotency_status_match CHECK ((outcome = 'COMPLETED' AND http_status < 400) OR (outcome = 'REJECTED' AND http_status >= 400))
);
COMMENT ON TABLE bns_api_idempotency IS 'Stored outcome of one financial API request, so a retry with the same Idempotency-Key replays the result instead of repeating the action.';
COMMENT ON COLUMN bns_api_idempotency.api_idempotency_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_api_idempotency.user_id IS 'Authenticated user who sent the request.';
COMMENT ON COLUMN bns_api_idempotency.operation_code IS 'Kind of request.';
COMMENT ON COLUMN bns_api_idempotency.idempotency_key IS 'Client-generated UUID from the Idempotency-Key header; reused only when retrying the same intent.';
COMMENT ON COLUMN bns_api_idempotency.request_hash IS 'SHA-256 (hex) of the canonical request: API version, route, account, run and normalised body.';
COMMENT ON COLUMN bns_api_idempotency.account_id IS 'Account the request acted on.';
COMMENT ON COLUMN bns_api_idempotency.paper_run_id IS 'Simulation run the request acted on.';
COMMENT ON COLUMN bns_api_idempotency.outcome IS 'COMPLETED = the action committed; REJECTED = a known business rejection (for example INSUFFICIENT_BUYING_POWER).';
COMMENT ON COLUMN bns_api_idempotency.http_status IS 'HTTP status returned the first time.';
COMMENT ON COLUMN bns_api_idempotency.response_body IS 'Sanitised response returned the first time (validated JSON).';
COMMENT ON COLUMN bns_api_idempotency.resource_type IS 'Kind of record created or changed (for example trade_order).';
COMMENT ON COLUMN bns_api_idempotency.resource_key IS 'Key of that record (for example the client order key).';
COMMENT ON COLUMN bns_api_idempotency.completed_at IS 'When the outcome was committed.';
COMMENT ON COLUMN bns_api_idempotency.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_incident (
  incident_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  incident_number VARCHAR2(30) NOT NULL,
  severity VARCHAR2(4) NOT NULL,
  summary VARCHAR2(400) NOT NULL,
  service_code VARCHAR2(20) NOT NULL,
  environment VARCHAR2(12) NOT NULL,
  detected_at TIMESTAMP NOT NULL,
  owner_user_id NUMBER,
  status VARCHAR2(10) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_incident PRIMARY KEY (incident_id),
  CONSTRAINT uq_bns_incident_incident_number UNIQUE (incident_number),
  CONSTRAINT fk_bns_incident_owner_user FOREIGN KEY (owner_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_incident_severity CHECK (severity IN ('SEV1', 'SEV2', 'SEV3', 'SEV4')),
  CONSTRAINT ck_bns_incident_service_code CHECK (service_code IN ('ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA')),
  CONSTRAINT ck_bns_incident_environment CHECK (environment IN ('DEV', 'TEST', 'PAPER_PROD')),
  CONSTRAINT ck_bns_incident_status CHECK (status IN ('OPEN', 'MITIGATED', 'RESOLVED', 'CLOSED'))
);
COMMENT ON TABLE bns_incident IS 'Operational incident.';
COMMENT ON COLUMN bns_incident.incident_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_incident.incident_number IS 'Reference.';
COMMENT ON COLUMN bns_incident.severity IS 'Severity.';
COMMENT ON COLUMN bns_incident.summary IS 'Summary.';
COMMENT ON COLUMN bns_incident.service_code IS 'Primary affected service.';
COMMENT ON COLUMN bns_incident.environment IS 'Environment.';
COMMENT ON COLUMN bns_incident.detected_at IS 'Detection.';
COMMENT ON COLUMN bns_incident.owner_user_id IS 'Owner.';
COMMENT ON COLUMN bns_incident.status IS 'Projection of incident_event.';
COMMENT ON COLUMN bns_incident.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_incident_event (
  incident_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  incident_id NUMBER NOT NULL,
  event_type VARCHAR2(20) NOT NULL,
  actor_user_id NUMBER,
  actor_type VARCHAR2(8) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  detail_redacted VARCHAR2(1000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_incident_event PRIMARY KEY (incident_event_id),
  CONSTRAINT fk_bns_incident_event_incident FOREIGN KEY (incident_id) REFERENCES bns_incident (incident_id),
  CONSTRAINT fk_bns_incident_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_incident_event_event_type CHECK (event_type IN ('DETECTED', 'ACKNOWLEDGED', 'MITIGATION_STARTED', 'MITIGATED', 'RECOVERED', 'CLOSED', 'NOTE')),
  CONSTRAINT ck_bns_incident_event_actor_type CHECK (actor_type IN ('HUMAN', 'SYSTEM')),
  CONSTRAINT ck_bns_incident_event_actor CHECK (actor_type <> 'HUMAN' OR actor_user_id IS NOT NULL)
);
COMMENT ON TABLE bns_incident_event IS 'Append-only incident timeline entry.';
COMMENT ON COLUMN bns_incident_event.incident_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_incident_event.incident_id IS 'Incident.';
COMMENT ON COLUMN bns_incident_event.event_type IS 'Event.';
COMMENT ON COLUMN bns_incident_event.actor_user_id IS 'Actor.';
COMMENT ON COLUMN bns_incident_event.actor_type IS 'Actor kind.';
COMMENT ON COLUMN bns_incident_event.occurred_at IS 'Time.';
COMMENT ON COLUMN bns_incident_event.detail_redacted IS 'Redacted detail.';
COMMENT ON COLUMN bns_incident_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_analytics_bucket (
  analytics_bucket_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  event_name VARCHAR2(60) NOT NULL,
  event_schema_version NUMBER(10) NOT NULL,
  bucket_start TIMESTAMP NOT NULL,
  bucket_end TIMESTAMP NOT NULL,
  platform_class VARCHAR2(8) NOT NULL,
  consent_purpose_code VARCHAR2(48) NOT NULL,
  consent_policy_version NUMBER(10) NOT NULL,
  permission_check_result VARCHAR2(8) NOT NULL,
  event_count NUMBER(19) NOT NULL,
  aggregation_version VARCHAR2(30) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_analytics_bucket PRIMARY KEY (analytics_bucket_id),
  CONSTRAINT uq_bns_analytics_bucket_event_name_event_schema_version_bucket_start_platform_class_consent_policy_version UNIQUE (event_name, event_schema_version, bucket_start, platform_class, consent_policy_version),
  CONSTRAINT ck_bns_analytics_bucket_platform_class CHECK (platform_class IN ('ANDROID', 'IOS', 'WEB', 'ALL')),
  CONSTRAINT ck_bns_analytics_bucket_consent_purpose_code CHECK (consent_purpose_code IN ('OPTIONAL_ANALYTICS')),
  CONSTRAINT ck_bns_analytics_bucket_permission_check_result CHECK (permission_check_result IN ('ALLOWED')),
  CONSTRAINT ck_bns_analytics_bucket_event_count CHECK (event_count >= 10),
  CONSTRAINT ck_bns_analytics_bucket_time CHECK (bucket_end > bucket_start)
);
COMMENT ON TABLE bns_analytics_bucket IS 'Aggregate product-analytics count; no user, session or device identifiers.';
COMMENT ON COLUMN bns_analytics_bucket.analytics_bucket_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_analytics_bucket.event_name IS 'Allowlisted event.';
COMMENT ON COLUMN bns_analytics_bucket.event_schema_version IS 'Event definition version.';
COMMENT ON COLUMN bns_analytics_bucket.bucket_start IS 'Interval start.';
COMMENT ON COLUMN bns_analytics_bucket.bucket_end IS 'Interval end.';
COMMENT ON COLUMN bns_analytics_bucket.platform_class IS 'Broad platform group.';
COMMENT ON COLUMN bns_analytics_bucket.consent_purpose_code IS 'Permission evaluated.';
COMMENT ON COLUMN bns_analytics_bucket.consent_policy_version IS 'Policy version evaluated.';
COMMENT ON COLUMN bns_analytics_bucket.permission_check_result IS 'Only ALLOWED contributions are counted.';
COMMENT ON COLUMN bns_analytics_bucket.event_count IS 'Aggregated count (minimum-count suppression: buckets under 10 are not stored).';
COMMENT ON COLUMN bns_analytics_bucket.aggregation_version IS 'Aggregation and suppression rules.';
COMMENT ON COLUMN bns_analytics_bucket.created_at IS 'UTC creation timestamp.';

-- ───────── Integration (future) ─────────
CREATE TABLE bns_integration_provider (
  provider_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  code VARCHAR2(48) NOT NULL,
  provider_type VARCHAR2(16) NOT NULL,
  environment VARCHAR2(16) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  credential_secret_ref VARCHAR2(500),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_integration_provider PRIMARY KEY (provider_id),
  CONSTRAINT uq_bns_integration_provider_code_environment UNIQUE (code, environment),
  CONSTRAINT ck_bns_integration_provider_provider_type CHECK (provider_type IN ('BROKER', 'BANK')),
  CONSTRAINT ck_bns_integration_provider_environment CHECK (environment IN ('SANDBOX', 'LIVE')),
  CONSTRAINT ck_bns_integration_provider_status CHECK (status IN ('DISABLED', 'APPROVED'))
);
COMMENT ON TABLE bns_integration_provider IS 'Approved broker/bank connection metadata; does not itself grant access.';
COMMENT ON COLUMN bns_integration_provider.provider_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_integration_provider.code IS 'Provider code.';
COMMENT ON COLUMN bns_integration_provider.provider_type IS 'BROKER / BANK.';
COMMENT ON COLUMN bns_integration_provider.environment IS 'SANDBOX / LIVE.';
COMMENT ON COLUMN bns_integration_provider.status IS 'DISABLED / APPROVED.';
COMMENT ON COLUMN bns_integration_provider.credential_secret_ref IS 'Secret-manager reference only.';
COMMENT ON COLUMN bns_integration_provider.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_external_account_link (
  account_link_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  investment_account_id NUMBER,
  provider_id NUMBER NOT NULL,
  link_type VARCHAR2(16) NOT NULL,
  external_id_token VARCHAR2(120) NOT NULL,
  masked_label VARCHAR2(200) NOT NULL,
  consent_event_id NUMBER NOT NULL,
  status VARCHAR2(24) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_external_account_link PRIMARY KEY (account_link_id),
  CONSTRAINT uq_bns_external_account_link_provider_id_external_id_token UNIQUE (provider_id, external_id_token),
  CONSTRAINT fk_bns_external_account_link_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_external_account_link_investment_account FOREIGN KEY (investment_account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT fk_bns_external_account_link_provider FOREIGN KEY (provider_id) REFERENCES bns_integration_provider (provider_id),
  CONSTRAINT fk_bns_external_account_link_consent_event FOREIGN KEY (consent_event_id) REFERENCES bns_consent_event (consent_event_id),
  CONSTRAINT ck_bns_external_account_link_link_type CHECK (link_type IN ('BROKERAGE', 'RDN', 'BANK')),
  CONSTRAINT ck_bns_external_account_link_status CHECK (status IN ('PENDING', 'ACTIVE', 'REVOKED'))
);
COMMENT ON TABLE bns_external_account_link IS 'Authorized mapping to an external brokerage, RDN or bank account.';
COMMENT ON COLUMN bns_external_account_link.account_link_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_external_account_link.user_id IS 'Customer owner.';
COMMENT ON COLUMN bns_external_account_link.investment_account_id IS 'Required for brokerage/RDN link.';
COMMENT ON COLUMN bns_external_account_link.provider_id IS 'Approved provider.';
COMMENT ON COLUMN bns_external_account_link.link_type IS 'BROKERAGE / RDN / BANK.';
COMMENT ON COLUMN bns_external_account_link.external_id_token IS 'Tokenized external identifier.';
COMMENT ON COLUMN bns_external_account_link.masked_label IS 'Safe display value.';
COMMENT ON COLUMN bns_external_account_link.consent_event_id IS 'Account-link grant evidence.';
COMMENT ON COLUMN bns_external_account_link.status IS 'PENDING / ACTIVE / REVOKED.';
COMMENT ON COLUMN bns_external_account_link.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_external_order_map (
  external_order_map_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  order_id NUMBER NOT NULL,
  brokerage_link_id NUMBER NOT NULL,
  external_order_id VARCHAR2(120) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_external_order_map PRIMARY KEY (external_order_map_id),
  CONSTRAINT uq_bns_external_order_map_order_id UNIQUE (order_id),
  CONSTRAINT uq_bns_external_order_map_brokerage_link_id_external_order_id UNIQUE (brokerage_link_id, external_order_id),
  CONSTRAINT fk_bns_external_order_map_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_external_order_map_brokerage_link FOREIGN KEY (brokerage_link_id) REFERENCES bns_external_account_link (account_link_id)
);
COMMENT ON TABLE bns_external_order_map IS 'Maps locally recorded order intent to broker order identity.';
COMMENT ON COLUMN bns_external_order_map.external_order_map_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_external_order_map.order_id IS 'Application order.';
COMMENT ON COLUMN bns_external_order_map.brokerage_link_id IS 'Authorized BROKERAGE link.';
COMMENT ON COLUMN bns_external_order_map.external_order_id IS 'Broker identifier.';
COMMENT ON COLUMN bns_external_order_map.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_external_balance_snapshot (
  external_balance_snapshot_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  account_link_id NUMBER NOT NULL,
  as_of TIMESTAMP NOT NULL,
  received_at TIMESTAMP NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  cash_balance NUMBER(15,2),
  buying_power NUMBER(15,2),
  withdrawable NUMBER(15,2),
  source_event_key VARCHAR2(120) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_external_balance_snapshot PRIMARY KEY (external_balance_snapshot_id),
  CONSTRAINT uq_bns_external_balance_snapshot_account_link_id_source_event_key UNIQUE (account_link_id, source_event_key),
  CONSTRAINT fk_bns_external_balance_snapshot_account_link FOREIGN KEY (account_link_id) REFERENCES bns_external_account_link (account_link_id),
  CONSTRAINT ck_bns_external_balance_snapshot_currency CHECK (currency IN ('IDR'))
);
COMMENT ON TABLE bns_external_balance_snapshot IS 'Provider-reported RDN or brokerage balances; never a local bank ledger.';
COMMENT ON COLUMN bns_external_balance_snapshot.external_balance_snapshot_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_external_balance_snapshot.account_link_id IS 'Linked account.';
COMMENT ON COLUMN bns_external_balance_snapshot.as_of IS 'Provider balance time.';
COMMENT ON COLUMN bns_external_balance_snapshot.received_at IS 'Ingestion time.';
COMMENT ON COLUMN bns_external_balance_snapshot.currency IS 'Balance currency.';
COMMENT ON COLUMN bns_external_balance_snapshot.cash_balance IS 'Provider-reported cash.';
COMMENT ON COLUMN bns_external_balance_snapshot.buying_power IS 'Provider-reported buying power.';
COMMENT ON COLUMN bns_external_balance_snapshot.withdrawable IS 'Provider-reported withdrawable amount.';
COMMENT ON COLUMN bns_external_balance_snapshot.source_event_key IS 'Provider snapshot identity.';
COMMENT ON COLUMN bns_external_balance_snapshot.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_integration_inbox (
  integration_inbox_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  provider_id NUMBER NOT NULL,
  external_event_id VARCHAR2(120) NOT NULL,
  payload_hash VARCHAR2(64) NOT NULL,
  payload_redacted VARCHAR2(4000) NOT NULL,
  signature_verified NUMBER(1) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_integration_inbox PRIMARY KEY (integration_inbox_id),
  CONSTRAINT uq_bns_integration_inbox_provider_id_external_event_id UNIQUE (provider_id, external_event_id),
  CONSTRAINT fk_bns_integration_inbox_provider FOREIGN KEY (provider_id) REFERENCES bns_integration_provider (provider_id),
  CONSTRAINT ck_bns_integration_inbox_payload_redacted_json CHECK (payload_redacted IS JSON),
  CONSTRAINT ck_bns_integration_inbox_signature_verified CHECK (signature_verified IN (0, 1)),
  CONSTRAINT ck_bns_integration_inbox_status CHECK (status IN ('RECEIVED', 'APPLIED', 'FAILED'))
);
COMMENT ON TABLE bns_integration_inbox IS 'Durable, deduplicated external event receipt.';
COMMENT ON COLUMN bns_integration_inbox.integration_inbox_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_integration_inbox.provider_id IS 'Source.';
COMMENT ON COLUMN bns_integration_inbox.external_event_id IS 'Stable external event identifier.';
COMMENT ON COLUMN bns_integration_inbox.payload_hash IS 'Detect inconsistent duplicate payload.';
COMMENT ON COLUMN bns_integration_inbox.payload_redacted IS 'Protected minimal event data.';
COMMENT ON COLUMN bns_integration_inbox.signature_verified IS 'Ingress signature result.';
COMMENT ON COLUMN bns_integration_inbox.status IS 'RECEIVED / APPLIED / FAILED.';
COMMENT ON COLUMN bns_integration_inbox.processed_at IS 'Completion time.';
COMMENT ON COLUMN bns_integration_inbox.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_reconciliation_issue (
  reconciliation_issue_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  account_link_id NUMBER NOT NULL,
  order_id NUMBER,
  issue_type VARCHAR2(32) NOT NULL,
  expected_redacted VARCHAR2(4000) NOT NULL,
  observed_redacted VARCHAR2(4000) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  resolution_note VARCHAR2(4000),
  resolved_by_user_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_reconciliation_issue PRIMARY KEY (reconciliation_issue_id),
  CONSTRAINT fk_bns_reconciliation_issue_account_link FOREIGN KEY (account_link_id) REFERENCES bns_external_account_link (account_link_id),
  CONSTRAINT fk_bns_reconciliation_issue_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_reconciliation_issue_resolved_by_user FOREIGN KEY (resolved_by_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_reconciliation_issue_issue_type CHECK (issue_type IN ('BALANCE', 'ORDER', 'HOLDING', 'EVENT')),
  CONSTRAINT ck_bns_reconciliation_issue_expected_redacted_json CHECK (expected_redacted IS JSON),
  CONSTRAINT ck_bns_reconciliation_issue_observed_redacted_json CHECK (observed_redacted IS JSON),
  CONSTRAINT ck_bns_reconciliation_issue_status CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED'))
);
COMMENT ON TABLE bns_reconciliation_issue IS 'Tracked mismatch between authoritative provider and local projection.';
COMMENT ON COLUMN bns_reconciliation_issue.reconciliation_issue_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_reconciliation_issue.account_link_id IS 'Affected link.';
COMMENT ON COLUMN bns_reconciliation_issue.order_id IS 'Affected order when relevant.';
COMMENT ON COLUMN bns_reconciliation_issue.issue_type IS 'BALANCE / ORDER / HOLDING / EVENT.';
COMMENT ON COLUMN bns_reconciliation_issue.expected_redacted IS 'Provider fact or expected state.';
COMMENT ON COLUMN bns_reconciliation_issue.observed_redacted IS 'Local observation.';
COMMENT ON COLUMN bns_reconciliation_issue.status IS 'OPEN / INVESTIGATING / RESOLVED.';
COMMENT ON COLUMN bns_reconciliation_issue.resolution_note IS 'Auditable resolution.';
COMMENT ON COLUMN bns_reconciliation_issue.resolved_by_user_id IS 'Authorized operator.';
COMMENT ON COLUMN bns_reconciliation_issue.created_at IS 'UTC creation timestamp.';

-- ───────── Consent & onboarding ─────────
CREATE TABLE bns_account_application (
  application_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  application_mode VARCHAR2(8) DEFAULT 'DEMO' NOT NULL,
  application_number VARCHAR2(30) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  submitted_at TIMESTAMP,
  decision_at TIMESTAMP,
  decision_reason VARCHAR2(4000),
  account_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_account_application PRIMARY KEY (application_id),
  CONSTRAINT uq_bns_account_application_application_number UNIQUE (application_number),
  CONSTRAINT uq_bns_account_application_account_id UNIQUE (account_id),
  CONSTRAINT fk_bns_account_application_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_account_application_account FOREIGN KEY (account_id) REFERENCES bns_investment_account (account_id),
  CONSTRAINT ck_bns_account_application_application_mode CHECK (application_mode IN ('DEMO')),
  CONSTRAINT ck_bns_account_application_status CHECK (status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'APPROVED', 'REJECTED', 'WITHDRAWN')),
  CONSTRAINT ck_bns_account_application_decision CHECK (status NOT IN ('APPROVED', 'REJECTED') OR decision_at IS NOT NULL),
  CONSTRAINT ck_bns_account_application_approved CHECK (status <> 'APPROVED' OR account_id IS NOT NULL)
);
COMMENT ON TABLE bns_account_application IS 'Simulated account-opening application; approval means simulation eligibility only.';
COMMENT ON COLUMN bns_account_application.application_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_account_application.user_id IS 'Applicant.';
COMMENT ON COLUMN bns_account_application.application_mode IS 'DEMO only; not a BNI or broker approval.';
COMMENT ON COLUMN bns_account_application.application_number IS 'Customer-visible application number.';
COMMENT ON COLUMN bns_account_application.status IS 'Projection of application_event.';
COMMENT ON COLUMN bns_account_application.submitted_at IS 'Submission time.';
COMMENT ON COLUMN bns_account_application.decision_at IS 'Decision time.';
COMMENT ON COLUMN bns_account_application.decision_reason IS 'Decision explanation.';
COMMENT ON COLUMN bns_account_application.account_id IS 'Paper account created on approval.';
COMMENT ON COLUMN bns_account_application.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_application_event (
  application_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  application_id NUMBER NOT NULL,
  sequence_no NUMBER(10) NOT NULL,
  event_type VARCHAR2(20) NOT NULL,
  actor_user_id NUMBER,
  actor_type VARCHAR2(8) NOT NULL,
  occurred_at TIMESTAMP NOT NULL,
  reason VARCHAR2(400),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_application_event PRIMARY KEY (application_event_id),
  CONSTRAINT uq_bns_application_event_application_id_sequence_no UNIQUE (application_id, sequence_no),
  CONSTRAINT fk_bns_application_event_application FOREIGN KEY (application_id) REFERENCES bns_account_application (application_id),
  CONSTRAINT fk_bns_application_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_application_event_event_type CHECK (event_type IN ('CREATED', 'SUBMITTED', 'REVIEW_STARTED', 'ACTION_REQUESTED', 'INFO_PROVIDED', 'APPROVED', 'REJECTED', 'WITHDRAWN')),
  CONSTRAINT ck_bns_application_event_actor_type CHECK (actor_type IN ('CUSTOMER', 'STAFF', 'SYSTEM'))
);
COMMENT ON TABLE bns_application_event IS 'Append-only history of an account application.';
COMMENT ON COLUMN bns_application_event.application_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_application_event.application_id IS 'Application.';
COMMENT ON COLUMN bns_application_event.sequence_no IS 'Order within the application.';
COMMENT ON COLUMN bns_application_event.event_type IS 'Event.';
COMMENT ON COLUMN bns_application_event.actor_user_id IS 'Acting user, if any.';
COMMENT ON COLUMN bns_application_event.actor_type IS 'Actor kind.';
COMMENT ON COLUMN bns_application_event.occurred_at IS 'Event time.';
COMMENT ON COLUMN bns_application_event.reason IS 'Reason or note.';
COMMENT ON COLUMN bns_application_event.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_risk_assessment (
  assessment_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  application_id NUMBER,
  questionnaire_version VARCHAR2(30) NOT NULL,
  scoring_version VARCHAR2(30) NOT NULL,
  answers_protected VARCHAR2(4000) NOT NULL,
  score NUMBER(5,2),
  risk_band VARCHAR2(12) NOT NULL,
  completed_at TIMESTAMP NOT NULL,
  valid_until TIMESTAMP,
  supersedes_assessment_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_risk_assessment PRIMARY KEY (assessment_id),
  CONSTRAINT uq_bns_risk_assessment_supersedes_assessment_id UNIQUE (supersedes_assessment_id),
  CONSTRAINT fk_bns_risk_assessment_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_risk_assessment_application FOREIGN KEY (application_id) REFERENCES bns_account_application (application_id),
  CONSTRAINT fk_bns_risk_assessment_supersedes_assessment FOREIGN KEY (supersedes_assessment_id) REFERENCES bns_risk_assessment (assessment_id),
  CONSTRAINT ck_bns_risk_assessment_answers_protected_json CHECK (answers_protected IS JSON),
  CONSTRAINT ck_bns_risk_assessment_risk_band CHECK (risk_band IN ('CONSERVATIVE', 'MODERATE', 'AGGRESSIVE')),
  CONSTRAINT ck_bns_risk_assessment_valid CHECK (valid_until IS NULL OR valid_until > completed_at)
);
COMMENT ON TABLE bns_risk_assessment IS 'Versioned risk-profile questionnaire result.';
COMMENT ON COLUMN bns_risk_assessment.assessment_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_risk_assessment.user_id IS 'Assessed user.';
COMMENT ON COLUMN bns_risk_assessment.application_id IS 'Application context.';
COMMENT ON COLUMN bns_risk_assessment.questionnaire_version IS 'Questionnaire version.';
COMMENT ON COLUMN bns_risk_assessment.scoring_version IS 'Scoring rule version.';
COMMENT ON COLUMN bns_risk_assessment.answers_protected IS 'Protected answers (validated JSON).';
COMMENT ON COLUMN bns_risk_assessment.score IS 'Score under scoring_version.';
COMMENT ON COLUMN bns_risk_assessment.risk_band IS 'Resulting band.';
COMMENT ON COLUMN bns_risk_assessment.completed_at IS 'Completion time.';
COMMENT ON COLUMN bns_risk_assessment.valid_until IS 'Validity end.';
COMMENT ON COLUMN bns_risk_assessment.supersedes_assessment_id IS 'Earlier assessment replaced.';
COMMENT ON COLUMN bns_risk_assessment.created_at IS 'UTC creation timestamp.';

-- ───────── Fundamentals & corporate events ─────────
CREATE TABLE bns_company_financial_snapshot (
  financial_snapshot_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  instrument_id NUMBER NOT NULL,
  document_version_id NUMBER,
  dataset_id NUMBER,
  period_end DATE NOT NULL,
  period_basis VARCHAR2(4) NOT NULL,
  reporting_scope VARCHAR2(12) NOT NULL,
  currency VARCHAR2(3) NOT NULL,
  revision_no NUMBER(10) NOT NULL,
  available_at TIMESTAMP NOT NULL,
  calculation_version VARCHAR2(30) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_company_financial_snapshot PRIMARY KEY (financial_snapshot_id),
  CONSTRAINT uq_bns_company_financial_snapshot_instrument_id_period_end_period_basis_reporting_scope_revision_no UNIQUE (instrument_id, period_end, period_basis, reporting_scope, revision_no),
  CONSTRAINT fk_bns_company_financial_snapshot_instrument FOREIGN KEY (instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_company_financial_snapshot_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT fk_bns_company_financial_snapshot_dataset FOREIGN KEY (dataset_id) REFERENCES bns_market_dataset (dataset_id),
  CONSTRAINT ck_bns_company_financial_snapshot_period_basis CHECK (period_basis IN ('Q1', 'H1', '9M', 'FY', 'TTM')),
  CONSTRAINT ck_bns_company_financial_snapshot_reporting_scope CHECK (reporting_scope IN ('CONSOLIDATED', 'STANDALONE')),
  CONSTRAINT ck_bns_company_financial_snapshot_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_company_financial_snapshot_source CHECK (document_version_id IS NOT NULL OR dataset_id IS NOT NULL)
);
COMMENT ON TABLE bns_company_financial_snapshot IS 'Versioned reporting context for a set of company financial metrics.';
COMMENT ON COLUMN bns_company_financial_snapshot.financial_snapshot_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_company_financial_snapshot.instrument_id IS 'Issuer instrument.';
COMMENT ON COLUMN bns_company_financial_snapshot.document_version_id IS 'Source report version.';
COMMENT ON COLUMN bns_company_financial_snapshot.dataset_id IS 'Source dataset.';
COMMENT ON COLUMN bns_company_financial_snapshot.period_end IS 'Period end.';
COMMENT ON COLUMN bns_company_financial_snapshot.period_basis IS 'Period basis.';
COMMENT ON COLUMN bns_company_financial_snapshot.reporting_scope IS 'Reporting scope.';
COMMENT ON COLUMN bns_company_financial_snapshot.currency IS 'Reporting currency.';
COMMENT ON COLUMN bns_company_financial_snapshot.revision_no IS 'Revision.';
COMMENT ON COLUMN bns_company_financial_snapshot.available_at IS 'Publication availability.';
COMMENT ON COLUMN bns_company_financial_snapshot.calculation_version IS 'Derivation version.';
COMMENT ON COLUMN bns_company_financial_snapshot.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_financial_metric_value (
  financial_metric_value_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  financial_snapshot_id NUMBER NOT NULL,
  metric_definition_id NUMBER NOT NULL,
  metric_value NUMBER(24,6),
  currency VARCHAR2(3),
  scale VARCHAR2(8) NOT NULL,
  value_status VARCHAR2(16) NOT NULL,
  source_locator VARCHAR2(500),
  calculation_version VARCHAR2(30),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_financial_metric_value PRIMARY KEY (financial_metric_value_id),
  CONSTRAINT uq_bns_financial_metric_value_financial_snapshot_id_metric_definition_id UNIQUE (financial_snapshot_id, metric_definition_id),
  CONSTRAINT fk_bns_financial_metric_value_financial_snapshot FOREIGN KEY (financial_snapshot_id) REFERENCES bns_company_financial_snapshot (financial_snapshot_id),
  CONSTRAINT fk_bns_financial_metric_value_metric_definition FOREIGN KEY (metric_definition_id) REFERENCES bns_financial_metric_definition (metric_definition_id),
  CONSTRAINT ck_bns_financial_metric_value_currency CHECK (currency IN ('IDR')),
  CONSTRAINT ck_bns_financial_metric_value_scale CHECK (scale IN ('UNIT', 'THOUSAND', 'MILLION', 'BILLION')),
  CONSTRAINT ck_bns_financial_metric_value_value_status CHECK (value_status IN ('REPORTED', 'DERIVED', 'UNAVAILABLE', 'NOT_APPLICABLE')),
  CONSTRAINT ck_bns_financial_metric_value_status CHECK ((value_status IN ('REPORTED', 'DERIVED') AND metric_value IS NOT NULL) OR (value_status IN ('UNAVAILABLE', 'NOT_APPLICABLE') AND metric_value IS NULL)),
  CONSTRAINT ck_bns_financial_metric_value_reported CHECK (value_status <> 'REPORTED' OR source_locator IS NOT NULL),
  CONSTRAINT ck_bns_financial_metric_value_derived CHECK (value_status <> 'DERIVED' OR calculation_version IS NOT NULL)
);
COMMENT ON TABLE bns_financial_metric_value IS 'One metric value within a financial snapshot.';
COMMENT ON COLUMN bns_financial_metric_value.financial_metric_value_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_financial_metric_value.financial_snapshot_id IS 'Snapshot.';
COMMENT ON COLUMN bns_financial_metric_value.metric_definition_id IS 'Metric.';
COMMENT ON COLUMN bns_financial_metric_value.metric_value IS 'Value; null when unavailable or not applicable.';
COMMENT ON COLUMN bns_financial_metric_value.currency IS 'Currency for CURRENCY / PER_SHARE metrics.';
COMMENT ON COLUMN bns_financial_metric_value.scale IS 'Scale of metric_value.';
COMMENT ON COLUMN bns_financial_metric_value.value_status IS 'Provenance status.';
COMMENT ON COLUMN bns_financial_metric_value.source_locator IS 'Page/section in the source.';
COMMENT ON COLUMN bns_financial_metric_value.calculation_version IS 'Required for DERIVED values.';
COMMENT ON COLUMN bns_financial_metric_value.created_at IS 'UTC creation timestamp.';

-- ───────── Community ─────────
CREATE TABLE bns_post_research_link (
  post_research_link_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_revision_id NUMBER NOT NULL,
  document_version_id NUMBER NOT NULL,
  relationship_type VARCHAR2(10) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_post_research_link PRIMARY KEY (post_research_link_id),
  CONSTRAINT uq_bns_post_research_link_post_revision_id_document_version_id UNIQUE (post_revision_id, document_version_id),
  CONSTRAINT fk_bns_post_research_link_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT fk_bns_post_research_link_document_version FOREIGN KEY (document_version_id) REFERENCES bns_document_version (document_version_id),
  CONSTRAINT ck_bns_post_research_link_relationship_type CHECK (relationship_type IN ('SUPPORTS', 'DISCUSSES', 'DISPUTES'))
);
COMMENT ON TABLE bns_post_research_link IS 'Link from a post revision to the exact research version discussed.';
COMMENT ON COLUMN bns_post_research_link.post_research_link_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_post_research_link.post_revision_id IS 'Post revision.';
COMMENT ON COLUMN bns_post_research_link.document_version_id IS 'Research version.';
COMMENT ON COLUMN bns_post_research_link.relationship_type IS 'Relationship.';
COMMENT ON COLUMN bns_post_research_link.created_at IS 'UTC creation timestamp.';

-- ───────── AI conversation & provenance ─────────
CREATE TABLE bns_ai_run (
  run_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  request_message_id NUMBER NOT NULL,
  response_message_id NUMBER,
  model_release_id NUMBER NOT NULL,
  consent_event_id NUMBER,
  attempt_no NUMBER(10) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  started_at TIMESTAMP NOT NULL,
  completed_at TIMESTAMP,
  input_tokens NUMBER(10),
  output_tokens NUMBER(10),
  capability_id NUMBER NOT NULL,
  context_instrument_id NUMBER,
  context_post_revision_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_run PRIMARY KEY (run_id),
  CONSTRAINT uq_bns_ai_run_request_message_id_attempt_no UNIQUE (request_message_id, attempt_no),
  CONSTRAINT fk_bns_ai_run_request_message FOREIGN KEY (request_message_id) REFERENCES bns_ai_message (message_id),
  CONSTRAINT fk_bns_ai_run_response_message FOREIGN KEY (response_message_id) REFERENCES bns_ai_message (message_id),
  CONSTRAINT fk_bns_ai_run_model_release FOREIGN KEY (model_release_id) REFERENCES bns_ai_model_release (model_release_id),
  CONSTRAINT fk_bns_ai_run_consent_event FOREIGN KEY (consent_event_id) REFERENCES bns_consent_event (consent_event_id),
  CONSTRAINT fk_bns_ai_run_capability FOREIGN KEY (capability_id) REFERENCES bns_ai_capability (capability_id),
  CONSTRAINT fk_bns_ai_run_context_instrument FOREIGN KEY (context_instrument_id) REFERENCES bns_instrument (instrument_id),
  CONSTRAINT fk_bns_ai_run_context_post_revision FOREIGN KEY (context_post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT ck_bns_ai_run_status CHECK (status IN ('RUNNING', 'COMPLETE', 'FAILED', 'BLOCKED'))
);
COMMENT ON TABLE bns_ai_run IS 'One generation attempt; supports retries and provenance.';
COMMENT ON COLUMN bns_ai_run.run_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_run.request_message_id IS 'User request.';
COMMENT ON COLUMN bns_ai_run.response_message_id IS 'Assistant result; assigned on success.';
COMMENT ON COLUMN bns_ai_run.model_release_id IS 'Model/policy configuration.';
COMMENT ON COLUMN bns_ai_run.consent_event_id IS 'Evidence of portfolio-context grant used.';
COMMENT ON COLUMN bns_ai_run.attempt_no IS 'Retry sequence.';
COMMENT ON COLUMN bns_ai_run.status IS 'RUNNING / COMPLETE / FAILED / BLOCKED.';
COMMENT ON COLUMN bns_ai_run.started_at IS 'Processing start.';
COMMENT ON COLUMN bns_ai_run.completed_at IS 'Completion time.';
COMMENT ON COLUMN bns_ai_run.input_tokens IS 'Measured usage.';
COMMENT ON COLUMN bns_ai_run.output_tokens IS 'Measured usage.';
COMMENT ON COLUMN bns_ai_run.capability_id IS 'Capability used; must be enabled before the run starts.';
COMMENT ON COLUMN bns_ai_run.context_instrument_id IS 'Instrument context actually used.';
COMMENT ON COLUMN bns_ai_run.context_post_revision_id IS 'Post revision context actually used.';
COMMENT ON COLUMN bns_ai_run.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_tool_call (
  tool_call_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  run_id NUMBER NOT NULL,
  sequence_no NUMBER(10) NOT NULL,
  tool_name VARCHAR2(64) NOT NULL,
  tool_version VARCHAR2(60) NOT NULL,
  input_redacted VARCHAR2(4000) NOT NULL,
  output_redacted VARCHAR2(4000) NOT NULL,
  status VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_tool_call PRIMARY KEY (tool_call_id),
  CONSTRAINT uq_bns_ai_tool_call_run_id_sequence_no UNIQUE (run_id, sequence_no),
  CONSTRAINT fk_bns_ai_tool_call_run FOREIGN KEY (run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT ck_bns_ai_tool_call_input_redacted_json CHECK (input_redacted IS JSON),
  CONSTRAINT ck_bns_ai_tool_call_output_redacted_json CHECK (output_redacted IS JSON),
  CONSTRAINT ck_bns_ai_tool_call_status CHECK (status IN ('SUCCESS', 'FAILED', 'BLOCKED'))
);
COMMENT ON TABLE bns_ai_tool_call IS 'Allowlisted read-only data/calculation tool invocation.';
COMMENT ON COLUMN bns_ai_tool_call.tool_call_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_tool_call.run_id IS 'Generation attempt.';
COMMENT ON COLUMN bns_ai_tool_call.sequence_no IS 'Invocation order.';
COMMENT ON COLUMN bns_ai_tool_call.tool_name IS 'Approved tool identifier.';
COMMENT ON COLUMN bns_ai_tool_call.tool_version IS 'Calculation code version.';
COMMENT ON COLUMN bns_ai_tool_call.input_redacted IS 'Minimal redacted inputs.';
COMMENT ON COLUMN bns_ai_tool_call.output_redacted IS 'Verified result with timestamps/units.';
COMMENT ON COLUMN bns_ai_tool_call.status IS 'SUCCESS / FAILED / BLOCKED.';
COMMENT ON COLUMN bns_ai_tool_call.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_answer_part (
  answer_part_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  run_id NUMBER NOT NULL,
  sequence_no NUMBER(10) NOT NULL,
  part_type VARCHAR2(16) NOT NULL,
  content VARCHAR2(4000) NOT NULL,
  calculation_tool_call_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_answer_part PRIMARY KEY (answer_part_id),
  CONSTRAINT uq_bns_ai_answer_part_run_id_sequence_no UNIQUE (run_id, sequence_no),
  CONSTRAINT fk_bns_ai_answer_part_run FOREIGN KEY (run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT fk_bns_ai_answer_part_calculation_tool_call FOREIGN KEY (calculation_tool_call_id) REFERENCES bns_ai_tool_call (tool_call_id),
  CONSTRAINT ck_bns_ai_answer_part_part_type CHECK (part_type IN ('FACT', 'CALCULATION', 'INTERPRETATION', 'LIMITATION')),
  CONSTRAINT ck_bns_ai_answer_part_calc CHECK (part_type <> 'CALCULATION' OR calculation_tool_call_id IS NOT NULL)
);
COMMENT ON TABLE bns_ai_answer_part IS 'Structured part of an AI answer.';
COMMENT ON COLUMN bns_ai_answer_part.answer_part_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_answer_part.run_id IS 'Run.';
COMMENT ON COLUMN bns_ai_answer_part.sequence_no IS 'Order in the answer.';
COMMENT ON COLUMN bns_ai_answer_part.part_type IS 'Part type.';
COMMENT ON COLUMN bns_ai_answer_part.content IS 'Customer-visible text.';
COMMENT ON COLUMN bns_ai_answer_part.calculation_tool_call_id IS 'Verified tool result for CALCULATION parts (same run).';
COMMENT ON COLUMN bns_ai_answer_part.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_citation (
  ai_citation_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  run_id NUMBER NOT NULL,
  chunk_id NUMBER,
  quote_id NUMBER,
  tool_call_id NUMBER,
  citation_no NUMBER(10) NOT NULL,
  claim_excerpt VARCHAR2(4000) NOT NULL,
  post_revision_id NUMBER,
  answer_part_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_citation PRIMARY KEY (ai_citation_id),
  CONSTRAINT uq_bns_ai_citation_run_id_citation_no UNIQUE (run_id, citation_no),
  CONSTRAINT fk_bns_ai_citation_run FOREIGN KEY (run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT fk_bns_ai_citation_chunk FOREIGN KEY (chunk_id) REFERENCES bns_document_chunk (chunk_id),
  CONSTRAINT fk_bns_ai_citation_quote FOREIGN KEY (quote_id) REFERENCES bns_market_quote (quote_id),
  CONSTRAINT fk_bns_ai_citation_tool_call FOREIGN KEY (tool_call_id) REFERENCES bns_ai_tool_call (tool_call_id),
  CONSTRAINT fk_bns_ai_citation_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT fk_bns_ai_citation_answer_part FOREIGN KEY (answer_part_id) REFERENCES bns_ai_answer_part (answer_part_id),
  CONSTRAINT ck_bns_ai_citation_one_source CHECK ((CASE WHEN chunk_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN quote_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tool_call_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN post_revision_id IS NOT NULL THEN 1 ELSE 0 END) = 1)
);
COMMENT ON TABLE bns_ai_citation IS 'Evidence attached to an answer, with explicit source type.';
COMMENT ON COLUMN bns_ai_citation.ai_citation_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_citation.run_id IS 'Answer attempt.';
COMMENT ON COLUMN bns_ai_citation.chunk_id IS 'Document evidence.';
COMMENT ON COLUMN bns_ai_citation.quote_id IS 'Market observation evidence.';
COMMENT ON COLUMN bns_ai_citation.tool_call_id IS 'Verified calculation evidence.';
COMMENT ON COLUMN bns_ai_citation.citation_no IS 'Answer-local reference number.';
COMMENT ON COLUMN bns_ai_citation.claim_excerpt IS 'Claim supported by this evidence.';
COMMENT ON COLUMN bns_ai_citation.post_revision_id IS 'Community evidence, labelled as community content.';
COMMENT ON COLUMN bns_ai_citation.answer_part_id IS 'Answer part the citation supports (same run).';
COMMENT ON COLUMN bns_ai_citation.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_feedback (
  feedback_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  run_id NUMBER NOT NULL,
  user_id NUMBER NOT NULL,
  rating VARCHAR2(16) NOT NULL,
  comment_text VARCHAR2(4000),
  review_status VARCHAR2(16) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_feedback PRIMARY KEY (feedback_id),
  CONSTRAINT uq_bns_ai_feedback_run_id_user_id UNIQUE (run_id, user_id),
  CONSTRAINT fk_bns_ai_feedback_run FOREIGN KEY (run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT fk_bns_ai_feedback_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_ai_feedback_rating CHECK (rating IN ('HELPFUL', 'INCORRECT', 'UNSAFE')),
  CONSTRAINT ck_bns_ai_feedback_review_status CHECK (review_status IN ('OPEN', 'REVIEWED'))
);
COMMENT ON TABLE bns_ai_feedback IS 'Customer feedback on a particular model output.';
COMMENT ON COLUMN bns_ai_feedback.feedback_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_feedback.run_id IS 'Reviewed answer.';
COMMENT ON COLUMN bns_ai_feedback.user_id IS 'Conversation owner.';
COMMENT ON COLUMN bns_ai_feedback.rating IS 'HELPFUL / INCORRECT / UNSAFE.';
COMMENT ON COLUMN bns_ai_feedback.comment_text IS 'Feedback detail.';
COMMENT ON COLUMN bns_ai_feedback.review_status IS 'OPEN / REVIEWED (projection of ai_feedback_review).';
COMMENT ON COLUMN bns_ai_feedback.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_ai_feedback_review (
  ai_feedback_review_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  feedback_id NUMBER NOT NULL,
  reviewer_user_id NUMBER NOT NULL,
  decision VARCHAR2(16) NOT NULL,
  rationale VARCHAR2(4000) NOT NULL,
  action_taken VARCHAR2(24) NOT NULL,
  replacement_run_id NUMBER,
  reviewed_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_ai_feedback_review PRIMARY KEY (ai_feedback_review_id),
  CONSTRAINT fk_bns_ai_feedback_review_feedback FOREIGN KEY (feedback_id) REFERENCES bns_ai_feedback (feedback_id),
  CONSTRAINT fk_bns_ai_feedback_review_reviewer_user FOREIGN KEY (reviewer_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_ai_feedback_review_replacement_run FOREIGN KEY (replacement_run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT ck_bns_ai_feedback_review_decision CHECK (decision IN ('CONFIRMED_ERROR', 'NO_ERROR_FOUND', 'INCONCLUSIVE', 'ESCALATED')),
  CONSTRAINT ck_bns_ai_feedback_review_action_taken CHECK (action_taken IN ('CORRECTION', 'SOURCE_WITHDRAWAL', 'CAPABILITY_RESTRICTION', 'NO_ACTION')),
  CONSTRAINT ck_bns_ai_feedback_review_correction CHECK (action_taken <> 'CORRECTION' OR replacement_run_id IS NOT NULL)
);
COMMENT ON TABLE bns_ai_feedback_review IS 'Append-only staff review of reported AI feedback.';
COMMENT ON COLUMN bns_ai_feedback_review.ai_feedback_review_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_ai_feedback_review.feedback_id IS 'Feedback reviewed.';
COMMENT ON COLUMN bns_ai_feedback_review.reviewer_user_id IS 'Reviewer.';
COMMENT ON COLUMN bns_ai_feedback_review.decision IS 'Decision.';
COMMENT ON COLUMN bns_ai_feedback_review.rationale IS 'Explanation.';
COMMENT ON COLUMN bns_ai_feedback_review.action_taken IS 'Action.';
COMMENT ON COLUMN bns_ai_feedback_review.replacement_run_id IS 'Corrected answer, if any.';
COMMENT ON COLUMN bns_ai_feedback_review.reviewed_at IS 'Review time.';
COMMENT ON COLUMN bns_ai_feedback_review.created_at IS 'UTC creation timestamp.';

-- ───────── Operations & audit ─────────
CREATE TABLE bns_service_control_event (
  service_control_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  service_code VARCHAR2(20) NOT NULL,
  environment VARCHAR2(12) NOT NULL,
  action VARCHAR2(8) NOT NULL,
  effective_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP,
  actor_user_id NUMBER NOT NULL,
  reason VARCHAR2(400) NOT NULL,
  incident_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_service_control_event PRIMARY KEY (service_control_event_id),
  CONSTRAINT fk_bns_service_control_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_service_control_event_incident FOREIGN KEY (incident_id) REFERENCES bns_incident (incident_id),
  CONSTRAINT ck_bns_service_control_event_service_code CHECK (service_code IN ('ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA')),
  CONSTRAINT ck_bns_service_control_event_environment CHECK (environment IN ('DEV', 'TEST', 'PAPER_PROD')),
  CONSTRAINT ck_bns_service_control_event_action CHECK (action IN ('ENABLE', 'DISABLE')),
  CONSTRAINT ck_bns_service_control_event_time CHECK (expires_at IS NULL OR expires_at > effective_at)
);
COMMENT ON TABLE bns_service_control_event IS 'Append-only enable/disable of a service.';
COMMENT ON COLUMN bns_service_control_event.service_control_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_service_control_event.service_code IS 'Service.';
COMMENT ON COLUMN bns_service_control_event.environment IS 'Environment.';
COMMENT ON COLUMN bns_service_control_event.action IS 'Action.';
COMMENT ON COLUMN bns_service_control_event.effective_at IS 'Effective time.';
COMMENT ON COLUMN bns_service_control_event.expires_at IS 'Optional expiry.';
COMMENT ON COLUMN bns_service_control_event.actor_user_id IS 'Operator.';
COMMENT ON COLUMN bns_service_control_event.reason IS 'Reason.';
COMMENT ON COLUMN bns_service_control_event.incident_id IS 'Related incident.';
COMMENT ON COLUMN bns_service_control_event.created_at IS 'UTC creation timestamp.';

-- ───────── Moderation ─────────
CREATE TABLE bns_moderation_action (
  moderation_action_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  post_revision_id NUMBER NOT NULL,
  report_id NUMBER,
  moderator_user_id NUMBER,
  action VARCHAR2(24) NOT NULL,
  reason VARCHAR2(4000) NOT NULL,
  actor_type VARCHAR2(8) NOT NULL,
  policy_version VARCHAR2(30),
  automated_flag_id NUMBER,
  appeal_case_id NUMBER,
  supersedes_action_id NUMBER,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_moderation_action PRIMARY KEY (moderation_action_id),
  CONSTRAINT fk_bns_moderation_action_post_revision FOREIGN KEY (post_revision_id) REFERENCES bns_post_revision (post_revision_id),
  CONSTRAINT fk_bns_moderation_action_report FOREIGN KEY (report_id) REFERENCES bns_content_report (report_id),
  CONSTRAINT fk_bns_moderation_action_moderator_user FOREIGN KEY (moderator_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_moderation_action_automated_flag FOREIGN KEY (automated_flag_id) REFERENCES bns_automated_content_flag (automated_flag_id),
  CONSTRAINT fk_bns_moderation_action_supersedes_action FOREIGN KEY (supersedes_action_id) REFERENCES bns_moderation_action (moderation_action_id),
  CONSTRAINT ck_bns_moderation_action_action CHECK (action IN ('KEEP', 'HIDE', 'REMOVE', 'WARN', 'RESTRICT')),
  CONSTRAINT ck_bns_moderation_action_actor_type CHECK (actor_type IN ('HUMAN', 'SYSTEM')),
  CONSTRAINT ck_bns_moderation_action_actor CHECK ((actor_type = 'HUMAN' AND moderator_user_id IS NOT NULL) OR (actor_type = 'SYSTEM' AND moderator_user_id IS NULL AND policy_version IS NOT NULL AND automated_flag_id IS NOT NULL)),
  CONSTRAINT ck_bns_moderation_action_appeal CHECK ((appeal_case_id IS NULL AND supersedes_action_id IS NULL) OR (appeal_case_id IS NOT NULL AND supersedes_action_id IS NOT NULL)),
  CONSTRAINT ck_bns_moderation_action_not_self CHECK (supersedes_action_id IS NULL OR supersedes_action_id <> moderation_action_id)
);
COMMENT ON TABLE bns_moderation_action IS 'Recorded decision and enforcement on reported or proactively found content.';
COMMENT ON COLUMN bns_moderation_action.moderation_action_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_moderation_action.post_revision_id IS 'Reviewed content.';
COMMENT ON COLUMN bns_moderation_action.report_id IS 'Optional originating report.';
COMMENT ON COLUMN bns_moderation_action.moderator_user_id IS 'Authorized human decision maker; required when actor_type = HUMAN.';
COMMENT ON COLUMN bns_moderation_action.action IS 'KEEP / HIDE / REMOVE / WARN / RESTRICT.';
COMMENT ON COLUMN bns_moderation_action.reason IS 'Decision rationale.';
COMMENT ON COLUMN bns_moderation_action.actor_type IS 'Who decided.';
COMMENT ON COLUMN bns_moderation_action.policy_version IS 'Approved policy version for automated enforcement.';
COMMENT ON COLUMN bns_moderation_action.automated_flag_id IS 'Screening evidence behind a SYSTEM action.';
COMMENT ON COLUMN bns_moderation_action.appeal_case_id IS 'Appeal proceeding that produced this outcome.';
COMMENT ON COLUMN bns_moderation_action.supersedes_action_id IS 'Earlier decision reviewed or replaced.';
COMMENT ON COLUMN bns_moderation_action.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_user_restriction_event (
  restriction_event_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  subject_user_id NUMBER NOT NULL,
  actor_user_id NUMBER,
  actor_type VARCHAR2(8) NOT NULL,
  action VARCHAR2(8) NOT NULL,
  restriction_scope VARCHAR2(16) NOT NULL,
  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,
  reason VARCHAR2(400) NOT NULL,
  source_action_id NUMBER,
  revokes_event_id NUMBER,
  policy_version VARCHAR2(30),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_user_restriction_event PRIMARY KEY (restriction_event_id),
  CONSTRAINT uq_bns_user_restriction_event_revokes_event_id UNIQUE (revokes_event_id),
  CONSTRAINT fk_bns_user_restriction_event_subject_user FOREIGN KEY (subject_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_user_restriction_event_actor_user FOREIGN KEY (actor_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_user_restriction_event_source_action FOREIGN KEY (source_action_id) REFERENCES bns_moderation_action (moderation_action_id),
  CONSTRAINT fk_bns_user_restriction_event_revokes_event FOREIGN KEY (revokes_event_id) REFERENCES bns_user_restriction_event (restriction_event_id),
  CONSTRAINT ck_bns_user_restriction_event_actor_type CHECK (actor_type IN ('HUMAN', 'SYSTEM')),
  CONSTRAINT ck_bns_user_restriction_event_action CHECK (action IN ('GRANT', 'REVOKE')),
  CONSTRAINT ck_bns_user_restriction_event_restriction_scope CHECK (restriction_scope IN ('POSTING', 'COMMENTING', 'ACCOUNT_ACCESS')),
  CONSTRAINT ck_bns_user_restriction_event_revoke CHECK ((action = 'REVOKE' AND revokes_event_id IS NOT NULL) OR (action = 'GRANT' AND revokes_event_id IS NULL)),
  CONSTRAINT ck_bns_user_restriction_event_actor CHECK ((actor_type = 'HUMAN' AND actor_user_id IS NOT NULL) OR (actor_type = 'SYSTEM' AND policy_version IS NOT NULL)),
  CONSTRAINT ck_bns_user_restriction_event_time CHECK (ends_at IS NULL OR ends_at > starts_at)
);
COMMENT ON TABLE bns_user_restriction_event IS 'Append-only grant or revoke of a time-bound user restriction.';
COMMENT ON COLUMN bns_user_restriction_event.restriction_event_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_user_restriction_event.subject_user_id IS 'Restricted user.';
COMMENT ON COLUMN bns_user_restriction_event.actor_user_id IS 'Human actor.';
COMMENT ON COLUMN bns_user_restriction_event.actor_type IS 'Actor kind.';
COMMENT ON COLUMN bns_user_restriction_event.action IS 'GRANT starts a restriction; REVOKE ends one.';
COMMENT ON COLUMN bns_user_restriction_event.restriction_scope IS 'Scope.';
COMMENT ON COLUMN bns_user_restriction_event.starts_at IS 'Start.';
COMMENT ON COLUMN bns_user_restriction_event.ends_at IS 'End; null = until revoked.';
COMMENT ON COLUMN bns_user_restriction_event.reason IS 'Reason.';
COMMENT ON COLUMN bns_user_restriction_event.source_action_id IS 'Moderation decision behind it.';
COMMENT ON COLUMN bns_user_restriction_event.revokes_event_id IS 'GRANT being revoked.';
COMMENT ON COLUMN bns_user_restriction_event.policy_version IS 'Policy for SYSTEM actions.';
COMMENT ON COLUMN bns_user_restriction_event.created_at IS 'UTC creation timestamp.';

-- ───────── Notifications & support ─────────
CREATE TABLE bns_support_case (
  case_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  user_id NUMBER NOT NULL,
  order_id NUMBER,
  paper_transfer_id NUMBER,
  ai_run_id NUMBER,
  moderation_action_id NUMBER,
  assigned_user_id NUMBER,
  subject VARCHAR2(400) NOT NULL,
  status VARCHAR2(24) NOT NULL,
  case_number VARCHAR2(30) NOT NULL,
  category VARCHAR2(16) NOT NULL,
  priority VARCHAR2(8) DEFAULT 'NORMAL' NOT NULL,
  opened_at TIMESTAMP NOT NULL,
  first_response_due_at TIMESTAMP,
  resolution_due_at TIMESTAMP,
  first_responded_at TIMESTAMP,
  resolved_at TIMESTAMP,
  sla_policy_version VARCHAR2(30),
  appeal_resolution VARCHAR2(12),
  appeal_resolution_note VARCHAR2(4000),
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_support_case PRIMARY KEY (case_id),
  CONSTRAINT uq_bns_support_case_case_number UNIQUE (case_number),
  CONSTRAINT fk_bns_support_case_user FOREIGN KEY (user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT fk_bns_support_case_order FOREIGN KEY (order_id) REFERENCES bns_trade_order (order_id),
  CONSTRAINT fk_bns_support_case_paper_transfer FOREIGN KEY (paper_transfer_id) REFERENCES bns_paper_transfer (paper_transfer_id),
  CONSTRAINT fk_bns_support_case_ai_run FOREIGN KEY (ai_run_id) REFERENCES bns_ai_run (run_id),
  CONSTRAINT fk_bns_support_case_moderation_action FOREIGN KEY (moderation_action_id) REFERENCES bns_moderation_action (moderation_action_id),
  CONSTRAINT fk_bns_support_case_assigned_user FOREIGN KEY (assigned_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_support_case_status CHECK (status IN ('OPEN', 'ASSIGNED', 'RESOLVED', 'CLOSED')),
  CONSTRAINT ck_bns_support_case_category CHECK (category IN ('ACCOUNT', 'TRADING', 'FUNDING', 'TECHNICAL', 'AI', 'COMMUNITY', 'APPEAL', 'OTHER')),
  CONSTRAINT ck_bns_support_case_priority CHECK (priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT')),
  CONSTRAINT ck_bns_support_case_appeal_resolution CHECK (appeal_resolution IN ('UPHELD', 'OVERTURNED')),
  CONSTRAINT ck_bns_support_case_appeal_target CHECK (category <> 'APPEAL' OR moderation_action_id IS NOT NULL),
  CONSTRAINT ck_bns_support_case_appeal_result CHECK (appeal_resolution IS NULL OR (category = 'APPEAL' AND appeal_resolution_note IS NOT NULL)),
  CONSTRAINT ck_bns_support_case_resolved CHECK (status NOT IN ('RESOLVED', 'CLOSED') OR resolved_at IS NOT NULL)
);
COMMENT ON TABLE bns_support_case IS 'Customer complaint/support record with typed optional context.';
COMMENT ON COLUMN bns_support_case.case_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_support_case.user_id IS 'Customer.';
COMMENT ON COLUMN bns_support_case.order_id IS 'Optional order context.';
COMMENT ON COLUMN bns_support_case.paper_transfer_id IS 'Optional simulated cash context.';
COMMENT ON COLUMN bns_support_case.ai_run_id IS 'Optional AI context.';
COMMENT ON COLUMN bns_support_case.moderation_action_id IS 'Optional appeal context.';
COMMENT ON COLUMN bns_support_case.assigned_user_id IS 'Authorized staff.';
COMMENT ON COLUMN bns_support_case.subject IS 'Case summary.';
COMMENT ON COLUMN bns_support_case.status IS 'OPEN / ASSIGNED / RESOLVED / CLOSED.';
COMMENT ON COLUMN bns_support_case.case_number IS 'Customer-visible case reference.';
COMMENT ON COLUMN bns_support_case.category IS 'Case category.';
COMMENT ON COLUMN bns_support_case.priority IS 'Handling priority.';
COMMENT ON COLUMN bns_support_case.opened_at IS 'Case opening time.';
COMMENT ON COLUMN bns_support_case.first_response_due_at IS 'SLA target for first response.';
COMMENT ON COLUMN bns_support_case.resolution_due_at IS 'SLA target for resolution.';
COMMENT ON COLUMN bns_support_case.first_responded_at IS 'Actual first response.';
COMMENT ON COLUMN bns_support_case.resolved_at IS 'Actual resolution.';
COMMENT ON COLUMN bns_support_case.sla_policy_version IS 'SLA policy applied.';
COMMENT ON COLUMN bns_support_case.appeal_resolution IS 'Outcome of an APPEAL case.';
COMMENT ON COLUMN bns_support_case.appeal_resolution_note IS 'Explanation of the appeal outcome.';
COMMENT ON COLUMN bns_support_case.created_at IS 'UTC creation timestamp.';
CREATE TABLE bns_support_message (
  support_message_id NUMBER GENERATED BY DEFAULT ON NULL AS IDENTITY (START WITH 1001),
  case_id NUMBER NOT NULL,
  author_user_id NUMBER NOT NULL,
  visibility VARCHAR2(16) NOT NULL,
  body VARCHAR2(4000) NOT NULL,
  created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP) NOT NULL,
  CONSTRAINT pk_bns_support_message PRIMARY KEY (support_message_id),
  CONSTRAINT fk_bns_support_message_case FOREIGN KEY (case_id) REFERENCES bns_support_case (case_id),
  CONSTRAINT fk_bns_support_message_author_user FOREIGN KEY (author_user_id) REFERENCES bns_app_users (user_id),
  CONSTRAINT ck_bns_support_message_visibility CHECK (visibility IN ('CUSTOMER', 'INTERNAL'))
);
COMMENT ON TABLE bns_support_message IS 'Case conversation and internal notes.';
COMMENT ON COLUMN bns_support_message.support_message_id IS 'Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).';
COMMENT ON COLUMN bns_support_message.case_id IS 'Parent case.';
COMMENT ON COLUMN bns_support_message.author_user_id IS 'Customer or authorized staff.';
COMMENT ON COLUMN bns_support_message.visibility IS 'CUSTOMER / INTERNAL.';
COMMENT ON COLUMN bns_support_message.body IS 'Message text.';
COMMENT ON COLUMN bns_support_message.created_at IS 'UTC creation timestamp.';

-- 3. Foreign key yang membentuk siklus (ditambahkan setelah kedua tabel ada)
ALTER TABLE bns_moderation_action ADD CONSTRAINT fk_bns_moderation_action_appeal_case FOREIGN KEY (appeal_case_id) REFERENCES bns_support_case (case_id);
ALTER TABLE bns_community_post ADD CONSTRAINT fk_bns_community_post_current_rev FOREIGN KEY (post_id, current_revision_no) REFERENCES bns_post_revision (post_id, revision_no);

-- 4. Unique bersyarat (partial unique): hanya baris yang memenuhi syarat yang diperiksa
CREATE UNIQUE INDEX ux_bns_user_role_active ON bns_user_role (CASE WHEN revoked_at IS NULL THEN user_id END, CASE WHEN revoked_at IS NULL THEN role_id END);
CREATE UNIQUE INDEX ux_bns_refresh_token_active ON bns_refresh_token (CASE WHEN status = 'ACTIVE' THEN auth_session_id END);
CREATE UNIQUE INDEX ux_bns_push_registration_active_device ON bns_push_registration (CASE WHEN status = 'ACTIVE' THEN device_id END);
CREATE UNIQUE INDEX ux_bns_push_registration_active_token ON bns_push_registration (CASE WHEN status = 'ACTIVE' THEN token_hash END);
CREATE UNIQUE INDEX ux_bns_simulation_policy_active ON bns_simulation_policy (CASE WHEN status = 'ACTIVE' THEN status END);
CREATE UNIQUE INDEX ux_bns_paper_run_active ON bns_paper_run (CASE WHEN status = 'ACTIVE' THEN account_id END);
CREATE UNIQUE INDEX ux_bns_generated_document_confirmation ON bns_generated_document (CASE WHEN document_type = 'TRADE_CONFIRMATION' THEN order_id END, CASE WHEN document_type = 'TRADE_CONFIRMATION' THEN version_no END);
CREATE UNIQUE INDEX ux_bns_generated_document_statement ON bns_generated_document (CASE WHEN document_type = 'MONTHLY_STATEMENT' THEN paper_run_id END, CASE WHEN document_type = 'MONTHLY_STATEMENT' THEN period_start END, CASE WHEN document_type = 'MONTHLY_STATEMENT' THEN period_end END, CASE WHEN document_type = 'MONTHLY_STATEMENT' THEN version_no END);

-- 5. Index biasa untuk pencarian yang sering dipakai (misalnya harga terbaru satu saham)
CREATE INDEX ix_bns_device_verification_device ON bns_device_verification (device_id, status);
CREATE INDEX ix_bns_device_verification_user ON bns_device_verification (user_id, created_at);
CREATE INDEX ix_bns_auth_session_device ON bns_auth_session (device_id, status);
CREATE INDEX ix_bns_push_registration_user ON bns_push_registration (user_id, status);
CREATE INDEX ix_bns_market_quote_newest ON bns_market_quote (instrument_id, dataset_id, observed_at);
CREATE INDEX ix_bns_index_constituent_instrument ON bns_index_constituent (instrument_id);
CREATE INDEX ix_bns_stored_file_scan_queue ON bns_stored_file (status, next_scan_at);
CREATE INDEX ix_bns_stored_file_uploader ON bns_stored_file (uploaded_by_user_id, created_at);
CREATE INDEX ix_bns_community_post_feed ON bns_community_post (status, published_at);
CREATE INDEX ix_bns_community_post_replies ON bns_community_post (parent_post_id, published_at);
CREATE INDEX ix_bns_community_post_author ON bns_community_post (author_profile_id, created_at);
CREATE INDEX ix_bns_post_attachment_revision ON bns_post_attachment (post_revision_id);
CREATE INDEX ix_bns_post_attachment_file ON bns_post_attachment (stored_file_id);
CREATE INDEX ix_bns_post_reaction_post ON bns_post_reaction (post_id, reaction_type);
CREATE INDEX ix_bns_profile_relation_target ON bns_profile_relation (target_profile_id, relation_type);
CREATE INDEX ix_bns_content_report_queue ON bns_content_report (status, post_revision_id);
CREATE INDEX ix_bns_automated_content_flag_revision ON bns_automated_content_flag (post_revision_id);
CREATE INDEX ix_bns_document_version_workflow ON bns_document_version (document_id, workflow_status);
CREATE INDEX ix_bns_research_access_grant_user_document ON bns_research_access_grant (user_id, document_id);
CREATE INDEX ix_bns_research_workflow_event_version ON bns_research_workflow_event (document_version_id, occurred_at);
CREATE INDEX ix_bns_account_application_user ON bns_account_application (user_id, created_at);
CREATE INDEX ix_bns_risk_assessment_user ON bns_risk_assessment (user_id, completed_at);
CREATE INDEX ix_bns_moderation_action_revision ON bns_moderation_action (post_revision_id, created_at);
CREATE INDEX ix_bns_user_restriction_event_subject ON bns_user_restriction_event (subject_user_id, restriction_scope, starts_at);
