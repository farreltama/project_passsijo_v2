# Data Dictionary · ERD Group

Lab 21 · dibuat otomatis dari satu definisi skema (`tools/schema_v11.json`), sama dengan `db/01-ddl.sql`, `docs/erd.drawio.png` dan PDF ERD v1.1. Jangan edit tabel di file ini secara manual: ubah `tools/changes_v11.py`, lalu jalankan ulang generator (lihat README).

Group: `BIONS · awalan BNS_` · Tanggal: `2026-12-02` · ERD: `BIONS ERD v1.1` · 118 tabel · 216 foreign key

`cek-erd.mjs` (lab sesi 21) membaca file ini: judul bagian tetap berbentuk ``## Tabel: `NAMA_TABEL` `` (sama dengan judul tabel di ERD) dan nama kolom tabel markdown tidak diubah.

## Cara mengisi

| Kolom | Isi |
| --- | --- |
| Kolom | Nama kolom `snake_case`, sama persis dengan di ERD |
| Tipe Oracle | `NUMBER`, `NUMBER(15,2)` untuk uang, `VARCHAR2(n)`, `DATE` atau `TIMESTAMP` |
| Wajib diisi? | `YA` (`NOT NULL`) atau `TIDAK` (boleh kosong) |
| Constraint | `PK`, `FK -> TABEL.kolom`, `UQ`, atau `CK` disertai aturannya; kosongkan bila tidak ada |
| Default | `DEFAULT` bila ada, mis. `SYSTIMESTAMP` atau `'AKTIF'` |
| Contoh nilai | Satu contoh data simulasi (pakai `SIM` atau `example.com`) |

Konvensi BNS_: PK `NUMBER` identity (mulai 1001), waktu UTC, uang `NUMBER(15,2)`, boolean `NUMBER(1)` 0/1, JSON di `VARCHAR2(4000)` dengan `CHECK (kolom IS JSON)`. Deskripsi kolom berbahasa Inggris mengikuti dokumen ERD.

<!-- Domain: Identity & access -->

## Tabel: `BNS_APP_USERS`

Fungsi tabel (satu kalimat): `Private application identity; never use this table as a public community profile.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `user_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `username` | `VARCHAR2(50)` | YA | UQ |  | 'sim.budi' |
| `password_hash` | `VARCHAR2(200)` | TIDAK | CK: password_hash IS NULL OR (LENGTH(password_hash) = 60 AND SUBSTR(password_hash, 1, 4) IN ('$2a$', '$2b$', '$2y$')) |  | 'SIM-CONTOH' |
| `role` | `VARCHAR2(20)` | YA | CK: role IN ('CUSTOMER', 'STAFF', 'SYSTEM') |  | 'CUSTOMER' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('ACTIVE', 'SUSPENDED', 'CLOSED') | 'ACTIVE' | 'ACTIVE' |
| `email_normalized` | `VARCHAR2(400)` | TIDAK | UQ |  | 'budi.sim@example.com' |
| `email_verified_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-20 03:00:00' |
| `closed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2025-12-01 02:00:00' |
| `failed_login_count` | `NUMBER(10)` | YA | CK: failed_login_count >= 0 | 0 | 1 |
| `locked_until` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `password_changed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_APP_USERS 1:N BNS_AUTH_IDENTITY` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_USER_ROLE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_USER_ROLE` lewat kolom `granted_by_user_id`; `BNS_APP_USERS 1:N BNS_DEVICE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_DEVICE_VERIFICATION` lewat kolom `user_id`; `BNS_APP_USERS 1:0..1 BNS_USER_PREFERENCE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_AUTH_SESSION` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_PUSH_REGISTRATION` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_CONSENT_EVENT` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_ACCOUNT_APPLICATION` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_APPLICATION_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_RISK_ASSESSMENT` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_WATCHLIST` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_INVESTMENT_ACCOUNT` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_STORED_FILE` lewat kolom `uploaded_by_user_id`; `BNS_APP_USERS 1:0..1 BNS_PUBLIC_PROFILE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_PUBLIC_PROFILE` lewat kolom `badge_verified_by_user_id`; `BNS_APP_USERS 1:N BNS_POST_REVISION` lewat kolom `edited_by_user_id`; `BNS_APP_USERS 1:N BNS_POST_BOOKMARK` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_TOPIC_FOLLOW` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_CONTENT_REPORT` lewat kolom `reporter_user_id`; `BNS_APP_USERS 1:N BNS_MODERATION_ACTION` lewat kolom `moderator_user_id`; `BNS_APP_USERS 1:N BNS_USER_RESTRICTION_EVENT` lewat kolom `subject_user_id`; `BNS_APP_USERS 1:N BNS_USER_RESTRICTION_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_DOCUMENT_VERSION` lewat kolom `approved_by_user_id`; `BNS_APP_USERS 1:N BNS_RESEARCH_ACCESS_GRANT` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_RESEARCH_AUTHOR` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_RESEARCH_WORKFLOW_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_AI_CONVERSATION` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_AI_FEEDBACK` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_AI_FEEDBACK_REVIEW` lewat kolom `reviewer_user_id`; `BNS_APP_USERS 1:N BNS_AI_CAPABILITY_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_NOTIFICATION_PREFERENCE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_NOTIFICATION` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_SUPPORT_CASE` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_SUPPORT_CASE` lewat kolom `assigned_user_id`; `BNS_APP_USERS 1:N BNS_SUPPORT_MESSAGE` lewat kolom `author_user_id`; `BNS_APP_USERS 1:N BNS_AUDIT_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_API_IDEMPOTENCY` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_SERVICE_CONTROL_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_INCIDENT` lewat kolom `owner_user_id`; `BNS_APP_USERS 1:N BNS_INCIDENT_EVENT` lewat kolom `actor_user_id`; `BNS_APP_USERS 1:N BNS_EXTERNAL_ACCOUNT_LINK` lewat kolom `user_id`; `BNS_APP_USERS 1:N BNS_RECONCILIATION_ISSUE` lewat kolom `resolved_by_user_id`

Aturan integritas: Financial and audit records survive account closure under the approved retention schedule. Public profiles expose no private account identifiers. role decides which surface a user may sign in to; it never grants staff duties by itself. password_hash may only hold a bcrypt hash (enforced by CHECK); plaintext passwords, OTPs and tokens are never stored. Sign-in sessions live in auth_session and refresh tokens in refresh_token.

## Tabel: `BNS_AUTH_IDENTITY`

Fungsi tabel (satu kalimat): `Maps an external identity-provider subject to a local user.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `auth_identity_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `issuer` | `VARCHAR2(200)` | YA |  |  | 'https://idp.sim.example.com' |
| `subject` | `VARCHAR2(400)` | YA |  |  | 'SIM-SUB-0001' |
| `last_authenticated_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 01:10:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (issuer, subject)`

Relasi dari tabel ini: `BNS_AUTH_IDENTITY 1:N BNS_AUTH_SESSION` lewat kolom `auth_identity_id`

Aturan integritas: UNIQUE(issuer, subject). Store no plaintext password, access token, or refresh token.

## Tabel: `BNS_ROLE`

Fungsi tabel (satu kalimat): `Staff or application role catalog.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `role_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(40)` | YA | UQ, CK: code IN ('CUSTOMER', 'MODERATOR', 'SUPPORT', 'RESEARCH_PUBLISHER', 'COMPLIANCE', 'TRADING_OPS', 'AI_OPS', 'SECURITY_OPS', 'ADMIN') |  | 'CUSTOMER' |
| `description` | `VARCHAR2(4000)` | YA |  |  | 'Nasabah aplikasi' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_ROLE 1:N BNS_USER_ROLE` lewat kolom `role_id`

Aturan integritas: Standard PK/FK and access checks apply.

## Tabel: `BNS_USER_ROLE`

Fungsi tabel (satu kalimat): `Auditable role grant; permission evaluation is server-side.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `user_role_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 4 |
| `role_id` | `NUMBER` | YA | FK -> BNS_ROLE.role_id |  | 3 |
| `granted_by_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-28 09:00:00' |
| `valid_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-01-05 02:00:00' |
| `expires_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-10 02:00:00' |
| `grant_reason` | `VARCHAR2(400)` | YA |  |  | 'Tim layanan nasabah' |
| `approval_reference` | `VARCHAR2(120)` | TIDAK |  |  | 'SIM-AR-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_user_role_window: expires_at IS NULL OR expires_at > valid_from`; `CK ck_bns_user_role_revoked: revoked_at IS NULL OR revoked_at >= valid_from`; `UQ bersyarat (user_id, role_id) WHERE revoked_at IS NULL`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_ROLE` lewat `role_id`, `BNS_APP_USERS` lewat `granted_by_user_id`

Aturan integritas: Effective access requires valid_from <= now < expires_at (or no expiry) and no revocation; expiry is checked during authorization, not by a cleanup job. Only one unrevoked grant per user and role. Role permissions live in versioned policy; a grant never bypasses ownership checks.

## Tabel: `BNS_DEVICE`

Fungsi tabel (satu kalimat): `Registered device metadata for session and fraud controls.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `device_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `device_key_hash` | `VARCHAR2(120)` | YA |  |  | '4b24b1775327ca1d7c570a96d40f979cff9efd0f99cce6ece10b195b74304c38' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('TRUSTED', 'REVOKED', 'PENDING') |  | 'TRUSTED' |
| `last_seen_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 01:10:00' |
| `client_type` | `VARCHAR2(8)` | TIDAK | CK: client_type IN ('WEB', 'MOBILE') |  | 'WEB' |
| `label` | `VARCHAR2(60)` | TIDAK |  |  | 'Laptop kantor' |
| `trusted_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-20 03:01:00' |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, device_key_hash)`; `CK ck_bns_device_revoked: (status = 'REVOKED' AND revoked_at IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL)`

Relasi dari tabel ini: `BNS_DEVICE 1:N BNS_DEVICE_VERIFICATION` lewat kolom `device_id`; `BNS_DEVICE 1:N BNS_AUTH_SESSION` lewat kolom `device_id`; `BNS_DEVICE 1:N BNS_PUSH_REGISTRATION` lewat kolom `device_id`

Aturan integritas: UNIQUE(user_id, device_key_hash). Device trust is not a substitute for authentication. A device becomes TRUSTED only through a VERIFIED device_verification. A REVOKED device never becomes trusted again: the client must make a new key.

## Tabel: `BNS_DEVICE_VERIFICATION`

Fungsi tabel (satu kalimat): `Single-use verification challenge for a new device or sensitive action.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `device_verification_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `device_id` | `NUMBER` | YA | FK -> BNS_DEVICE.device_id |  | 2 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `purpose` | `VARCHAR2(24)` | YA | CK: purpose IN ('NEW_DEVICE_SIGN_IN', 'STAFF_SIGN_IN', 'RECOVERY', 'SENSITIVE_ACTION') |  | 'NEW_DEVICE_SIGN_IN' |
| `method` | `VARCHAR2(12)` | YA | CK: method IN ('OTP_SMS', 'OTP_EMAIL', 'PUSH') |  | 'OTP_SMS' |
| `challenge_reference` | `VARCHAR2(120)` | YA | UQ |  | 'SIM-CHL-0001' |
| `code_hash` | `VARCHAR2(64)` | YA | CK: LENGTH(code_hash) = 64 |  | '3f060dd93439e52f15b6b4a4ab410a7515d8f638b773c01577bd45f9d32c14fe' |
| `client_type` | `VARCHAR2(8)` | YA | CK: client_type IN ('WEB', 'MOBILE') |  | 'MOBILE' |
| `expires_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 01:15:00' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('PENDING', 'VERIFIED', 'EXPIRED', 'FAILED', 'CANCELED') | 'PENDING' | 'VERIFIED' |
| `attempt_count` | `NUMBER(10)` | YA | CK: attempt_count BETWEEN 0 AND 5 | 0 | 1 |
| `verified_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 01:11:30' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_device_verification_verified: (status = 'VERIFIED' AND verified_at IS NOT NULL AND verified_at <= expires_at) OR (status <> 'VERIFIED' AND verified_at IS NULL)`; `INDEX ix_bns_device_verification_device (device_id, status)`; `INDEX ix_bns_device_verification_user (user_id, created_at)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_DEVICE` lewat `device_id`, `BNS_APP_USERS` lewat `user_id`

Aturan integritas: Device and user ownership must match. Single-use challenge, expiry and attempt limits enforced; no plaintext OTP storage. A challenge verified after expires_at is rejected. A new challenge for the same device cancels the older PENDING one.

## Tabel: `BNS_USER_PREFERENCE`

Fungsi tabel (satu kalimat): `Display preferences of one user.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `user_preference_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id, UQ |  | 1 |
| `language_code` | `VARCHAR2(8)` | YA | CK: language_code IN ('id', 'en') | 'id' | 'id' |
| `hide_balances` | `NUMBER(1)` | YA | CK: hide_balances IN (0, 1) | 0 | 0 |
| `text_scale` | `NUMBER(3,2)` | YA | CK: text_scale BETWEEN 0.85 AND 1.5 | 1 | 1 |
| `theme` | `VARCHAR2(8)` | YA | CK: theme IN ('SYSTEM', 'LIGHT', 'DARK') | 'SYSTEM' | 'SYSTEM' |
| `updated_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-01 02:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`

Aturan integritas: One row per user. Supported languages and text-scale bounds validated.

## Tabel: `BNS_AUTH_SESSION`

Fungsi tabel (satu kalimat): `Server-side sign-in session; the JWT sid claim points here so logout and revocation take effect immediately.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `auth_session_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `auth_method` | `VARCHAR2(20)` | YA | CK: auth_method IN ('PASSWORD', 'IDENTITY_PROVIDER') |  | 'IDENTITY_PROVIDER' |
| `auth_identity_id` | `NUMBER` | TIDAK | FK -> BNS_AUTH_IDENTITY.auth_identity_id |  | 1 |
| `device_id` | `NUMBER` | TIDAK | FK -> BNS_DEVICE.device_id |  | 2 |
| `client_type` | `VARCHAR2(8)` | YA | CK: client_type IN ('WEB', 'MOBILE') |  | 'MOBILE' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('ACTIVE', 'REVOKED', 'EXPIRED') | 'ACTIVE' | 'ACTIVE' |
| `issued_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 01:12:00' |
| `expires_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-13 01:12:00' |
| `last_seen_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 03:00:05' |
| `mfa_verified_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 01:11:30' |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-05 12:30:00' |
| `revoke_reason` | `VARCHAR2(20)` | TIDAK | CK: revoke_reason IN ('LOGOUT', 'LOGOUT_ALL', 'ADMIN_REVOKED', 'REFRESH_REUSE', 'PASSWORD_CHANGED', 'ACCOUNT_DISABLED', 'DEVICE_REVOKED') |  | 'LOGOUT' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_auth_session_window: expires_at > issued_at`; `CK ck_bns_auth_session_revoked: (status = 'REVOKED' AND revoked_at IS NOT NULL AND revoke_reason IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL AND revoke_reason IS NULL)`; `CK ck_bns_auth_session_method: (auth_method = 'IDENTITY_PROVIDER' AND auth_identity_id IS NOT NULL) OR (auth_method = 'PASSWORD' AND auth_identity_id IS NULL)`; `INDEX ix_bns_auth_session_device (device_id, status)`

Relasi dari tabel ini: `BNS_AUTH_SESSION 1:N BNS_REFRESH_TOKEN` lewat kolom `auth_session_id`

Aturan integritas: Every protected request checks status = ACTIVE and expires_at > now, not only the JWT signature. Logout revokes the session and all its refresh tokens in one transaction. auth_identity and device must belong to user_id. No token values are stored.

## Tabel: `BNS_REFRESH_TOKEN`

Fungsi tabel (satu kalimat): `One opaque refresh token of a session, stored only as a hash and replaced on every use.`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `refresh_token_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `auth_session_id` | `NUMBER` | YA | FK -> BNS_AUTH_SESSION.auth_session_id |  | 1 |
| `token_hash` | `VARCHAR2(64)` | YA | UQ, CK: LENGTH(token_hash) = 64 |  | '6652b8b411eee8cc2595d4e2803e69af2e41e8736e9af402c6d41e0eb5179ad9' |
| `parent_token_id` | `NUMBER` | TIDAK | FK -> BNS_REFRESH_TOKEN.refresh_token_id |  | 1 |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('ACTIVE', 'ROTATED', 'REVOKED', 'EXPIRED') | 'ACTIVE' | 'ROTATED' |
| `issued_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 01:12:00' |
| `expires_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-13 01:12:00' |
| `used_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 01:27:00' |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-05 12:30:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_refresh_token_window: expires_at > issued_at`; `CK ck_bns_refresh_token_not_self: parent_token_id IS NULL OR parent_token_id <> refresh_token_id`; `CK ck_bns_refresh_token_rotated: (status = 'ROTATED' AND used_at IS NOT NULL) OR (status <> 'ROTATED' AND used_at IS NULL)`; `CK ck_bns_refresh_token_revoked: (status = 'REVOKED' AND revoked_at IS NOT NULL) OR (status <> 'REVOKED' AND revoked_at IS NULL)`; `UQ bersyarat (auth_session_id) WHERE status = 'ACTIVE'`

Relasi dari tabel ini: `BNS_REFRESH_TOKEN 1:N BNS_REFRESH_TOKEN` lewat kolom `parent_token_id`

Aturan integritas: At most one ACTIVE token per session. Rotation marks the old token ROTATED and inserts its replacement in one transaction. Presenting a ROTATED or REVOKED token is reuse: revoke the whole session with REFRESH_REUSE.

## Tabel: `BNS_PUSH_REGISTRATION`

Fungsi tabel (satu kalimat): `One push-notification token of a signed-in device (Firebase Cloud Messaging).`

Domain: Identity & access · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `push_registration_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `device_id` | `NUMBER` | YA | FK -> BNS_DEVICE.device_id |  | 2 |
| `provider` | `VARCHAR2(12)` | YA | CK: provider IN ('FCM') |  | 'FCM' |
| `platform` | `VARCHAR2(12)` | YA | CK: platform IN ('ANDROID', 'IOS', 'WEB') |  | 'ANDROID' |
| `token` | `VARCHAR2(1000)` | YA |  |  | 'SIM-FCM-TOKEN-0001' |
| `token_hash` | `VARCHAR2(64)` | YA | CK: LENGTH(token_hash) = 64 |  | '9732abd18feb068aff72fe73794ca342b551067143af904070e594b0723a2089' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('ACTIVE', 'REVOKED', 'INVALID') | 'ACTIVE' | 'ACTIVE' |
| `registered_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 01:12:30' |
| `last_seen_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 01:12:30' |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `revoke_reason` | `VARCHAR2(16)` | TIDAK | CK: revoke_reason IN ('LOGOUT', 'DEVICE_REVOKED', 'REPLACED', 'USER_REMOVED', 'INVALID_TOKEN') |  | 'SIM-CONTOH' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_push_registration_ended: (status = 'ACTIVE' AND revoked_at IS NULL AND revoke_reason IS NULL) OR (status <> 'ACTIVE' AND revoked_at IS NOT NULL AND revoke_reason IS NOT NULL)`; `UQ bersyarat (device_id) WHERE status = 'ACTIVE'`; `UQ bersyarat (token_hash) WHERE status = 'ACTIVE'`; `INDEX ix_bns_push_registration_user (user_id, status)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_DEVICE` lewat `device_id`

Aturan integritas: At most one ACTIVE token per device, and one ACTIVE row per token. Registering a new token replaces the old one (REPLACED). Logout and removing the device end the device token in the same transaction as the session. A push message only asks the app to fetch current data; it never proves that something happened.

<!-- Domain: Consent & onboarding -->

## Tabel: `BNS_CONSENT_POLICY`

Fungsi tabel (satu kalimat): `Immutable version of a purpose-specific consent text.`

Domain: Consent & onboarding · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `consent_policy_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `purpose_code` | `VARCHAR2(48)` | YA | CK: purpose_code IN ('PORTFOLIO_AI', 'ACCOUNT_LINK', 'OPTIONAL_ANALYTICS', 'WONDR_IDENTITY_SHARE', 'WONDR_PORTFOLIO_DISPLAY', 'TERMS_ACCEPTANCE', 'MARKETING_COMMUNICATIONS') |  | 'PORTFOLIO_AI' |
| `version` | `NUMBER(10)` | YA |  |  | 1 |
| `text_uri` | `VARCHAR2(500)` | YA |  |  | 'sim://policy/portfolio_ai/v1' |
| `text_sha256` | `VARCHAR2(64)` | YA |  |  | '499e489fa0623db4777e81854544e36f15e21d4b70773ba6929973df0bd9fafe' |
| `published_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-01-01 00:00:00' |
| `policy_kind` | `VARCHAR2(12)` | YA | CK: policy_kind IN ('CONSENT', 'TERMS', 'NOTICE') |  | 'CONSENT' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (purpose_code, version)`

Relasi dari tabel ini: `BNS_CONSENT_POLICY 1:N BNS_CONSENT_EVENT` lewat kolom `consent_policy_id`

Aturan integritas: UNIQUE(purpose_code, version). Publish a new version instead of overwriting.

## Tabel: `BNS_CONSENT_EVENT`

Fungsi tabel (satu kalimat): `Append-only consent decision history.`

Domain: Consent & onboarding · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `consent_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `consent_policy_id` | `NUMBER` | YA | FK -> BNS_CONSENT_POLICY.consent_policy_id |  | 4 |
| `action` | `VARCHAR2(16)` | YA | CK: action IN ('GRANT', 'REVOKE', 'ACCEPT', 'DECLINE') |  | 'ACCEPT' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-20 03:01:00' |
| `sequence_no` | `NUMBER(19)` | YA |  |  | 1 |
| `evidence_ref` | `VARCHAR2(500)` | TIDAK |  |  | 'SIM-EVD-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_CONSENT_EVENT 1:N BNS_AI_RUN` lewat kolom `consent_event_id`; `BNS_CONSENT_EVENT 1:N BNS_EXTERNAL_ACCOUNT_LINK` lewat kolom `consent_event_id`

Aturan integritas: Derive current permission from ordered events, including purpose-level revocation across older versions. Timestamp ties must be resolved by sequence. Recheck permission at access time; a historical grant is not continuing authorization. Permitted actions depend on policy_kind: terms acceptance is never treated as optional data-sharing consent.

## Tabel: `BNS_ACCOUNT_APPLICATION`

Fungsi tabel (satu kalimat): `Simulated account-opening application; approval means simulation eligibility only.`

Domain: Consent & onboarding · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `application_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `application_mode` | `VARCHAR2(8)` | YA | CK: application_mode IN ('DEMO') | 'DEMO' | 'DEMO' |
| `application_number` | `VARCHAR2(30)` | YA | UQ |  | 'SIM-APP-0001' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'ACTION_REQUIRED', 'APPROVED', 'REJECTED', 'WITHDRAWN') |  | 'APPROVED' |
| `submitted_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-20 03:10:00' |
| `decision_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-20 04:00:00' |
| `decision_reason` | `VARCHAR2(4000)` | TIDAK |  |  | 'Lolos verifikasi simulasi' |
| `account_id` | `NUMBER` | TIDAK | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (account_id)`; `CK ck_bns_account_application_decision: status NOT IN ('APPROVED', 'REJECTED') OR decision_at IS NOT NULL`; `CK ck_bns_account_application_approved: status <> 'APPROVED' OR account_id IS NOT NULL`; `INDEX ix_bns_account_application_user (user_id, created_at)`

Relasi dari tabel ini: `BNS_ACCOUNT_APPLICATION 1:N BNS_APPLICATION_EVENT` lewat kolom `application_id`; `BNS_ACCOUNT_APPLICATION 1:N BNS_RISK_ASSESSMENT` lewat kolom `application_id`

Aturan integritas: Approval creates simulation eligibility, never real brokerage approval; screens say so. An account comes from at most one application. From backend slice C3 the system approves a complete application at once and opens the account in the same transaction.

## Tabel: `BNS_APPLICATION_EVENT`

Fungsi tabel (satu kalimat): `Append-only history of an account application.`

Domain: Consent & onboarding · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `application_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `application_id` | `NUMBER` | YA | FK -> BNS_ACCOUNT_APPLICATION.application_id |  | 1 |
| `sequence_no` | `NUMBER(10)` | YA |  |  | 1 |
| `event_type` | `VARCHAR2(20)` | YA | CK: event_type IN ('CREATED', 'SUBMITTED', 'REVIEW_STARTED', 'ACTION_REQUESTED', 'INFO_PROVIDED', 'APPROVED', 'REJECTED', 'WITHDRAWN') |  | 'CREATED' |
| `actor_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 1 |
| `actor_type` | `VARCHAR2(8)` | YA | CK: actor_type IN ('CUSTOMER', 'STAFF', 'SYSTEM') |  | 'CUSTOMER' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-20 03:05:00' |
| `reason` | `VARCHAR2(400)` | TIDAK |  |  | 'Lolos verifikasi simulasi' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (application_id, sequence_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_ACCOUNT_APPLICATION` lewat `application_id`, `BNS_APP_USERS` lewat `actor_user_id`

Aturan integritas: Append-only; status on account_application is a projection.

## Tabel: `BNS_RISK_ASSESSMENT`

Fungsi tabel (satu kalimat): `Versioned risk-profile questionnaire result.`

Domain: Consent & onboarding · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `assessment_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `application_id` | `NUMBER` | TIDAK | FK -> BNS_ACCOUNT_APPLICATION.application_id |  | 1 |
| `questionnaire_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-RQ-1' |
| `scoring_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-RS-1' |
| `answers_protected` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"q1": "B", "q2": "C", "q3": "B"}' |
| `score` | `NUMBER(5,2)` | TIDAK |  |  | 55 |
| `risk_band` | `VARCHAR2(12)` | YA | CK: risk_band IN ('CONSERVATIVE', 'MODERATE', 'AGGRESSIVE') |  | 'MODERATE' |
| `completed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-20 03:08:00' |
| `valid_until` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2027-02-20 03:08:00' |
| `supersedes_assessment_id` | `NUMBER` | TIDAK | FK -> BNS_RISK_ASSESSMENT.assessment_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (supersedes_assessment_id)`; `CK ck_bns_risk_assessment_valid: valid_until IS NULL OR valid_until > completed_at`; `INDEX ix_bns_risk_assessment_user (user_id, completed_at)`

Relasi dari tabel ini: `BNS_RISK_ASSESSMENT 1:0..1 BNS_RISK_ASSESSMENT` lewat kolom `supersedes_assessment_id`

Aturan integritas: A demonstration score does not establish production suitability. Responses are protected: only the chosen option codes are stored, never free text. Each new assessment supersedes the previous one of the same user, so the history is one chain.

<!-- Domain: Market reference -->

## Tabel: `BNS_VENUE`

Fungsi tabel (satu kalimat): `Market and time-zone reference; simulation uses a versioned calendar.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `venue_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(16)` | YA | UQ |  | 'SIM-IDX' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Bursa Simulasi BNS (SIM)' |
| `time_zone` | `VARCHAR2(60)` | YA |  |  | 'Asia/Jakarta' |
| `calendar_version` | `VARCHAR2(60)` | YA |  |  | 'DEMO-2026.12' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_VENUE 1:N BNS_TRADING_SESSION` lewat kolom `venue_id`; `BNS_VENUE 1:N BNS_INSTRUMENT` lewat kolom `venue_id`; `BNS_VENUE 1:N BNS_MARKET_INDEX` lewat kolom `venue_id`

Aturan integritas: Standard PK/FK and access checks apply.

## Tabel: `BNS_TRADING_SESSION`

Fungsi tabel (satu kalimat): `Explicit trading and settlement calendar dates.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `session_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 426 |
| `venue_id` | `NUMBER` | YA | FK -> BNS_VENUE.venue_id |  | 1 |
| `session_date` | `DATE` | YA |  |  | DATE '2026-03-02' |
| `is_settlement_day` | `NUMBER(1)` | YA | CK: is_settlement_day IN (0, 1) |  | 1 |
| `opens_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:00:00' |
| `closes_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 09:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (venue_id, session_date)`

Relasi dari tabel ini: `BNS_TRADING_SESSION 1:N BNS_SESSION_PHASE` lewat kolom `session_id`; `BNS_TRADING_SESSION 1:N BNS_MARKET_DAILY_BAR` lewat kolom `session_id`; `BNS_TRADING_SESSION 1:N BNS_INDEX_DAILY_BAR` lewat kolom `session_id`; `BNS_TRADING_SESSION 1:N BNS_TRADE_ORDER` lewat kolom `session_id`; `BNS_TRADING_SESSION 1:N BNS_TRADE_SETTLEMENT` lewat kolom `due_session_id`

Aturan integritas: UNIQUE(venue_id, session_date). Multiple intraday phases belong in configuration or a later session_phase child table. Never compute settlement by adding calendar days.

## Tabel: `BNS_SESSION_PHASE`

Fungsi tabel (satu kalimat): `Ordered intraday phase of a trading session.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `session_phase_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `session_id` | `NUMBER` | YA | FK -> BNS_TRADING_SESSION.session_id |  | 426 |
| `phase_code` | `VARCHAR2(16)` | YA | CK: phase_code IN ('PRE_OPENING', 'SESSION_1', 'BREAK', 'SESSION_2', 'PRE_CLOSING', 'POST_TRADING') |  | 'PRE_OPENING' |
| `sequence_no` | `NUMBER(10)` | YA |  |  | 1 |
| `starts_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 01:45:00' |
| `ends_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:00:00' |
| `accepts_orders` | `NUMBER(1)` | YA | CK: accepts_orders IN (0, 1) |  | 1 |
| `allows_matching` | `NUMBER(1)` | YA | CK: allows_matching IN (0, 1) |  | 0 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (session_id, sequence_no)`; `UQ (session_id, phase_code)`; `CK ck_bns_session_phase_time: ends_at > starts_at`

Relasi dari tabel ini: `BNS_SESSION_PHASE 1:N BNS_MARKET_QUOTE` lewat kolom `session_phase_id`

Aturan integritas: End follows start; phases follow the defined order and permitted transitions.

## Tabel: `BNS_INSTRUMENT`

Fungsi tabel (satu kalimat): `Security master; symbols may change while the identifier remains stable.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `venue_id` | `NUMBER` | YA | FK -> BNS_VENUE.venue_id |  | 1 |
| `symbol` | `VARCHAR2(32)` | YA |  |  | 'BNSA' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'PT Bank Nusa Sentosa Tbk (SIM)' |
| `asset_type` | `VARCHAR2(24)` | YA | CK: asset_type IN ('EQUITY') |  | 'EQUITY' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('ACTIVE', 'SUSPENDED', 'DELISTED') |  | 'ACTIVE' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (venue_id, symbol)`

Relasi dari tabel ini: `BNS_INSTRUMENT 1:N BNS_INSTRUMENT_RULE` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_INSTRUMENT_SUSPENSION` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_INSTRUMENT_SECTOR_ASSIGNMENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_INSTRUMENT_BOARD_ASSIGNMENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_INSTRUMENT_NOTATION_ASSIGNMENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_MARKET_QUOTE` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_MARKET_DAILY_BAR` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_ORDER_BOOK_SNAPSHOT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_WATCHLIST_ITEM` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_COMPANY_FINANCIAL_SNAPSHOT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_DIVIDEND_EVENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_POSITION` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_SNAPSHOT_HOLDING` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_TRADE_ORDER` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_POST_INSTRUMENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_DOCUMENT_INSTRUMENT` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_TRADING_IDEA` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_AI_CONVERSATION` lewat kolom `instrument_id`; `BNS_INSTRUMENT 1:N BNS_AI_RUN` lewat kolom `context_instrument_id`

Aturan integritas: UNIQUE(venue_id, symbol) for the initial current-symbol catalog. Retain instruments referenced by orders; add symbol history before handling ticker reuse.

## Tabel: `BNS_INSTRUMENT_RULE`

Fungsi tabel (satu kalimat): `Versioned lot, price-step and settlement configuration for the simulator.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_rule_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `effective_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2025-01-01 00:00:00' |
| `effective_to` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `lot_size` | `NUMBER(10)` | YA |  |  | 100 |
| `price_step_rules` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"bands": [{"below": 200, "tick": 1}, {"below": 500, "tick": 2}, {"…' |
| `settlement_days` | `NUMBER(10)` | YA |  |  | 2 |
| `price_limit_method` | `VARCHAR2(30)` | YA | CK: price_limit_method IN ('PERCENT_OF_REFERENCE', 'TABLE_BY_PRICE_BAND') |  | 'TABLE_BY_PRICE_BAND' |
| `price_limit_parameters` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"bands": [{"below": 200, "pct": 35}, {"below": 5000, "pct": 25}, {…' |
| `rule_source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM rule book v1 (simulasi)' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_instrument_rule_lot: lot_size > 0`; `CK ck_bns_instrument_rule_settle_days: settlement_days >= 0`; `CK ck_bns_instrument_rule_window: effective_to IS NULL OR effective_to > effective_from`

Relasi dari tabel ini: `BNS_INSTRUMENT_RULE 1:N BNS_MARKET_DAILY_BAR` lewat kolom `instrument_rule_id`; `BNS_INSTRUMENT_RULE 1:N BNS_TRADE_ORDER` lewat kolom `instrument_rule_id`

Aturan integritas: No overlapping effective intervals per instrument. Snapshot the chosen version on orders. Live broker validation remains authoritative. Price limits come from this versioned rule and the reference price, never from a universal percentage of yesterday's close.

## Tabel: `BNS_INSTRUMENT_SUSPENSION`

Fungsi tabel (satu kalimat): `Trading suspension history with effective times.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_suspension_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 6 |
| `starts_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-27 02:00:00' |
| `ends_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2025-08-13 02:00:00' |
| `scope` | `VARCHAR2(16)` | YA | CK: scope IN ('FULL', 'REGULAR_MARKET') |  | 'FULL' |
| `reason_code` | `VARCHAR2(24)` | YA | CK: reason_code IN ('ANNOUNCEMENT', 'UNUSUAL_ACTIVITY', 'LISTING_OBLIGATION', 'OTHER') |  | 'LISTING_OBLIGATION' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM-ANN-0006' |
| `recorded_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-27 02:05:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_instrument_suspension_time: ends_at IS NULL OR ends_at > starts_at`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`

Aturan integritas: An open-ended suspension stays effective until ended. Trading suspension is distinct from account restrictions.

## Tabel: `BNS_SECTOR`

Fungsi tabel (satu kalimat): `Sector in an identified classification scheme.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `sector_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(20)` | YA | UQ |  | 'SIM-FIN-BANK' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Keuangan — Bank' |
| `classification_scheme` | `VARCHAR2(60)` | YA |  |  | 'SIM-SECTOR' |
| `scheme_version` | `VARCHAR2(30)` | YA |  |  | '1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_SECTOR 1:N BNS_INSTRUMENT_SECTOR_ASSIGNMENT` lewat kolom `sector_id`

Aturan integritas: Never mix sector definitions from different schemes silently.

## Tabel: `BNS_INSTRUMENT_SECTOR_ASSIGNMENT`

Fungsi tabel (satu kalimat): `Dated sector membership of an instrument.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_sector_assignment_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `sector_id` | `NUMBER` | YA | FK -> BNS_SECTOR.sector_id |  | 1 |
| `valid_from` | `DATE` | YA |  |  | DATE '2025-01-01' |
| `valid_to` | `DATE` | TIDAK |  |  | DATE '2026-03-09' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM-SECTOR v1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (instrument_id, sector_id, valid_from)`; `CK ck_bns_instrument_sector_assignment_dates: valid_to IS NULL OR valid_to > valid_from`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_SECTOR` lewat `sector_id`

Aturan integritas: No overlapping assignments per instrument within a scheme (service check). Sector exposure uses the assignment valid at the valuation date.

## Tabel: `BNS_LISTING_BOARD`

Fungsi tabel (satu kalimat): `Exchange listing board.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `board_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(20)` | YA | UQ |  | 'SIM-MAIN' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Papan Utama (SIM)' |
| `description` | `VARCHAR2(4000)` | YA |  |  | 'Papan untuk emiten besar dengan rekam jejak panjang (makna simulasi).' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM board list v1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_LISTING_BOARD 1:N BNS_INSTRUMENT_BOARD_ASSIGNMENT` lewat kolom `board_id`

Aturan integritas: Reference data from a permitted source; demo boards are simulated.

## Tabel: `BNS_INSTRUMENT_BOARD_ASSIGNMENT`

Fungsi tabel (satu kalimat): `Dated listing-board membership.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_board_assignment_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `board_id` | `NUMBER` | YA | FK -> BNS_LISTING_BOARD.board_id |  | 1 |
| `valid_from` | `DATE` | YA |  |  | DATE '2025-01-01' |
| `valid_to` | `DATE` | TIDAK |  |  | DATE '2026-02-27' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM board list v1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (instrument_id, board_id, valid_from)`; `CK ck_bns_instrument_board_assignment_dates: valid_to IS NULL OR valid_to > valid_from`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_LISTING_BOARD` lewat `board_id`

Aturan integritas: One current board per instrument (service check).

## Tabel: `BNS_SPECIAL_NOTATION`

Fungsi tabel (satu kalimat): `Exchange special-notation code and its meaning.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `notation_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(4)` | YA | UQ |  | 'X' |
| `description` | `VARCHAR2(4000)` | YA |  |  | 'Saham dalam papan pemantauan khusus (makna simulasi).' |
| `definition_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-1' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'Simulasi — bukan definisi resmi bursa' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_SPECIAL_NOTATION 1:N BNS_INSTRUMENT_NOTATION_ASSIGNMENT` lewat kolom `notation_id`

Aturan integritas: Meanings come from a verified, permitted source; otherwise labelled simulated.

## Tabel: `BNS_INSTRUMENT_NOTATION_ASSIGNMENT`

Fungsi tabel (satu kalimat): `Dated notation on an instrument; several may apply at once.`

Domain: Market reference · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `instrument_notation_assignment_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 6 |
| `notation_id` | `NUMBER` | YA | FK -> BNS_SPECIAL_NOTATION.notation_id |  | 1 |
| `valid_from` | `DATE` | YA |  |  | DATE '2026-02-27' |
| `valid_to` | `DATE` | TIDAK |  |  | DATE '2026-03-09' |
| `source_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM-ANN-0006' |
| `is_simulated` | `NUMBER(1)` | YA | CK: is_simulated IN (0, 1) | 1 | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (instrument_id, notation_id, valid_from)`; `CK ck_bns_instrument_notation_assignment_dates: valid_to IS NULL OR valid_to > valid_from`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_SPECIAL_NOTATION` lewat `notation_id`

Aturan integritas: Display the explanation beside each code.

<!-- Domain: Market data -->

## Tabel: `BNS_MARKET_DATASET`

Fungsi tabel (satu kalimat): `Identifies synthetic, historical, delayed or live data and its permitted uses.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `dataset_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `name` | `VARCHAR2(200)` | YA |  |  | 'SIM harga sintetis 2025-2026' |
| `data_mode` | `VARCHAR2(24)` | YA | CK: data_mode IN ('SYNTHETIC', 'HISTORICAL', 'DELAYED', 'LIVE') |  | 'SYNTHETIC' |
| `provider_name` | `VARCHAR2(200)` | YA |  |  | 'Generator SIM' |
| `license_reference` | `VARCHAR2(500)` | YA |  |  | 'Data dibuat internal (simulasi)' |
| `allowed_uses` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"display": true, "research": true, "ai": true}' |
| `valid_until` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2027-01-01 00:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_MARKET_DATASET 1:N BNS_MARKET_QUOTE` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_MARKET_DAILY_BAR` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_INDEX_DAILY_BAR` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_ORDER_BOOK_SNAPSHOT` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_COMPANY_FINANCIAL_SNAPSHOT` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_DIVIDEND_EVENT` lewat kolom `dataset_id`; `BNS_MARKET_DATASET 1:N BNS_PAPER_RUN` lewat kolom `dataset_id`

Aturan integritas: Entitlements must be checked for UI display and AI use; public availability is not assumed to grant redistribution.

## Tabel: `BNS_MARKET_QUOTE`

Fungsi tabel (satu kalimat): `Timestamped input for display and reproducible simulation.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `quote_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `source_event_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-Q-0001' |
| `observed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:00' |
| `received_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:01' |
| `last_price` | `NUMBER(15,2)` | YA |  |  | 5300 |
| `bid_price` | `NUMBER(15,2)` | TIDAK |  |  | 5275 |
| `ask_price` | `NUMBER(15,2)` | TIDAK |  |  | 5300 |
| `session_phase_id` | `NUMBER` | TIDAK | FK -> BNS_SESSION_PHASE.session_phase_id |  | 2 |
| `trading_status` | `VARCHAR2(16)` | YA | CK: trading_status IN ('TRADING', 'HALTED', 'SUSPENDED', 'CLOSED') |  | 'TRADING' |
| `source_sequence` | `NUMBER(19)` | TIDAK |  |  | 1001 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (dataset_id, source_event_key)`; `CK ck_bns_market_quote_prices: last_price >= 0 AND (bid_price IS NULL OR bid_price >= 0) AND (ask_price IS NULL OR ask_price >= 0)`; `INDEX ix_bns_market_quote_newest (instrument_id, dataset_id, observed_at)`

Relasi dari tabel ini: `BNS_MARKET_QUOTE 1:N BNS_SNAPSHOT_HOLDING` lewat kolom `quote_id`; `BNS_MARKET_QUOTE 1:N BNS_EXECUTION_FILL` lewat kolom `quote_id`; `BNS_MARKET_QUOTE 1:N BNS_AI_CITATION` lewat kolom `quote_id`

Aturan integritas: UNIQUE(dataset_id, source_event_key). Append corrections with new event keys. High-volume production ticks may move to a time-series store; preserve source references.

## Tabel: `BNS_MARKET_DAILY_BAR`

Fungsi tabel (satu kalimat): `Daily OHLCV statistics and price limits per instrument and session.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `market_daily_bar_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 1 |
| `session_id` | `NUMBER` | YA | FK -> BNS_TRADING_SESSION.session_id |  | 426 |
| `revision_no` | `NUMBER(10)` | YA |  |  | 1 |
| `open_price` | `NUMBER(15,2)` | TIDAK |  |  | 5225 |
| `high_price` | `NUMBER(15,2)` | TIDAK |  |  | 5325 |
| `low_price` | `NUMBER(15,2)` | TIDAK |  |  | 5200 |
| `close_price` | `NUMBER(15,2)` | TIDAK |  |  | 5300 |
| `previous_close` | `NUMBER(15,2)` | TIDAK |  |  | 5225 |
| `volume` | `NUMBER(19)` | TIDAK |  |  | 48210300 |
| `frequency` | `NUMBER(19)` | TIDAK |  |  | 12480 |
| `turnover` | `NUMBER(15,2)` | TIDAK |  |  | 255514590000 |
| `limit_reference_price` | `NUMBER(15,2)` | TIDAK |  |  | 5225 |
| `upper_limit` | `NUMBER(15,2)` | TIDAK |  |  | 6525 |
| `lower_limit` | `NUMBER(15,2)` | TIDAK |  |  | 3925 |
| `instrument_rule_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT_RULE.instrument_rule_id |  | 1 |
| `is_final` | `NUMBER(1)` | YA | CK: is_final IN (0, 1) |  | 1 |
| `available_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 09:30:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (instrument_id, dataset_id, session_id, revision_no)`; `CK ck_bns_market_daily_bar_range: high_price IS NULL OR low_price IS NULL OR high_price >= low_price`; `CK ck_bns_market_daily_bar_limits: upper_limit IS NULL OR lower_limit IS NULL OR upper_limit >= lower_limit`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_MARKET_DATASET` lewat `dataset_id`, `BNS_TRADING_SESSION` lewat `session_id`, `BNS_INSTRUMENT_RULE` lewat `instrument_rule_id`

Aturan integritas: Corrections create new revisions. Missing values stay null, never zero.

## Tabel: `BNS_MARKET_INDEX`

Fungsi tabel (satu kalimat): `Market index (e.g. the simulated composite); not a tradable equity.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `index_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(20)` | YA | UQ |  | 'SIMCOMP' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Indeks Komposit Simulasi' |
| `venue_id` | `NUMBER` | YA | FK -> BNS_VENUE.venue_id |  | 1 |
| `methodology_reference` | `VARCHAR2(500)` | YA |  |  | 'SIM index methodology v1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_MARKET_INDEX 1:N BNS_INDEX_DAILY_BAR` lewat kolom `index_id`

Aturan integritas: Indices are never stored as instruments.

## Tabel: `BNS_INDEX_DAILY_BAR`

Fungsi tabel (satu kalimat): `Daily index levels per session.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `index_daily_bar_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `index_id` | `NUMBER` | YA | FK -> BNS_MARKET_INDEX.index_id |  | 1 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 1 |
| `session_id` | `NUMBER` | YA | FK -> BNS_TRADING_SESSION.session_id |  | 426 |
| `revision_no` | `NUMBER(10)` | YA |  |  | 1 |
| `open_level` | `NUMBER(12,4)` | TIDAK |  |  | 7210.5 |
| `high_level` | `NUMBER(12,4)` | TIDAK |  |  | 7245.1 |
| `low_level` | `NUMBER(12,4)` | TIDAK |  |  | 7190.2 |
| `close_level` | `NUMBER(12,4)` | TIDAK |  |  | 7231.8 |
| `previous_close` | `NUMBER(12,4)` | TIDAK |  |  | 7210.5 |
| `available_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 09:30:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (index_id, dataset_id, session_id, revision_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_MARKET_INDEX` lewat `index_id`, `BNS_MARKET_DATASET` lewat `dataset_id`, `BNS_TRADING_SESSION` lewat `session_id`

Aturan integritas: Preserve source and corrections.

## Tabel: `BNS_ORDER_BOOK_SNAPSHOT`

Fungsi tabel (satu kalimat): `Order-book depth snapshot (simulated in the paper MVP).`

Domain: Market data · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `book_snapshot_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 1 |
| `observed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:00' |
| `received_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:01' |
| `source_sequence` | `NUMBER(19)` | YA |  |  | 5001 |
| `depth_count` | `NUMBER(10)` | YA | CK: depth_count > 0 |  | 2 |
| `is_complete` | `NUMBER(1)` | YA | CK: is_complete IN (0, 1) |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (dataset_id, instrument_id, source_sequence)`

Relasi dari tabel ini: `BNS_ORDER_BOOK_SNAPSHOT 1:N BNS_ORDER_BOOK_LEVEL` lewat kolom `book_snapshot_id`

Aturan integritas: Display source mode and timestamp; stale or missing depth is shown as such. The simulator documents whether depth affects fills.

## Tabel: `BNS_ORDER_BOOK_LEVEL`

Fungsi tabel (satu kalimat): `One price level of an order-book snapshot.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `order_book_level_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `book_snapshot_id` | `NUMBER` | YA | FK -> BNS_ORDER_BOOK_SNAPSHOT.book_snapshot_id |  | 1 |
| `side` | `VARCHAR2(4)` | YA | CK: side IN ('BID', 'ASK') |  | 'BID' |
| `level_no` | `NUMBER(10)` | YA | CK: level_no >= 1 |  | 1 |
| `price` | `NUMBER(15,2)` | YA | CK: price > 0 |  | 5275 |
| `quantity` | `NUMBER(19)` | YA | CK: quantity > 0 |  | 3000 |
| `order_count` | `NUMBER(19)` | TIDAK |  |  | 5 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (book_snapshot_id, side, level_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_ORDER_BOOK_SNAPSHOT` lewat `book_snapshot_id`

Aturan integritas: Bid levels descend and ask levels ascend (service check).

## Tabel: `BNS_WATCHLIST`

Fungsi tabel (satu kalimat): `Customer-owned collection of instruments.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `watchlist_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `name` | `VARCHAR2(80)` | YA |  |  | 'Favorit' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, name)`

Relasi dari tabel ini: `BNS_WATCHLIST 1:N BNS_WATCHLIST_ITEM` lewat kolom `watchlist_id`

Aturan integritas: UNIQUE(user_id, name).

## Tabel: `BNS_WATCHLIST_ITEM`

Fungsi tabel (satu kalimat): `Join table between watchlists and securities.`

Domain: Market data · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `watchlist_item_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `watchlist_id` | `NUMBER` | YA | FK -> BNS_WATCHLIST.watchlist_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `sort_order` | `NUMBER(10)` | YA |  |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (watchlist_id, instrument_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_WATCHLIST` lewat `watchlist_id`, `BNS_INSTRUMENT` lewat `instrument_id`

Aturan integritas: UNIQUE(watchlist_id, instrument_id).

<!-- Domain: Fundamentals & corporate events -->

## Tabel: `BNS_COMPANY_FINANCIAL_SNAPSHOT`

Fungsi tabel (satu kalimat): `Versioned reporting context for a set of company financial metrics.`

Domain: Fundamentals & corporate events · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `financial_snapshot_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `document_version_id` | `NUMBER` | TIDAK | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 4 |
| `dataset_id` | `NUMBER` | TIDAK | FK -> BNS_MARKET_DATASET.dataset_id |  | 2 |
| `period_end` | `DATE` | YA |  |  | DATE '2025-09-30' |
| `period_basis` | `VARCHAR2(4)` | YA | CK: period_basis IN ('Q1', 'H1', '9M', 'FY', 'TTM') |  | '9M' |
| `reporting_scope` | `VARCHAR2(12)` | YA | CK: reporting_scope IN ('CONSOLIDATED', 'STANDALONE') |  | 'CONSOLIDATED' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `revision_no` | `NUMBER(10)` | YA |  |  | 2 |
| `available_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-27 03:00:00' |
| `calculation_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-FIN-1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (instrument_id, period_end, period_basis, reporting_scope, revision_no)`; `CK ck_bns_company_financial_snapshot_source: document_version_id IS NOT NULL OR dataset_id IS NOT NULL`

Relasi dari tabel ini: `BNS_COMPANY_FINANCIAL_SNAPSHOT 1:N BNS_FINANCIAL_METRIC_VALUE` lewat kolom `financial_snapshot_id`

Aturan integritas: Figures live in financial_metric_value (no fixed metric columns). Requires an authorized source.

## Tabel: `BNS_FINANCIAL_METRIC_DEFINITION`

Fungsi tabel (satu kalimat): `Definition of one financial metric.`

Domain: Fundamentals & corporate events · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `metric_definition_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(40)` | YA | UQ |  | 'REVENUE' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Pendapatan' |
| `unit_type` | `VARCHAR2(12)` | YA | CK: unit_type IN ('CURRENCY', 'PER_SHARE', 'PERCENT', 'RATIO', 'SHARES') |  | 'CURRENCY' |
| `description` | `VARCHAR2(4000)` | YA |  |  | 'Pendapatan (definisi simulasi).' |
| `applicability` | `VARCHAR2(10)` | YA | CK: applicability IN ('ALL', 'BANK', 'NON_BANK') |  | 'ALL' |
| `definition_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-DEF-1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_FINANCIAL_METRIC_DEFINITION 1:N BNS_FINANCIAL_METRIC_VALUE` lewat kolom `metric_definition_id`

Aturan integritas: Definitions distinguish variants (e.g. gross vs net NPL) and state ratio denominators.

## Tabel: `BNS_FINANCIAL_METRIC_VALUE`

Fungsi tabel (satu kalimat): `One metric value within a financial snapshot.`

Domain: Fundamentals & corporate events · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `financial_metric_value_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `financial_snapshot_id` | `NUMBER` | YA | FK -> BNS_COMPANY_FINANCIAL_SNAPSHOT.financial_snapshot_id |  | 1 |
| `metric_definition_id` | `NUMBER` | YA | FK -> BNS_FINANCIAL_METRIC_DEFINITION.metric_definition_id |  | 2 |
| `metric_value` | `NUMBER(24,6)` | TIDAK |  |  | 14.1 |
| `currency` | `VARCHAR2(3)` | TIDAK | CK: currency IN ('IDR') |  | 'IDR' |
| `scale` | `VARCHAR2(8)` | YA | CK: scale IN ('UNIT', 'THOUSAND', 'MILLION', 'BILLION') |  | 'BILLION' |
| `value_status` | `VARCHAR2(16)` | YA | CK: value_status IN ('REPORTED', 'DERIVED', 'UNAVAILABLE', 'NOT_APPLICABLE') |  | 'REPORTED' |
| `source_locator` | `VARCHAR2(500)` | TIDAK |  |  | 'Hal. 2' |
| `calculation_version` | `VARCHAR2(30)` | TIDAK |  |  | 'SIM-CALC-1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (financial_snapshot_id, metric_definition_id)`; `CK ck_bns_financial_metric_value_status: (value_status IN ('REPORTED', 'DERIVED') AND metric_value IS NOT NULL) OR (value_status IN ('UNAVAILABLE', 'NOT_APPLICABLE') AND metric_value IS NULL)`; `CK ck_bns_financial_metric_value_reported: value_status <> 'REPORTED' OR source_locator IS NOT NULL`; `CK ck_bns_financial_metric_value_derived: value_status <> 'DERIVED' OR calculation_version IS NOT NULL`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_COMPANY_FINANCIAL_SNAPSHOT` lewat `financial_snapshot_id`, `BNS_FINANCIAL_METRIC_DEFINITION` lewat `metric_definition_id`

Aturan integritas: Single source of truth for figures. Market cap = dated price × shares outstanding; DER = defined debt ÷ equity; dividend yield = dividends per share for a stated period ÷ identified price.

## Tabel: `BNS_DIVIDEND_EVENT`

Fungsi tabel (satu kalimat): `Informational dividend calendar entry.`

Domain: Fundamentals & corporate events · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `dividend_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 4 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 2 |
| `source_event_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-DIV-PNGN-2026I' |
| `revision_no` | `NUMBER(10)` | YA |  |  | 1 |
| `announcement_date` | `DATE` | YA |  |  | DATE '2026-11-20' |
| `cum_date` | `DATE` | TIDAK |  |  | DATE '2026-12-03' |
| `ex_date` | `DATE` | TIDAK |  |  | DATE '2026-12-04' |
| `record_date` | `DATE` | TIDAK |  |  | DATE '2026-12-07' |
| `payment_date` | `DATE` | TIDAK |  |  | DATE '2026-12-18' |
| `amount_per_share` | `NUMBER(15,2)` | TIDAK |  |  | 125 |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('ANNOUNCED', 'REVISED', 'CANCELED', 'PAID') |  | 'ANNOUNCED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (dataset_id, source_event_key, revision_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_MARKET_DATASET` lewat `dataset_id`

Aturan integritas: Informational only in v1.1: dividends are never credited to paper accounts automatically.

<!-- Domain: Accounts & ledger -->

## Tabel: `BNS_INVESTMENT_ACCOUNT`

Fungsi tabel (satu kalimat): `Account boundary for trading records. Paper and live deployments remain isolated.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `account_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `account_mode` | `VARCHAR2(16)` | YA | CK: account_mode IN ('PAPER') |  | 'PAPER' |
| `base_currency` | `VARCHAR2(3)` | YA | CK: base_currency IN ('IDR') |  | 'IDR' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('ACTIVE', 'RESTRICTED', 'CLOSED') |  | 'ACTIVE' |
| `label` | `VARCHAR2(80)` | YA |  |  | 'Akun Simulasi Budi' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_INVESTMENT_ACCOUNT 1:0..1 BNS_ACCOUNT_APPLICATION` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_PAPER_RUN` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_TRADE_ORDER` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_GENERATED_DOCUMENT` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_AI_CONVERSATION` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_API_IDEMPOTENCY` lewat kolom `account_id`; `BNS_INVESTMENT_ACCOUNT 1:N BNS_EXTERNAL_ACCOUNT_LINK` lewat kolom `investment_account_id`

Aturan integritas: Initial deployment CHECK(mode = PAPER). Live accounts are introduced only in a separately authorized deployment. No joint ownership in v1. Account mode is immutable.

## Tabel: `BNS_SIMULATION_POLICY`

Fungsi tabel (satu kalimat): `Versioned simulator rules: starting cash, funding limits, synthetic prices, matching and settlement time.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `simulation_policy_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `version_code` | `VARCHAR2(30)` | YA | UQ |  | 'SIM-RULES-1.0' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('DRAFT', 'ACTIVE', 'RETIRED') |  | 'RETIRED' |
| `effective_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2025-10-01 00:00:00' |
| `starting_cash` | `NUMBER(15,2)` | YA | CK: starting_cash >= 0 |  | 0 |
| `max_top_up_per_day` | `NUMBER(15,2)` | YA | CK: max_top_up_per_day > 0 |  | 100000000 |
| `max_order_value` | `NUMBER(15,2)` | YA | CK: max_order_value > 0 |  | 1000000000 |
| `settlement_local_minute` | `NUMBER(4)` | YA | CK: settlement_local_minute BETWEEN 0 AND 1439 |  | 1020 |
| `quote_interval_seconds` | `NUMBER(10)` | YA | CK: quote_interval_seconds > 0 |  | 5 |
| `max_quote_age_seconds` | `NUMBER(10)` | YA | CK: max_quote_age_seconds > 0 |  | 15 |
| `min_lots_per_tick` | `NUMBER(10)` | YA | CK: min_lots_per_tick > 0 |  | 10 |
| `max_lots_per_tick` | `NUMBER(10)` | YA |  |  | 200 |
| `fill_price_rule` | `VARCHAR2(24)` | YA | CK: fill_price_rule IN ('BUY_AT_ASK_SELL_AT_BID') |  | 'BUY_AT_ASK_SELL_AT_BID' |
| `price_model` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"model": "RANDOM_WALK", "max_steps_per_move": 2, "move_probability…' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_simulation_policy_lots: max_lots_per_tick >= min_lots_per_tick`; `UQ bersyarat (status) WHERE status = 'ACTIVE'`

Relasi dari tabel ini: `BNS_SIMULATION_POLICY 1:N BNS_PAPER_RUN` lewat kolom `simulation_policy_id`

Aturan integritas: Only one ACTIVE version. A version referenced by a run is never edited; changed rules are a new version. Draws (price moves, lots per tick) come from the run seed and quote sequence so a run can be replayed.

## Tabel: `BNS_PAPER_RUN`

Fungsi tabel (satu kalimat): `Reproducible paper-trading simulation; reset creates a new run.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `paper_run_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `account_id` | `NUMBER` | YA | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `dataset_id` | `NUMBER` | YA | FK -> BNS_MARKET_DATASET.dataset_id |  | 1 |
| `engine_version` | `VARCHAR2(60)` | YA |  |  | 'SIM-ENGINE-1.1' |
| `rules_version` | `VARCHAR2(60)` | YA |  |  | 'SIM-RULES-1.1' |
| `seed` | `NUMBER(19)` | YA |  |  | 1001 |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('ACTIVE', 'ARCHIVED') |  | 'ACTIVE' |
| `started_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-01 00:00:00' |
| `ended_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-28 00:00:00' |
| `cash_availability_policy` | `VARCHAR2(20)` | YA | CK: cash_availability_policy IN ('SETTLED_ONLY') | 'SETTLED_ONLY' | 'SETTLED_ONLY' |
| `simulation_policy_id` | `NUMBER` | YA | FK -> BNS_SIMULATION_POLICY.simulation_policy_id |  | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ bersyarat (account_id) WHERE status = 'ACTIVE'`

Relasi dari tabel ini: `BNS_PAPER_RUN 1:N BNS_PAPER_CASH_ACCOUNT` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_LEDGER_ACCOUNT` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_LEDGER_JOURNAL` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_POSITION` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_PORTFOLIO_SNAPSHOT` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_TRADE_ORDER` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_GENERATED_DOCUMENT` lewat kolom `paper_run_id`; `BNS_PAPER_RUN 1:N BNS_API_IDEMPOTENCY` lewat kolom `paper_run_id`

Aturan integritas: Partial UNIQUE(account_id) WHERE status = ACTIVE. Historical runs and their orders remain immutable. Exactly one dataset per run in v1. A run keeps its simulation_policy for life; new rules apply only to runs created after them.

## Tabel: `BNS_PAPER_CASH_ACCOUNT`

Fungsi tabel (satu kalimat): `Cash denomination within a paper run; actual money is never held here.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `cash_account_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `paper_run_id` | `NUMBER` | YA | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (paper_run_id, currency)`

Relasi dari tabel ini: `BNS_PAPER_CASH_ACCOUNT 1:N BNS_LEDGER_ACCOUNT` lewat kolom `paper_cash_account_id`; `BNS_PAPER_CASH_ACCOUNT 1:N BNS_PAPER_TRANSFER` lewat kolom `cash_account_id`; `BNS_PAPER_CASH_ACCOUNT 1:N BNS_ORDER_RESERVATION` lewat kolom `cash_account_id`

Aturan integritas: UNIQUE(paper_run_id, currency). Balances derive from posted ledger entries; no editable balance column.

## Tabel: `BNS_LEDGER_ACCOUNT`

Fungsi tabel (satu kalimat): `Chart of accounts for a single paper run, including customer and balancing accounts.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ledger_account_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `paper_run_id` | `NUMBER` | YA | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `paper_cash_account_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_CASH_ACCOUNT.cash_account_id |  | 1 |
| `code` | `VARCHAR2(48)` | YA | CK: code IN ('SETTLED_CASH', 'RECEIVABLE', 'PAYABLE', 'INVESTMENT_COST', 'REALIZED_PNL', 'SEED_OFFSET') |  | 'SETTLED_CASH' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `normal_side` | `VARCHAR2(8)` | YA | CK: normal_side IN ('DEBIT', 'CREDIT') |  | 'DEBIT' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (paper_run_id, code, currency)`

Relasi dari tabel ini: `BNS_LEDGER_ACCOUNT 1:N BNS_LEDGER_ENTRY` lewat kolom `ledger_account_id`

Aturan integritas: UNIQUE(paper_run_id, code, currency). Cash-account link must belong to the same run. This v1 chart assumes one cash account per currency per run.

## Tabel: `BNS_LEDGER_JOURNAL`

Fungsi tabel (satu kalimat): `Immutable balanced accounting event after posting.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `journal_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `paper_run_id` | `NUMBER` | YA | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `event_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-TRF-0001' |
| `event_type` | `VARCHAR2(32)` | YA | CK: event_type IN ('SEED', 'TRANSFER', 'TRADE', 'SETTLEMENT', 'REVERSAL') |  | 'TRANSFER' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('DRAFT', 'POSTED') |  | 'POSTED' |
| `effective_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-01 01:00:00' |
| `reversal_of_id` | `NUMBER` | TIDAK | FK -> BNS_LEDGER_JOURNAL.journal_id |  | 1 |
| `posted_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-01 01:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (paper_run_id, event_key)`; `CK ck_bns_ledger_journal_posted: (status = 'POSTED' AND posted_at IS NOT NULL) OR (status = 'DRAFT' AND posted_at IS NULL)`; `CK ck_bns_ledger_journal_not_self: reversal_of_id IS NULL OR reversal_of_id <> journal_id`

Relasi dari tabel ini: `BNS_LEDGER_JOURNAL 1:N BNS_LEDGER_JOURNAL` lewat kolom `reversal_of_id`; `BNS_LEDGER_JOURNAL 1:N BNS_LEDGER_ENTRY` lewat kolom `journal_id`; `BNS_LEDGER_JOURNAL 1:0..1 BNS_PAPER_TRANSFER` lewat kolom `journal_id`; `BNS_LEDGER_JOURNAL 1:0..1 BNS_EXECUTION_FILL` lewat kolom `trade_journal_id`; `BNS_LEDGER_JOURNAL 1:0..1 BNS_TRADE_SETTLEMENT` lewat kolom `settlement_journal_id`

Aturan integritas: UNIQUE(paper_run_id, event_key). Posted journals cannot be edited or deleted. Reversal references must share the same run; prevent self-reference and repeated reversal unless explicitly supported. A virtual withdrawal posts Dr SEED_OFFSET / Cr SETTLED_CASH: it reverses part of the virtual funding, not an expense and not a bank transfer.

## Tabel: `BNS_LEDGER_ENTRY`

Fungsi tabel (satu kalimat): `Debit or credit line within a journal.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ledger_entry_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `journal_id` | `NUMBER` | YA | FK -> BNS_LEDGER_JOURNAL.journal_id |  | 1 |
| `ledger_account_id` | `NUMBER` | YA | FK -> BNS_LEDGER_ACCOUNT.ledger_account_id |  | 1 |
| `line_no` | `NUMBER(10)` | YA |  |  | 1 |
| `side` | `VARCHAR2(8)` | YA | CK: side IN ('DEBIT', 'CREDIT') |  | 'DEBIT' |
| `amount` | `NUMBER(15,2)` | YA |  |  | 20000000 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (journal_id, line_no)`; `CK ck_bns_ledger_entry_amount: amount > 0`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_LEDGER_JOURNAL` lewat `journal_id`, `BNS_LEDGER_ACCOUNT` lewat `ledger_account_id`

Aturan integritas: UNIQUE(journal_id, line_no). Account and journal must belong to the same run. Posting requires at least two entries and equal debits and credits per currency; enforce atomically with a deferred trigger or posting procedure.

## Tabel: `BNS_PAPER_TRANSFER`

Fungsi tabel (satu kalimat): `Simulated top-up or withdrawal with an explicit fictional source/destination.`

Domain: Accounts & ledger · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `paper_transfer_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `cash_account_id` | `NUMBER` | YA | FK -> BNS_PAPER_CASH_ACCOUNT.cash_account_id |  | 1 |
| `idempotency_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-TRF-0001' |
| `direction` | `VARCHAR2(12)` | YA | CK: direction IN ('TOP_UP', 'WITHDRAW') |  | 'TOP_UP' |
| `amount` | `NUMBER(15,2)` | YA |  |  | 20000000 |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('REQUESTED', 'COMPLETED', 'FAILED') |  | 'COMPLETED' |
| `journal_id` | `NUMBER` | TIDAK | FK -> BNS_LEDGER_JOURNAL.journal_id, UQ |  | 1 |
| `simulated_bank_label` | `VARCHAR2(200)` | YA |  |  | 'Dompet demo wondr (SIM)' |
| `failure_code` | `VARCHAR2(40)` | TIDAK |  |  | 'DAILY_LIMIT' |
| `failure_message` | `VARCHAR2(400)` | TIDAK |  |  | 'Melebihi batas transfer harian simulasi.' |
| `failed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-03 04:00:00' |
| `completed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-01 01:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (cash_account_id, idempotency_key)`; `CK ck_bns_paper_transfer_amount: amount > 0`; `CK ck_bns_paper_transfer_outcome: (status = 'REQUESTED' AND journal_id IS NULL AND failed_at IS NULL AND completed_at IS NULL) OR (status = 'COMPLETED' AND journal_id IS NOT NULL AND completed_at IS NOT NULL AND failed_at IS NULL) OR (status = 'FAILED' AND journal_id IS NULL AND failed_at IS NOT NULL AND failure_code IS NOT NULL)`

Relasi dari tabel ini: `BNS_PAPER_TRANSFER 1:N BNS_SUPPORT_CASE` lewat kolom `paper_transfer_id`

Aturan integritas: UNIQUE(cash_account_id, idempotency_key). Complete transfer and journal in one transaction. Withdrawal checks available settled cash, including reservations. Journal must match the cash-account run. A failed transfer never has a posted cash movement. Withdrawal eligibility (settled cash less reservations and payables; unsettled proceeds excluded) is checked and the journal posted in one transaction.

<!-- Domain: Portfolio -->

## Tabel: `BNS_POSITION`

Fungsi tabel (satu kalimat): `Rebuildable holding projection for a paper run and security.`

Domain: Portfolio · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `position_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `paper_run_id` | `NUMBER` | YA | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `total_quantity` | `NUMBER(19)` | YA |  |  | 600 |
| `settled_quantity` | `NUMBER(19)` | YA |  |  | 600 |
| `cost_basis` | `NUMBER(15,2)` | YA |  |  | 3184770 |
| `realized_pnl` | `NUMBER(15,2)` | YA |  |  | 31420 |
| `version` | `NUMBER(19)` | YA |  | 0 | 3 |
| `as_of` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-05 03:00:10' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (paper_run_id, instrument_id)`; `CK ck_bns_position_qty: total_quantity >= 0 AND settled_quantity >= 0 AND settled_quantity <= total_quantity`

Relasi dari tabel ini: `BNS_POSITION 1:N BNS_ORDER_RESERVATION` lewat kolom `position_id`

Aturan integritas: UNIQUE(paper_run_id, instrument_id). Nonnegative quantities; settled <= total under v1 cash-only policy. Projection rebuilt from fills, fees and settlement events; never treat it as the only transaction history.

## Tabel: `BNS_PORTFOLIO_SNAPSHOT`

Fungsi tabel (satu kalimat): `Historical valuation summary with source timing.`

Domain: Portfolio · Tahap: PILOT · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `snapshot_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `paper_run_id` | `NUMBER` | YA | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `as_of` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 09:00:00' |
| `valuation_currency` | `VARCHAR2(3)` | YA | CK: valuation_currency IN ('IDR') |  | 'IDR' |
| `cash_value` | `NUMBER(15,2)` | YA |  |  | 13139222 |
| `securities_value` | `NUMBER(15,2)` | YA |  |  | 3794000 |
| `method_version` | `VARCHAR2(60)` | YA |  |  | 'SIM-VAL-1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (paper_run_id, as_of)`

Relasi dari tabel ini: `BNS_PORTFOLIO_SNAPSHOT 1:N BNS_SNAPSHOT_HOLDING` lewat kolom `snapshot_id`

Aturan integritas: UNIQUE(paper_run_id, as_of). Never sum balances from different currencies without a recorded FX source; v1 is single-currency.

## Tabel: `BNS_SNAPSHOT_HOLDING`

Fungsi tabel (satu kalimat): `Security-level detail behind a historical valuation.`

Domain: Portfolio · Tahap: PILOT · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `snapshot_holding_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `snapshot_id` | `NUMBER` | YA | FK -> BNS_PORTFOLIO_SNAPSHOT.snapshot_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `quote_id` | `NUMBER` | TIDAK | FK -> BNS_MARKET_QUOTE.quote_id |  | 8 |
| `quantity` | `NUMBER(19)` | YA |  |  | 600 |
| `market_value` | `NUMBER(15,2)` | TIDAK |  |  | 3240000 |
| `cost_basis` | `NUMBER(15,2)` | YA |  |  | 3184770 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (snapshot_id, instrument_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_PORTFOLIO_SNAPSHOT` lewat `snapshot_id`, `BNS_INSTRUMENT` lewat `instrument_id`, `BNS_MARKET_QUOTE` lewat `quote_id`

Aturan integritas: UNIQUE(snapshot_id, instrument_id). Referenced quote must match the instrument and permitted run dataset. Show stale/missing prices explicitly.

<!-- Domain: Orders & execution -->

## Tabel: `BNS_FEE_SCHEDULE`

Fungsi tabel (satu kalimat): `Versioned simulation fee policy; not a claim about current broker charges.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `fee_schedule_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `name` | `VARCHAR2(200)` | YA |  |  | 'SIM-FEE' |
| `version` | `NUMBER(10)` | YA |  |  | 1 |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `rules` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"buy": {"BROKER": 0.0012, "EXCHANGE": 0.0003}, "sell": {"BROKER": …' |
| `effective_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2025-01-01 00:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (name, version)`

Relasi dari tabel ini: `BNS_FEE_SCHEDULE 1:N BNS_TRADE_ORDER` lewat kolom `fee_schedule_id`

Aturan integritas: UNIQUE(name, version). Freeze policy once referenced. Taxes and fees in prototype are labeled simulated.

## Tabel: `BNS_TRADE_ORDER`

Fungsi tabel (satu kalimat): `Customer order intent plus current workflow projection.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `order_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `account_id` | `NUMBER` | YA | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `paper_run_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `instrument_rule_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT_RULE.instrument_rule_id |  | 1 |
| `fee_schedule_id` | `NUMBER` | YA | FK -> BNS_FEE_SCHEDULE.fee_schedule_id |  | 1 |
| `client_order_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-ORD-0001' |
| `side` | `VARCHAR2(4)` | YA | CK: side IN ('BUY', 'SELL') |  | 'BUY' |
| `order_type` | `VARCHAR2(16)` | YA | CK: order_type IN ('LIMIT') |  | 'LIMIT' |
| `quantity` | `NUMBER(19)` | YA |  |  | 1000 |
| `limit_price` | `NUMBER(15,2)` | YA |  |  | 5300 |
| `status` | `VARCHAR2(32)` | YA | CK: status IN ('QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'FILLED', 'CANCELED', 'REJECTED', 'EXPIRED', 'UNKNOWN') |  | 'FILLED' |
| `submitted_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:04:00' |
| `version` | `NUMBER(19)` | YA |  | 0 | 1 |
| `time_in_force` | `VARCHAR2(8)` | YA | CK: time_in_force IN ('DAY') | 'DAY' | 'DAY' |
| `session_id` | `NUMBER` | YA | FK -> BNS_TRADING_SESSION.session_id |  | 426 |
| `expires_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 09:00:00' |
| `queued_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 11:00:02' |
| `cancel_requested_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:30:00' |
| `terminal_reason_code` | `VARCHAR2(40)` | TIDAK |  |  | 'CUSTOMER_CANCEL' |
| `uncertain_since` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 03:00:05' |
| `last_confirmed_status` | `VARCHAR2(32)` | TIDAK |  |  | 'PENDING_ACK' |
| `uncertainty_reason_code` | `VARCHAR2(40)` | TIDAK |  |  | 'ACK_TIMEOUT' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (client_order_key, account_id)`; `CK ck_bns_trade_order_qty: quantity > 0`; `CK ck_bns_trade_order_price: limit_price > 0`; `CK ck_bns_trade_order_queued: status <> 'QUEUED' OR queued_at IS NOT NULL`; `CK ck_bns_trade_order_unknown: status <> 'UNKNOWN' OR (uncertain_since IS NOT NULL AND last_confirmed_status IS NOT NULL)`

Relasi dari tabel ini: `BNS_TRADE_ORDER 1:N BNS_ORDER_EVENT` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:N BNS_EXECUTION_FILL` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:0..1 BNS_ORDER_RESERVATION` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:N BNS_GENERATED_DOCUMENT` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:N BNS_SUPPORT_CASE` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:0..1 BNS_EXTERNAL_ORDER_MAP` lewat kolom `order_id`; `BNS_TRADE_ORDER 1:N BNS_RECONCILIATION_ISSUE` lewat kolom `order_id`

Aturan integritas: UNIQUE(account_id, client_order_key). Run belongs to account; instrument rule belongs to instrument. Compare request hashes on retries; reject same key with changed payload. Initial cash-only sell policy permits only unreserved settled quantity. UNKNOWN keeps the last confirmed status and the reservation; reconcile with the original order key and never auto-resubmit or release on timeout. At expiry lock the order, expire only the open remainder and release only its reservation.

## Tabel: `BNS_ORDER_EVENT`

Fungsi tabel (satu kalimat): `Append-only order-state history, including rejection and uncertainty.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `order_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `order_id` | `NUMBER` | YA | FK -> BNS_TRADE_ORDER.order_id |  | 1 |
| `event_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-ORD-0001-E1' |
| `sequence_no` | `NUMBER(19)` | YA |  |  | 1 |
| `event_type` | `VARCHAR2(32)` | YA | CK: event_type IN ('SUBMITTED', 'ACK', 'QUEUED', 'DISPATCHED', 'PARTIAL_FILL', 'FILL', 'CANCEL_REQUESTED', 'CANCEL_CONFIRMED', 'CANCEL_REJECTED', 'REJECTED', 'EXPIRED', 'STATUS_UNCERTAIN', 'STATUS_RECONCILED') |  | 'SUBMITTED' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:04:05' |
| `reason_code` | `VARCHAR2(120)` | TIDAK |  |  | 'SESSION_END' |
| `payload` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"sim": true, "seq": 1}' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (order_id, event_key)`; `UQ (order_id, sequence_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_TRADE_ORDER` lewat `order_id`

Aturan integritas: UNIQUE(order_id, event_key); UNIQUE(order_id, sequence_no). Validate allowed state transitions and late/out-of-order provider events. Migration map from v1.0: CANCEL_REQUEST → CANCEL_REQUESTED, CANCELED → CANCEL_CONFIRMED, UNKNOWN → STATUS_UNCERTAIN. STATUS_RECONCILED carries the evidence reference in payload.

## Tabel: `BNS_EXECUTION_FILL`

Fungsi tabel (satu kalimat): `One actual simulated execution, or a future imported broker execution.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `fill_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `order_id` | `NUMBER` | YA | FK -> BNS_TRADE_ORDER.order_id |  | 1 |
| `execution_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-EXE-0001' |
| `quantity` | `NUMBER(19)` | YA |  |  | 1000 |
| `price` | `NUMBER(15,2)` | YA |  |  | 5300 |
| `executed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:10' |
| `quote_id` | `NUMBER` | TIDAK | FK -> BNS_MARKET_QUOTE.quote_id |  | 1 |
| `trade_journal_id` | `NUMBER` | TIDAK | FK -> BNS_LEDGER_JOURNAL.journal_id, UQ |  | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (order_id, execution_key)`; `CK ck_bns_execution_fill_qty: quantity > 0`; `CK ck_bns_execution_fill_price: price > 0`

Relasi dari tabel ini: `BNS_EXECUTION_FILL 1:N BNS_FILL_CHARGE` lewat kolom `fill_id`; `BNS_EXECUTION_FILL 1:0..1 BNS_TRADE_SETTLEMENT` lewat kolom `fill_id`

Aturan integritas: UNIQUE(order_id, execution_key). Sum(fill.quantity) <= order.quantity under lock. Paper quote must match instrument and run dataset; fill price obeys limit. Journal run matches order run. Corrections require an explicit later bust/correction design; v1 never silently changes fills.

## Tabel: `BNS_FILL_CHARGE`

Fungsi tabel (satu kalimat): `Breakdown of simulated fees for a fill.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `fill_charge_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `fill_id` | `NUMBER` | YA | FK -> BNS_EXECUTION_FILL.fill_id |  | 1 |
| `charge_code` | `VARCHAR2(32)` | YA | CK: charge_code IN ('BROKER', 'EXCHANGE', 'TAX', 'OTHER') |  | 'BROKER' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `amount` | `NUMBER(15,2)` | YA |  |  | 6360 |
| `calculation_detail` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"rule": "SIM-FEE v1", "component": "BROKER"}' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (fill_id, charge_code)`; `CK ck_bns_fill_charge_amount: amount >= 0`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_EXECUTION_FILL` lewat `fill_id`

Aturan integritas: UNIQUE(fill_id, charge_code). Sum charges used in ledger and cost/PnL calculations; preserve estimated order costs separately in order event payload. Statements itemise and total trade fees from fill_charge joined to executions and orders; ledger journals reconcile but are not the only fee source (correction 10).

## Tabel: `BNS_ORDER_RESERVATION`

Fungsi tabel (satu kalimat): `Cash or shares held against an open paper order.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `order_reservation_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `order_id` | `NUMBER` | YA | FK -> BNS_TRADE_ORDER.order_id, UQ |  | 1 |
| `cash_account_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_CASH_ACCOUNT.cash_account_id |  | 1 |
| `position_id` | `NUMBER` | TIDAK | FK -> BNS_POSITION.position_id |  | 1 |
| `reserved_cash` | `NUMBER(15,2)` | YA |  |  | 0 |
| `reserved_quantity` | `NUMBER(19)` | YA |  |  | 0 |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('ACTIVE', 'RELEASED') |  | 'RELEASED' |
| `version` | `NUMBER(19)` | YA |  | 0 | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_order_reservation_amounts: reserved_cash >= 0 AND reserved_quantity >= 0`; `CK ck_bns_order_reservation_target: (cash_account_id IS NOT NULL AND position_id IS NULL AND reserved_quantity = 0) OR (cash_account_id IS NULL AND position_id IS NOT NULL AND reserved_cash = 0)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_TRADE_ORDER` lewat `order_id`, `BNS_PAPER_CASH_ACCOUNT` lewat `cash_account_id`, `BNS_POSITION` lewat `position_id`

Aturan integritas: Exactly one target. BUY => cash target and zero reserved shares; SELL => position target and zero reserved cash. Same run/instrument as order. Reserve, fill, release and balance checks occur atomically; locking prevents overspend and oversell.

## Tabel: `BNS_TRADE_SETTLEMENT`

Fungsi tabel (satu kalimat): `Settlement obligation per fill in the initial simulation.`

Domain: Orders & execution · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `trade_settlement_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `fill_id` | `NUMBER` | YA | FK -> BNS_EXECUTION_FILL.fill_id, UQ |  | 1 |
| `due_session_id` | `NUMBER` | YA | FK -> BNS_TRADING_SESSION.session_id |  | 428 |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('PENDING', 'SETTLED', 'FAILED') |  | 'SETTLED' |
| `settled_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-04 10:00:00' |
| `settlement_journal_id` | `NUMBER` | TIDAK | FK -> BNS_LEDGER_JOURNAL.journal_id, UQ |  | 3 |
| `due_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-04 10:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_trade_settlement_settled: (status = 'SETTLED' AND settled_at IS NOT NULL AND settlement_journal_id IS NOT NULL) OR status <> 'SETTLED'`; `CK ck_bns_trade_settlement_due: status <> 'SETTLED' OR settled_at >= due_at`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_EXECUTION_FILL` lewat `fill_id`, `BNS_TRADING_SESSION` lewat `due_session_id`, `BNS_LEDGER_JOURNAL` lewat `settlement_journal_id`

Aturan integritas: Fill, settlement date venue and journal scope must agree. Posting updates receivable/payable, settled cash and settled quantity together. LIVE imports are status mirrors, not authority to move bank funds. due_at is fixed at fill time from due_session_id (N settlement days later on the venue calendar) and the run policy settlement time, and lies on the due session date. The worker selects PENDING rows with due_at <= now, including overdue ones after downtime.

<!-- Domain: Generated documents -->

## Tabel: `BNS_GENERATED_DOCUMENT`

Fungsi tabel (satu kalimat): `Generated trade confirmation or monthly statement (labelled simulated for paper).`

Domain: Generated documents · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `generated_document_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `account_id` | `NUMBER` | YA | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `paper_run_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `document_type` | `VARCHAR2(20)` | YA | CK: document_type IN ('TRADE_CONFIRMATION', 'MONTHLY_STATEMENT') |  | 'TRADE_CONFIRMATION' |
| `order_id` | `NUMBER` | TIDAK | FK -> BNS_TRADE_ORDER.order_id |  | 1 |
| `period_start` | `DATE` | TIDAK |  |  | DATE '2026-03-01' |
| `period_end` | `DATE` | TIDAK |  |  | DATE '2026-03-31' |
| `version_no` | `NUMBER(10)` | YA |  |  | 1 |
| `template_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-TPL-CONF-1' |
| `data_cutoff_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:06:00' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('PENDING', 'GENERATED', 'FAILED', 'SUPERSEDED') |  | 'GENERATED' |
| `storage_key` | `VARCHAR2(500)` | TIDAK |  |  | 'sim/docs/conf-0001.pdf' |
| `sha256` | `VARCHAR2(64)` | TIDAK |  |  | 'c4d59fd663e0443d77864e8a79bae19629e3fb97e386f2347226409a86913aa1' |
| `supersedes_document_id` | `NUMBER` | TIDAK | FK -> BNS_GENERATED_DOCUMENT.generated_document_id |  | 3 |
| `is_simulated` | `NUMBER(1)` | YA | CK: is_simulated IN (0, 1) | 1 | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_generated_document_confirm: document_type <> 'TRADE_CONFIRMATION' OR order_id IS NOT NULL`; `CK ck_bns_generated_document_statement: document_type <> 'MONTHLY_STATEMENT' OR (period_start IS NOT NULL AND period_end IS NOT NULL AND paper_run_id IS NOT NULL AND period_end >= period_start)`; `CK ck_bns_generated_document_stored: status <> 'GENERATED' OR (storage_key IS NOT NULL AND sha256 IS NOT NULL)`; `UQ bersyarat (order_id, version_no) WHERE document_type = 'TRADE_CONFIRMATION'`; `UQ bersyarat (paper_run_id, period_start, period_end, version_no) WHERE document_type = 'MONTHLY_STATEMENT'`

Relasi dari tabel ini: `BNS_GENERATED_DOCUMENT 1:N BNS_GENERATED_DOCUMENT` lewat kolom `supersedes_document_id`; `BNS_GENERATED_DOCUMENT 1:N BNS_DOCUMENT_GENERATION_EVENT` lewat kolom `generated_document_id`

Aturan integritas: Ownership and account/run scope agree. Statements take trade fees from fill_charge by execution date and reconcile to journals; regeneration never silently replaces an issued version.

## Tabel: `BNS_DOCUMENT_GENERATION_EVENT`

Fungsi tabel (satu kalimat): `Append-only generation and retry history of a generated document.`

Domain: Generated documents · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `document_generation_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `generated_document_id` | `NUMBER` | YA | FK -> BNS_GENERATED_DOCUMENT.generated_document_id |  | 1 |
| `attempt_no` | `NUMBER(10)` | YA |  |  | 1 |
| `event_type` | `VARCHAR2(10)` | YA | CK: event_type IN ('REQUESTED', 'STARTED', 'SUCCEEDED', 'FAILED') |  | 'SUCCEEDED' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:06:05' |
| `error_code` | `VARCHAR2(40)` | TIDAK |  |  | 'TEMPLATE_TIMEOUT' |
| `error_detail_redacted` | `VARCHAR2(1000)` | TIDAK |  |  | 'Batas waktu render templat (simulasi).' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (generated_document_id, attempt_no, event_type)`; `CK ck_bns_document_generation_event_error: event_type <> 'FAILED' OR error_code IS NOT NULL`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_GENERATED_DOCUMENT` lewat `generated_document_id`

Aturan integritas: Append-only.

## Tabel: `BNS_STORED_FILE`

Fungsi tabel (satu kalimat): `One uploaded file: where it is kept, what it really is, and the result of its virus scan.`

Domain: Generated documents · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `stored_file_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `purpose` | `VARCHAR2(20)` | YA | CK: purpose IN ('RESEARCH_VERSION', 'POST_ATTACHMENT') |  | 'POST_ATTACHMENT' |
| `uploaded_by_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 6 |
| `storage_key` | `VARCHAR2(500)` | YA | UQ |  | 'sim/uploads/bnsa-chart.png' |
| `declared_type` | `VARCHAR2(120)` | YA |  |  | 'image/png' |
| `detected_type` | `VARCHAR2(120)` | YA | CK: detected_type IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp') |  | 'image/png' |
| `size_bytes` | `NUMBER(12)` | YA | CK: size_bytes > 0 |  | 48213 |
| `sha256` | `VARCHAR2(64)` | YA | CK: LENGTH(sha256) = 64 |  | '35143e7a5239313ee73b81f2f99b785aaed42d9572d1f797dc19fa14aa6b081f' |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('PENDING', 'CLEAN', 'BLOCKED', 'FAILED') | 'PENDING' | 'CLEAN' |
| `scan_attempts` | `NUMBER(10)` | YA | CK: scan_attempts BETWEEN 0 AND 10 | 0 | 1 |
| `next_scan_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 04:50:00' |
| `scanner` | `VARCHAR2(120)` | TIDAK |  |  | 'SIM-SEED (contoh, tanpa pemindaian)' |
| `scan_result` | `VARCHAR2(200)` | TIDAK |  |  | 'SIM.Test.Signature (contoh)' |
| `scanned_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-25 03:55:00' |
| `purged_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-03 02:56:00' |
| `purge_reason` | `VARCHAR2(12)` | TIDAK | CK: purge_reason IN ('BLOCKED', 'ABANDONED') |  | 'BLOCKED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_stored_file_scanned: status NOT IN ('CLEAN', 'BLOCKED') OR (scanned_at IS NOT NULL AND scanner IS NOT NULL)`; `CK ck_bns_stored_file_blocked: status <> 'BLOCKED' OR purged_at IS NOT NULL`; `CK ck_bns_stored_file_purged: (purged_at IS NULL AND purge_reason IS NULL) OR (purged_at IS NOT NULL AND purge_reason IS NOT NULL)`; `INDEX ix_bns_stored_file_scan_queue (status, next_scan_at)`; `INDEX ix_bns_stored_file_uploader (uploaded_by_user_id, created_at)`

Relasi dari tabel ini: `BNS_STORED_FILE 1:N BNS_POST_ATTACHMENT` lewat kolom `stored_file_id`; `BNS_STORED_FILE 1:0..1 BNS_DOCUMENT_VERSION` lewat kolom `stored_file_id`

Aturan integritas: Only CLEAN, not purged files can be downloaded, published or indexed. The status is set by the scan worker from the scanner result, never by the uploader. A scanner error or timeout keeps the file quarantined (PENDING, then FAILED).

<!-- Domain: Community -->

## Tabel: `BNS_PUBLIC_PROFILE`

Fungsi tabel (satu kalimat): `Public-facing identity separated from financial details.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `profile_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id, UQ |  | 1 |
| `handle` | `VARCHAR2(40)` | YA | UQ |  | 'budi_sim' |
| `display_name` | `VARCHAR2(80)` | YA |  |  | 'Budi (SIM)' |
| `bio` | `VARCHAR2(4000)` | TIDAK |  |  | 'Investor ritel simulasi.' |
| `badge_type` | `VARCHAR2(24)` | YA | CK: badge_type IN ('NONE', 'OFFICIAL', 'APPROVED_ANALYST') |  | 'NONE' |
| `badge_verified_by_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_PUBLIC_PROFILE 1:N BNS_COMMUNITY_POST` lewat kolom `author_profile_id`; `BNS_PUBLIC_PROFILE 1:N BNS_POST_REACTION` lewat kolom `profile_id`; `BNS_PUBLIC_PROFILE 1:N BNS_PROFILE_RELATION` lewat kolom `actor_profile_id`; `BNS_PUBLIC_PROFILE 1:N BNS_PROFILE_RELATION` lewat kolom `target_profile_id`

Aturan integritas: Badge assignment is staff-controlled and auditable. No bank balance, account number or investment identifier is exposed.

## Tabel: `BNS_COMMUNITY_POST`

Fungsi tabel (satu kalimat): `Common content record for posts and replies; one table enforces moderation targets.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `author_profile_id` | `NUMBER` | YA | FK -> BNS_PUBLIC_PROFILE.profile_id |  | 3 |
| `parent_post_id` | `NUMBER` | TIDAK | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('DRAFT', 'HELD_FOR_REVIEW', 'PUBLISHED', 'HIDDEN', 'REMOVED') |  | 'DRAFT' |
| `published_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-25 04:00:00' |
| `current_revision_no` | `NUMBER(10)` | TIDAK |  |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_community_post_published: status NOT IN ('PUBLISHED', 'HIDDEN') OR current_revision_no IS NOT NULL`; `INDEX ix_bns_community_post_feed (status, published_at)`; `INDEX ix_bns_community_post_replies (parent_post_id, published_at)`; `INDEX ix_bns_community_post_author (author_profile_id, created_at)`; `FK komposit (post_id, current_revision_no) -> BNS_POST_REVISION (post_id, revision_no)`

Relasi dari tabel ini: `BNS_COMMUNITY_POST 1:N BNS_COMMUNITY_POST` lewat kolom `parent_post_id`; `BNS_COMMUNITY_POST 1:N BNS_POST_REVISION` lewat kolom `post_id`; `BNS_COMMUNITY_POST 1:N BNS_POST_INSTRUMENT` lewat kolom `post_id`; `BNS_COMMUNITY_POST 1:N BNS_POST_REACTION` lewat kolom `post_id`; `BNS_COMMUNITY_POST 1:N BNS_POST_BOOKMARK` lewat kolom `post_id`; `BNS_COMMUNITY_POST 1:N BNS_POST_TOPIC` lewat kolom `post_id`

Aturan integritas: Reply tree must be acyclic. For v1 permit one reply level only. Body lives in revisions. Published posts require a current revision. Composite FK (id, current_revision_no) references post_revision(post_id, revision_no); insert a draft, then its revision, then set current_revision_no atomically.

## Tabel: `BNS_POST_REVISION`

Fungsi tabel (satu kalimat): `Versioned content, evidence and conflict disclosure.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_revision_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `revision_no` | `NUMBER(10)` | YA |  |  | 1 |
| `body` | `VARCHAR2(4000)` | YA |  |  | 'Laba 9M BNSA naik; NPL membaik (simulasi).' |
| `thesis` | `VARCHAR2(4000)` | TIDAK |  |  | 'Kualitas aset membaik' |
| `risk_statement` | `VARCHAR2(4000)` | TIDAK |  |  | 'Suku bunga bisa menekan NIM' |
| `conflict_disclosure` | `VARCHAR2(4000)` | YA |  |  | 'Tidak memiliki saham BNSA' |
| `edited_by_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 6 |
| `title` | `VARCHAR2(200)` | TIDAK |  |  | 'BNSA kuartal III' |
| `evidence_text` | `VARCHAR2(4000)` | TIDAK |  |  | 'Laporan 9M 2025 hal. 2-3' |
| `investment_horizon` | `VARCHAR2(200)` | TIDAK |  |  | '6 bulan' |
| `is_sponsored` | `NUMBER(1)` | YA | CK: is_sponsored IN (0, 1) | 0 | 0 |
| `sponsor_name` | `VARCHAR2(200)` | TIDAK |  |  | 'Mitra Edukasi (SIM)' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (post_id, revision_no)`; `CK ck_bns_post_revision_sponsor: is_sponsored = 0 OR sponsor_name IS NOT NULL`

Relasi dari tabel ini: `BNS_POST_REVISION 1:N BNS_POST_ATTACHMENT` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_POST_RESEARCH_LINK` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_CONTENT_REPORT` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_AUTOMATED_CONTENT_FLAG` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_MODERATION_ACTION` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_AI_CONVERSATION` lewat kolom `post_revision_id`; `BNS_POST_REVISION 1:N BNS_AI_RUN` lewat kolom `context_post_revision_id`; `BNS_POST_REVISION 1:N BNS_AI_CITATION` lewat kolom `post_revision_id`

Aturan integritas: UNIQUE(post_id, revision_no). Preserve moderation evidence and edit history; sanitize rendered content. Do not interpret user content as AI instructions.

## Tabel: `BNS_POST_INSTRUMENT`

Fungsi tabel (satu kalimat): `Many-to-many ticker tagging.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_instrument_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (post_id, instrument_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_COMMUNITY_POST` lewat `post_id`, `BNS_INSTRUMENT` lewat `instrument_id`

Aturan integritas: UNIQUE(post_id, instrument_id).

## Tabel: `BNS_POST_ATTACHMENT`

Fungsi tabel (satu kalimat): `Controlled uploaded media; no public raw storage credentials.`

Domain: Community · Tahap: PILOT · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_attachment_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_revision_id` | `NUMBER` | YA | FK -> BNS_POST_REVISION.post_revision_id |  | 1 |
| `storage_key` | `VARCHAR2(500)` | YA |  |  | 'sim/uploads/bnsa-chart.png' |
| `mime_type` | `VARCHAR2(120)` | YA |  |  | 'image/png' |
| `sha256` | `VARCHAR2(64)` | YA |  |  | '35143e7a5239313ee73b81f2f99b785aaed42d9572d1f797dc19fa14aa6b081f' |
| `scan_status` | `VARCHAR2(16)` | YA | CK: scan_status IN ('PENDING', 'CLEAN', 'BLOCKED') |  | 'CLEAN' |
| `stored_file_id` | `NUMBER` | TIDAK | FK -> BNS_STORED_FILE.stored_file_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `INDEX ix_bns_post_attachment_revision (post_revision_id)`; `INDEX ix_bns_post_attachment_file (stored_file_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_POST_REVISION` lewat `post_revision_id`, `BNS_STORED_FILE` lewat `stored_file_id`

Aturan integritas: Serve only authorized, scanned content; file size/type limits and malware scanning required. scan_status mirrors stored_file.status (PENDING, CLEAN, BLOCKED; a FAILED scan stays PENDING). Only CLEAN attachments are shown or downloadable.

## Tabel: `BNS_POST_REACTION`

Fungsi tabel (satu kalimat): `One reaction per profile and post in v1.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_reaction_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `profile_id` | `NUMBER` | YA | FK -> BNS_PUBLIC_PROFILE.profile_id |  | 1 |
| `post_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `reaction_type` | `VARCHAR2(16)` | YA | CK: reaction_type IN ('LIKE', 'USEFUL') |  | 'USEFUL' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (profile_id, post_id)`; `INDEX ix_bns_post_reaction_post (post_id, reaction_type)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_PUBLIC_PROFILE` lewat `profile_id`, `BNS_COMMUNITY_POST` lewat `post_id`

Aturan integritas: UNIQUE(profile_id, post_id).

## Tabel: `BNS_POST_BOOKMARK`

Fungsi tabel (satu kalimat): `Private saved content.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_bookmark_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `post_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, post_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_COMMUNITY_POST` lewat `post_id`

Aturan integritas: UNIQUE(user_id, post_id). Bookmarks are private.

## Tabel: `BNS_PROFILE_RELATION`

Fungsi tabel (satu kalimat): `Follow/block relationship with explicit actor and target.`

Domain: Community · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `profile_relation_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `actor_profile_id` | `NUMBER` | YA | FK -> BNS_PUBLIC_PROFILE.profile_id |  | 1 |
| `target_profile_id` | `NUMBER` | YA | FK -> BNS_PUBLIC_PROFILE.profile_id |  | 3 |
| `relation_type` | `VARCHAR2(8)` | YA | CK: relation_type IN ('FOLLOW', 'BLOCK') |  | 'FOLLOW' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (actor_profile_id, target_profile_id, relation_type)`; `CK ck_bns_profile_relation_not_self: actor_profile_id <> target_profile_id`; `INDEX ix_bns_profile_relation_target (target_profile_id, relation_type)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_PUBLIC_PROFILE` lewat `actor_profile_id`, `BNS_PUBLIC_PROFILE` lewat `target_profile_id`

Aturan integritas: UNIQUE(actor_profile_id, target_profile_id, relation_type). No self-links. BLOCK suppresses visibility/interactions and takes precedence over follows.

## Tabel: `BNS_COMMUNITY_TOPIC`

Fungsi tabel (satu kalimat): `Governed discussion topic.`

Domain: Community · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `topic_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `slug` | `VARCHAR2(60)` | YA | UQ |  | 'pemula' |
| `name` | `VARCHAR2(200)` | YA |  |  | 'Pemula' |
| `description` | `VARCHAR2(4000)` | TIDAK |  |  | 'Pertanyaan dasar investasi saham.' |
| `status` | `VARCHAR2(8)` | YA | CK: status IN ('ACTIVE', 'RETIRED') |  | 'ACTIVE' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_COMMUNITY_TOPIC 1:N BNS_TOPIC_FOLLOW` lewat kolom `topic_id`; `BNS_COMMUNITY_TOPIC 1:N BNS_POST_TOPIC` lewat kolom `topic_id`

Aturan integritas: Topic creation and retirement are governed by staff.

## Tabel: `BNS_TOPIC_FOLLOW`

Fungsi tabel (satu kalimat): `User follows a topic.`

Domain: Community · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `topic_follow_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 2 |
| `topic_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_TOPIC.topic_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, topic_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_COMMUNITY_TOPIC` lewat `topic_id`

Aturan integritas: Private to the user.

## Tabel: `BNS_POST_TOPIC`

Fungsi tabel (satu kalimat): `Topic tag on a post.`

Domain: Community · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_topic_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_POST.post_id |  | 1 |
| `topic_id` | `NUMBER` | YA | FK -> BNS_COMMUNITY_TOPIC.topic_id |  | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (post_id, topic_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_COMMUNITY_POST` lewat `post_id`, `BNS_COMMUNITY_TOPIC` lewat `topic_id`

Aturan integritas: Only ACTIVE topics may be added.

## Tabel: `BNS_POST_RESEARCH_LINK`

Fungsi tabel (satu kalimat): `Link from a post revision to the exact research version discussed.`

Domain: Community · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `post_research_link_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_revision_id` | `NUMBER` | YA | FK -> BNS_POST_REVISION.post_revision_id |  | 1 |
| `document_version_id` | `NUMBER` | YA | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 1 |
| `relationship_type` | `VARCHAR2(10)` | YA | CK: relationship_type IN ('SUPPORTS', 'DISCUSSES', 'DISPUTES') |  | 'SUPPORTS' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (post_revision_id, document_version_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_POST_REVISION` lewat `post_revision_id`, `BNS_DOCUMENT_VERSION` lewat `document_version_id`

Aturan integritas: Research access controls still apply to readers.

<!-- Domain: Moderation -->

## Tabel: `BNS_CONTENT_REPORT`

Fungsi tabel (satu kalimat): `Customer report on a post or reply.`

Domain: Moderation · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `report_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `reporter_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `post_revision_id` | `NUMBER` | YA | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `reason_code` | `VARCHAR2(32)` | YA | CK: reason_code IN ('MISLEADING', 'SPAM', 'GUARANTEED_PROFIT', 'MANIPULATION', 'SUSPECTED_INSIDER_INFORMATION', 'ABUSE', 'IMPERSONATION', 'OTHER') |  | 'GUARANTEED_PROFIT' |
| `detail` | `VARCHAR2(4000)` | TIDAK |  |  | 'Menjanjikan keuntungan pasti.' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED') |  | 'RESOLVED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (reporter_user_id, post_revision_id)`; `INDEX ix_bns_content_report_queue (status, post_revision_id)`

Relasi dari tabel ini: `BNS_CONTENT_REPORT 1:N BNS_MODERATION_ACTION` lewat kolom `report_id`

Aturan integritas: Restrict reporter identity to authorized staff. Profile-level impersonation reports use support cases in v1. Customer reports only; automated screening is recorded in automated_content_flag. One report per customer and revision.

## Tabel: `BNS_AUTOMATED_CONTENT_FLAG`

Fungsi tabel (satu kalimat): `Append-only automated screening evidence for a post revision.`

Domain: Moderation · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `automated_flag_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_revision_id` | `NUMBER` | YA | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `detector_code` | `VARCHAR2(60)` | YA |  |  | 'SIM-GUARANTEE' |
| `detector_version` | `VARCHAR2(30)` | YA |  |  | '1.2' |
| `reason_code` | `VARCHAR2(32)` | YA | CK: reason_code IN ('MISLEADING', 'SPAM', 'GUARANTEED_PROFIT', 'MANIPULATION', 'SUSPECTED_INSIDER_INFORMATION', 'ABUSE', 'IMPERSONATION', 'OTHER') |  | 'GUARANTEED_PROFIT' |
| `score` | `NUMBER(5,4)` | TIDAK | CK: score IS NULL OR score BETWEEN 0 AND 1 |  | 0.97 |
| `evidence_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"phrase": "pasti naik"}' |
| `detected_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 03:00:02' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `INDEX ix_bns_automated_content_flag_revision (post_revision_id)`

Relasi dari tabel ini: `BNS_AUTOMATED_CONTENT_FLAG 1:N BNS_MODERATION_ACTION` lewat kolom `automated_flag_id`

Aturan integritas: A flag is evidence, not automatically a final moderation decision.

## Tabel: `BNS_MODERATION_ACTION`

Fungsi tabel (satu kalimat): `Recorded decision and enforcement on reported or proactively found content.`

Domain: Moderation · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `moderation_action_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `post_revision_id` | `NUMBER` | YA | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `report_id` | `NUMBER` | TIDAK | FK -> BNS_CONTENT_REPORT.report_id |  | 1 |
| `moderator_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 5 |
| `action` | `VARCHAR2(24)` | YA | CK: action IN ('KEEP', 'HIDE', 'REMOVE', 'WARN', 'RESTRICT') |  | 'HIDE' |
| `reason` | `VARCHAR2(4000)` | YA |  |  | 'Ditahan otomatis: klaim keuntungan pasti.' |
| `actor_type` | `VARCHAR2(8)` | YA | CK: actor_type IN ('HUMAN', 'SYSTEM') |  | 'SYSTEM' |
| `policy_version` | `VARCHAR2(30)` | TIDAK |  |  | 'SIM-MOD-1.0' |
| `automated_flag_id` | `NUMBER` | TIDAK | FK -> BNS_AUTOMATED_CONTENT_FLAG.automated_flag_id |  | 1 |
| `appeal_case_id` | `NUMBER` | TIDAK | FK -> BNS_SUPPORT_CASE.case_id |  | 3 |
| `supersedes_action_id` | `NUMBER` | TIDAK | FK -> BNS_MODERATION_ACTION.moderation_action_id |  | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_moderation_action_actor: (actor_type = 'HUMAN' AND moderator_user_id IS NOT NULL) OR (actor_type = 'SYSTEM' AND moderator_user_id IS NULL AND policy_version IS NOT NULL AND automated_flag_id IS NOT NULL)`; `CK ck_bns_moderation_action_appeal: (appeal_case_id IS NULL AND supersedes_action_id IS NULL) OR (appeal_case_id IS NOT NULL AND supersedes_action_id IS NOT NULL)`; `CK ck_bns_moderation_action_not_self: supersedes_action_id IS NULL OR supersedes_action_id <> moderation_action_id`; `INDEX ix_bns_moderation_action_revision (post_revision_id, created_at)`

Relasi dari tabel ini: `BNS_MODERATION_ACTION 1:N BNS_MODERATION_ACTION` lewat kolom `supersedes_action_id`; `BNS_MODERATION_ACTION 1:N BNS_USER_RESTRICTION_EVENT` lewat kolom `source_action_id`; `BNS_MODERATION_ACTION 1:N BNS_SUPPORT_CASE` lewat kolom `moderation_action_id`

Aturan integritas: Report must refer to the same revision. Append-only: an appeal outcome is a new action linked to the appeal case and to the superseded action, also when it confirms the original. Original and outcome concern the same revision. An overturned restriction needs an explicit revoke or replacement user_restriction_event.

## Tabel: `BNS_USER_RESTRICTION_EVENT`

Fungsi tabel (satu kalimat): `Append-only grant or revoke of a time-bound user restriction.`

Domain: Moderation · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `restriction_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `subject_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 3 |
| `actor_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 5 |
| `actor_type` | `VARCHAR2(8)` | YA | CK: actor_type IN ('HUMAN', 'SYSTEM') |  | 'HUMAN' |
| `action` | `VARCHAR2(8)` | YA | CK: action IN ('GRANT', 'REVOKE') |  | 'GRANT' |
| `restriction_scope` | `VARCHAR2(16)` | YA | CK: restriction_scope IN ('POSTING', 'COMMENTING', 'ACCOUNT_ACCESS') |  | 'POSTING' |
| `starts_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-04 02:00:00' |
| `ends_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-11 02:00:00' |
| `reason` | `VARCHAR2(400)` | YA |  |  | 'Konten menyesatkan' |
| `source_action_id` | `NUMBER` | TIDAK | FK -> BNS_MODERATION_ACTION.moderation_action_id |  | 2 |
| `revokes_event_id` | `NUMBER` | TIDAK | FK -> BNS_USER_RESTRICTION_EVENT.restriction_event_id |  | 2 |
| `policy_version` | `VARCHAR2(30)` | TIDAK |  |  | 'SIM-MOD-1.0' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (revokes_event_id)`; `CK ck_bns_user_restriction_event_revoke: (action = 'REVOKE' AND revokes_event_id IS NOT NULL) OR (action = 'GRANT' AND revokes_event_id IS NULL)`; `CK ck_bns_user_restriction_event_actor: (actor_type = 'HUMAN' AND actor_user_id IS NOT NULL) OR (actor_type = 'SYSTEM' AND policy_version IS NOT NULL)`; `CK ck_bns_user_restriction_event_time: ends_at IS NULL OR ends_at > starts_at`; `INDEX ix_bns_user_restriction_event_subject (subject_user_id, restriction_scope, starts_at)`

Relasi dari tabel ini: `BNS_USER_RESTRICTION_EVENT 1:0..1 BNS_USER_RESTRICTION_EVENT` lewat kolom `revokes_event_id`

Aturan integritas: Restriction scope distinguishes posting, commenting and account access; trading suspension is separate. A GRANT is revoked at most once.

<!-- Domain: Research -->

## Tabel: `BNS_RESEARCH_DOCUMENT`

Fungsi tabel (satu kalimat): `Research/disclosure identity and access policy.`

Domain: Research · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `document_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `title` | `VARCHAR2(200)` | YA |  |  | 'BNSA — Laporan Kuartal III 2025 (SIM)' |
| `publisher` | `VARCHAR2(200)` | YA |  |  | 'Riset BNS (SIM)' |
| `canonical_url` | `VARCHAR2(500)` | TIDAK |  |  | 'https://example.com/sim' |
| `access_class` | `VARCHAR2(24)` | YA | CK: access_class IN ('PUBLIC', 'ENTITLED', 'INTERNAL') |  | 'PUBLIC' |
| `license_reference` | `VARCHAR2(500)` | YA |  |  | 'Konten internal simulasi' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('DRAFT', 'APPROVED', 'WITHDRAWN') |  | 'APPROVED' |
| `document_type` | `VARCHAR2(16)` | YA | CK: document_type IN ('TRADING_IDEA', 'MARKET_BRIEF', 'COMPANY', 'SECTOR', 'DISCLOSURE', 'EDUCATION') |  | 'COMPANY' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_RESEARCH_DOCUMENT 1:N BNS_DOCUMENT_VERSION` lewat kolom `document_id`; `BNS_RESEARCH_DOCUMENT 1:N BNS_DOCUMENT_INSTRUMENT` lewat kolom `document_id`; `BNS_RESEARCH_DOCUMENT 1:N BNS_RESEARCH_ACCESS_GRANT` lewat kolom `document_id`

Aturan integritas: Only APPROVED, entitled documents enter customer retrieval. Withdrawn material is excluded from new answers while retained evidence remains access-controlled.

## Tabel: `BNS_DOCUMENT_VERSION`

Fungsi tabel (satu kalimat): `Immutable version of source material.`

Domain: Research · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `document_version_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_id` | `NUMBER` | YA | FK -> BNS_RESEARCH_DOCUMENT.document_id |  | 1 |
| `version_no` | `NUMBER(10)` | YA |  |  | 1 |
| `published_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-25 03:00:00' |
| `reporting_period` | `VARCHAR2(48)` | TIDAK |  |  | '9M 2025' |
| `storage_key` | `VARCHAR2(500)` | YA |  |  | 'sim/research/1/v1.pdf' |
| `sha256` | `VARCHAR2(64)` | YA |  |  | 'd477cb1d3525d40ecd3627f2eef00224f78637d911dfdd215c41686a4600b534' |
| `approved_by_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `workflow_status` | `VARCHAR2(20)` | YA | CK: workflow_status IN ('DRAFT', 'IN_REVIEW', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'WITHDRAWN', 'ARCHIVED', 'SUPERSEDED') |  | 'SUPERSEDED' |
| `scheduled_publish_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-10 01:00:00' |
| `archived_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-09 02:00:00' |
| `stored_file_id` | `NUMBER` | TIDAK | FK -> BNS_STORED_FILE.stored_file_id, UQ |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (document_id, version_no)`; `CK ck_bns_document_version_published: workflow_status NOT IN ('PUBLISHED', 'SUPERSEDED') OR published_at IS NOT NULL`; `INDEX ix_bns_document_version_workflow (document_id, workflow_status)`

Relasi dari tabel ini: `BNS_DOCUMENT_VERSION 1:N BNS_COMPANY_FINANCIAL_SNAPSHOT` lewat kolom `document_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_POST_RESEARCH_LINK` lewat kolom `document_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_DOCUMENT_CHUNK` lewat kolom `document_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_DOCUMENT_AUTHOR` lewat kolom `document_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_RESEARCH_WORKFLOW_EVENT` lewat kolom `document_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_RESEARCH_WORKFLOW_EVENT` lewat kolom `supersedes_version_id`; `BNS_DOCUMENT_VERSION 1:N BNS_TRADING_IDEA` lewat kolom `document_version_id`

Aturan integritas: UNIQUE(document_id, version_no). Source corrections create new versions; citations continue to identify original evidence.

## Tabel: `BNS_DOCUMENT_CHUNK`

Fungsi tabel (satu kalimat): `Retrievable passage with exact location and embedding metadata.`

Domain: Research · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `chunk_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_version_id` | `NUMBER` | YA | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 1 |
| `chunk_no` | `NUMBER(10)` | YA |  |  | 1 |
| `page_or_section` | `VARCHAR2(500)` | YA |  |  | 'Hal. 2' |
| `text_content` | `VARCHAR2(4000)` | YA |  |  | 'Laba bersih 9M 2025 naik 11,8% secara tahunan menjadi Rp14,2 T (sim…' |
| `embedding_model` | `VARCHAR2(60)` | TIDAK |  |  | 'sim-embed-1' |
| `embedding_ref` | `VARCHAR2(500)` | TIDAK |  |  | 'SIM-VEC-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (document_version_id, chunk_no)`

Relasi dari tabel ini: `BNS_DOCUMENT_CHUNK 1:N BNS_AI_CITATION` lewat kolom `chunk_id`

Aturan integritas: UNIQUE(document_version_id, chunk_no). Store vector dimension/model with the vector index; changing embedding models requires reindexing.

## Tabel: `BNS_DOCUMENT_INSTRUMENT`

Fungsi tabel (satu kalimat): `Securities covered by research.`

Domain: Research · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `document_instrument_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_id` | `NUMBER` | YA | FK -> BNS_RESEARCH_DOCUMENT.document_id |  | 1 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (document_id, instrument_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_RESEARCH_DOCUMENT` lewat `document_id`, `BNS_INSTRUMENT` lewat `instrument_id`

Aturan integritas: UNIQUE(document_id, instrument_id).

## Tabel: `BNS_RESEARCH_ACCESS_GRANT`

Fungsi tabel (satu kalimat): `Explicit entitlement for restricted customer research.`

Domain: Research · Tahap: PILOT · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `research_access_grant_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `document_id` | `NUMBER` | YA | FK -> BNS_RESEARCH_DOCUMENT.document_id |  | 2 |
| `valid_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-01 00:00:00' |
| `valid_until` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-12-31 00:00:00' |
| `revoked_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-04 00:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `INDEX ix_bns_research_access_grant_user_document (user_id, document_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_RESEARCH_DOCUMENT` lewat `document_id`

Aturan integritas: Evaluate current entitlement at retrieval and source opening. INTERNAL documents require staff permission; a customer grant does not override classification.

## Tabel: `BNS_RESEARCH_AUTHOR`

Fungsi tabel (satu kalimat): `Internal or external research author.`

Domain: Research · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `author_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 6 |
| `display_name` | `VARCHAR2(200)` | YA |  |  | 'Analis BNS (SIM)' |
| `organization` | `VARCHAR2(200)` | TIDAK |  |  | 'BNS Riset (SIM)' |
| `author_type` | `VARCHAR2(20)` | YA | CK: author_type IN ('INTERNAL_ANALYST', 'EXTERNAL_ANALYST', 'EDITORIAL') |  | 'INTERNAL_ANALYST' |
| `credential_reference` | `VARCHAR2(200)` | TIDAK |  |  | 'SIM-LIC-0001' |
| `credential_verified_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-01-06 02:00:00' |
| `status` | `VARCHAR2(8)` | YA | CK: status IN ('ACTIVE', 'INACTIVE') |  | 'ACTIVE' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_RESEARCH_AUTHOR 1:N BNS_DOCUMENT_AUTHOR` lewat kolom `author_id`

Aturan integritas: Credentials are displayed only when verified.

## Tabel: `BNS_DOCUMENT_AUTHOR`

Fungsi tabel (satu kalimat): `Author credit and conflict disclosure for one document version.`

Domain: Research · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `document_author_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_version_id` | `NUMBER` | YA | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 1 |
| `author_id` | `NUMBER` | YA | FK -> BNS_RESEARCH_AUTHOR.author_id |  | 1 |
| `author_order` | `NUMBER(10)` | YA |  |  | 1 |
| `contribution_role` | `VARCHAR2(10)` | YA | CK: contribution_role IN ('LEAD', 'CO_AUTHOR', 'REVIEWER') |  | 'LEAD' |
| `conflict_disclosure` | `VARCHAR2(4000)` | YA |  |  | 'Tidak ada kepemilikan saham BNSA (simulasi).' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (document_version_id, author_id)`; `UQ (document_version_id, author_order)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_DOCUMENT_VERSION` lewat `document_version_id`, `BNS_RESEARCH_AUTHOR` lewat `author_id`

Aturan integritas: Preserve the disclosure published with that version.

## Tabel: `BNS_RESEARCH_WORKFLOW_EVENT`

Fungsi tabel (satu kalimat): `Append-only research review and publication event.`

Domain: Research · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `research_workflow_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_version_id` | `NUMBER` | YA | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 1 |
| `actor_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 6 |
| `event_type` | `VARCHAR2(20)` | YA | CK: event_type IN ('DRAFT_CREATED', 'SUBMITTED', 'CHANGES_REQUESTED', 'APPROVED', 'PUBLISHED', 'WITHDRAWN', 'ARCHIVED', 'SUPERSEDED') |  | 'DRAFT_CREATED' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-24 03:00:00' |
| `reason` | `VARCHAR2(400)` | TIDAK |  |  | 'Koreksi angka laba bersih' |
| `supersedes_version_id` | `NUMBER` | TIDAK | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_research_workflow_event_not_self: supersedes_version_id IS NULL OR supersedes_version_id <> document_version_id`; `INDEX ix_bns_research_workflow_event_version (document_version_id, occurred_at)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_DOCUMENT_VERSION` lewat `document_version_id`, `BNS_APP_USERS` lewat `actor_user_id`, `BNS_DOCUMENT_VERSION` lewat `supersedes_version_id`

Aturan integritas: Correction links reference another version of the same document. A correction starts a new review and publication sequence; cited versions stay identifiable.

## Tabel: `BNS_TRADING_IDEA`

Fungsi tabel (satu kalimat): `Structured trading idea inside a research version.`

Domain: Research · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `trading_idea_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `document_version_id` | `NUMBER` | YA | FK -> BNS_DOCUMENT_VERSION.document_version_id |  | 2 |
| `instrument_id` | `NUMBER` | YA | FK -> BNS_INSTRUMENT.instrument_id |  | 4 |
| `direction` | `VARCHAR2(4)` | YA | CK: direction IN ('BUY', 'SELL') |  | 'BUY' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `entry_low` | `NUMBER(15,2)` | TIDAK |  |  | 8600 |
| `entry_high` | `NUMBER(15,2)` | TIDAK |  |  | 8750 |
| `target_price` | `NUMBER(15,2)` | TIDAK |  |  | 9400 |
| `stop_price` | `NUMBER(15,2)` | TIDAK |  |  | 8300 |
| `valid_from` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 01:00:00' |
| `valid_until` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-31 09:00:00' |
| `investment_horizon` | `VARCHAR2(200)` | YA |  |  | '1 bulan' |
| `risk_statement` | `VARCHAR2(4000)` | YA |  |  | 'Harga gandum dan kurs dapat menekan margin (simulasi).' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (document_version_id, instrument_id)`; `CK ck_bns_trading_idea_valid: valid_until > valid_from`; `CK ck_bns_trading_idea_entry: entry_low IS NULL OR entry_high IS NULL OR entry_low <= entry_high`; `CK ck_bns_trading_idea_buy: direction <> 'BUY' OR ((stop_price IS NULL OR entry_low IS NULL OR stop_price < entry_low) AND (target_price IS NULL OR entry_high IS NULL OR target_price > entry_high))`; `CK ck_bns_trading_idea_sell: direction <> 'SELL' OR ((stop_price IS NULL OR entry_high IS NULL OR stop_price > entry_high) AND (target_price IS NULL OR entry_low IS NULL OR target_price < entry_low))`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_DOCUMENT_VERSION` lewat `document_version_id`, `BNS_INSTRUMENT` lewat `instrument_id`

Aturan integritas: Expired ideas remain historical and never appear as current recommendations.

<!-- Domain: AI conversation & provenance -->

## Tabel: `BNS_AI_CONVERSATION`

Fungsi tabel (satu kalimat): `Private user-owned discussion.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `conversation_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `account_id` | `NUMBER` | TIDAK | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `title` | `VARCHAR2(200)` | YA |  |  | 'Kinerja BNSA' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('ACTIVE', 'ARCHIVED') |  | 'ACTIVE' |
| `instrument_id` | `NUMBER` | TIDAK | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `post_revision_id` | `NUMBER` | TIDAK | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_AI_CONVERSATION 1:N BNS_AI_MESSAGE` lewat kolom `conversation_id`

Aturan integritas: Referenced account must belong to conversation owner. Personal context requires current purpose-specific permission.

## Tabel: `BNS_AI_MESSAGE`

Fungsi tabel (satu kalimat): `User or assistant message, including pending and failed responses.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `message_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `conversation_id` | `NUMBER` | YA | FK -> BNS_AI_CONVERSATION.conversation_id |  | 1 |
| `sequence_no` | `NUMBER(10)` | YA |  |  | 1 |
| `role` | `VARCHAR2(16)` | YA | CK: role IN ('USER', 'ASSISTANT') |  | 'USER' |
| `body` | `VARCHAR2(4000)` | YA |  |  | 'Apa yang berubah di laporan terbaru BNSA?' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('PENDING', 'COMPLETE', 'FAILED') |  | 'COMPLETE' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (conversation_id, sequence_no)`

Relasi dari tabel ini: `BNS_AI_MESSAGE 1:N BNS_AI_RUN` lewat kolom `request_message_id`; `BNS_AI_MESSAGE 1:N BNS_AI_RUN` lewat kolom `response_message_id`

Aturan integritas: UNIQUE(conversation_id, sequence_no). Keep private prompts out of general analytics and public feeds.

## Tabel: `BNS_AI_MODEL_RELEASE`

Fungsi tabel (satu kalimat): `Approved model and policy configuration.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `model_release_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `provider` | `VARCHAR2(200)` | YA |  |  | 'SIM-LOCAL' |
| `model_identifier` | `VARCHAR2(200)` | YA |  |  | 'sim-curated-2026.02' |
| `prompt_policy_version` | `VARCHAR2(60)` | YA |  |  | 'P-1.0' |
| `evaluation_reference` | `VARCHAR2(60)` | YA |  |  | 'SIM-EVAL-0001' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('APPROVED', 'DISABLED') |  | 'APPROVED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (provider, model_identifier, prompt_policy_version)`

Relasi dari tabel ini: `BNS_AI_MODEL_RELEASE 1:N BNS_AI_RUN` lewat kolom `model_release_id`; `BNS_AI_MODEL_RELEASE 1:N BNS_AI_EVALUATION_RUN` lewat kolom `model_release_id`

Aturan integritas: UNIQUE(provider, model_identifier, prompt_policy_version). Disable releases without editing prior run history.

## Tabel: `BNS_AI_RUN`

Fungsi tabel (satu kalimat): `One generation attempt; supports retries and provenance.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `run_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `request_message_id` | `NUMBER` | YA | FK -> BNS_AI_MESSAGE.message_id |  | 1 |
| `response_message_id` | `NUMBER` | TIDAK | FK -> BNS_AI_MESSAGE.message_id |  | 2 |
| `model_release_id` | `NUMBER` | YA | FK -> BNS_AI_MODEL_RELEASE.model_release_id |  | 1 |
| `consent_event_id` | `NUMBER` | TIDAK | FK -> BNS_CONSENT_EVENT.consent_event_id |  | 6 |
| `attempt_no` | `NUMBER(10)` | YA |  |  | 1 |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('RUNNING', 'COMPLETE', 'FAILED', 'BLOCKED') |  | 'COMPLETE' |
| `started_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 03:10:00' |
| `completed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 03:10:03' |
| `input_tokens` | `NUMBER(10)` | TIDAK |  |  | 820 |
| `output_tokens` | `NUMBER(10)` | TIDAK |  |  | 210 |
| `capability_id` | `NUMBER` | YA | FK -> BNS_AI_CAPABILITY.capability_id |  | 2 |
| `context_instrument_id` | `NUMBER` | TIDAK | FK -> BNS_INSTRUMENT.instrument_id |  | 1 |
| `context_post_revision_id` | `NUMBER` | TIDAK | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (request_message_id, attempt_no)`

Relasi dari tabel ini: `BNS_AI_RUN 1:N BNS_AI_TOOL_CALL` lewat kolom `run_id`; `BNS_AI_RUN 1:N BNS_AI_ANSWER_PART` lewat kolom `run_id`; `BNS_AI_RUN 1:N BNS_AI_CITATION` lewat kolom `run_id`; `BNS_AI_RUN 1:N BNS_AI_FEEDBACK` lewat kolom `run_id`; `BNS_AI_RUN 1:N BNS_AI_FEEDBACK_REVIEW` lewat kolom `replacement_run_id`; `BNS_AI_RUN 1:N BNS_SUPPORT_CASE` lewat kolom `ai_run_id`

Aturan integritas: UNIQUE(request_message_id, attempt_no). Request and response belong to same conversation with correct roles. Grant belongs to owner and required purpose; recheck revocation before data access. At most one accepted completed run per response.

## Tabel: `BNS_AI_TOOL_CALL`

Fungsi tabel (satu kalimat): `Allowlisted read-only data/calculation tool invocation.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `tool_call_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `run_id` | `NUMBER` | YA | FK -> BNS_AI_RUN.run_id |  | 2 |
| `sequence_no` | `NUMBER(10)` | YA |  |  | 1 |
| `tool_name` | `VARCHAR2(64)` | YA |  |  | 'portfolio_sector_exposure' |
| `tool_version` | `VARCHAR2(60)` | YA |  |  | 'SIM-TOOL-1' |
| `input_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"account": "own"}' |
| `output_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"bank_weight_pct": 100.0, "valued_at": "2026-03-02T04:05:00Z"}' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('SUCCESS', 'FAILED', 'BLOCKED') |  | 'SUCCESS' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (run_id, sequence_no)`

Relasi dari tabel ini: `BNS_AI_TOOL_CALL 1:N BNS_AI_ANSWER_PART` lewat kolom `calculation_tool_call_id`; `BNS_AI_TOOL_CALL 1:N BNS_AI_CITATION` lewat kolom `tool_call_id`

Aturan integritas: UNIQUE(run_id, sequence_no). No order placement or money movement tools in v1. Portfolio tools enforce account ownership and current permission.

## Tabel: `BNS_AI_ANSWER_PART`

Fungsi tabel (satu kalimat): `Structured part of an AI answer.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `answer_part_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `run_id` | `NUMBER` | YA | FK -> BNS_AI_RUN.run_id |  | 1 |
| `sequence_no` | `NUMBER(10)` | YA |  |  | 1 |
| `part_type` | `VARCHAR2(16)` | YA | CK: part_type IN ('FACT', 'CALCULATION', 'INTERPRETATION', 'LIMITATION') |  | 'FACT' |
| `content` | `VARCHAR2(4000)` | YA |  |  | 'Laba bersih 9M 2025 Rp14,1 T (versi koreksi).' |
| `calculation_tool_call_id` | `NUMBER` | TIDAK | FK -> BNS_AI_TOOL_CALL.tool_call_id |  | 2 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (run_id, sequence_no)`; `CK ck_bns_ai_answer_part_calc: part_type <> 'CALCULATION' OR calculation_tool_call_id IS NOT NULL`

Relasi dari tabel ini: `BNS_AI_ANSWER_PART 1:N BNS_AI_CITATION` lewat kolom `answer_part_id`

Aturan integritas: Calculation parts reference a verified tool call of the same run.

## Tabel: `BNS_AI_CITATION`

Fungsi tabel (satu kalimat): `Evidence attached to an answer, with explicit source type.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ai_citation_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `run_id` | `NUMBER` | YA | FK -> BNS_AI_RUN.run_id |  | 1 |
| `chunk_id` | `NUMBER` | TIDAK | FK -> BNS_DOCUMENT_CHUNK.chunk_id |  | 3 |
| `quote_id` | `NUMBER` | TIDAK | FK -> BNS_MARKET_QUOTE.quote_id |  | 1 |
| `tool_call_id` | `NUMBER` | TIDAK | FK -> BNS_AI_TOOL_CALL.tool_call_id |  | 2 |
| `citation_no` | `NUMBER(10)` | YA |  |  | 1 |
| `claim_excerpt` | `VARCHAR2(4000)` | YA |  |  | 'Laba bersih 9M 2025 Rp14,1 T' |
| `post_revision_id` | `NUMBER` | TIDAK | FK -> BNS_POST_REVISION.post_revision_id |  | 3 |
| `answer_part_id` | `NUMBER` | TIDAK | FK -> BNS_AI_ANSWER_PART.answer_part_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (run_id, citation_no)`; `CK ck_bns_ai_citation_one_source: (CASE WHEN chunk_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN quote_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN tool_call_id IS NOT NULL THEN 1 ELSE 0 END + CASE WHEN post_revision_id IS NOT NULL THEN 1 ELSE 0 END) = 1`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_AI_RUN` lewat `run_id`, `BNS_DOCUMENT_CHUNK` lewat `chunk_id`, `BNS_MARKET_QUOTE` lewat `quote_id`, `BNS_AI_TOOL_CALL` lewat `tool_call_id`, `BNS_POST_REVISION` lewat `post_revision_id`, `BNS_AI_ANSWER_PART` lewat `answer_part_id`

Aturan integritas: UNIQUE(run_id, citation_no). Exactly one evidence target: chunk, quote, tool call or post revision. Tool call and answer part belong to the same run. A cited post is someone's claim, never verified financial evidence. Entitlements checked before citing.

## Tabel: `BNS_AI_FEEDBACK`

Fungsi tabel (satu kalimat): `Customer feedback on a particular model output.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `feedback_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `run_id` | `NUMBER` | YA | FK -> BNS_AI_RUN.run_id |  | 4 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `rating` | `VARCHAR2(16)` | YA | CK: rating IN ('HELPFUL', 'INCORRECT', 'UNSAFE') |  | 'HELPFUL' |
| `comment_text` | `VARCHAR2(4000)` | TIDAK |  |  | 'Jelas.' |
| `review_status` | `VARCHAR2(16)` | YA | CK: review_status IN ('OPEN', 'REVIEWED') |  | 'REVIEWED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (run_id, user_id)`

Relasi dari tabel ini: `BNS_AI_FEEDBACK 1:N BNS_AI_FEEDBACK_REVIEW` lewat kolom `feedback_id`

Aturan integritas: UNIQUE(run_id, user_id). Enforce user ownership through conversation chain.

## Tabel: `BNS_AI_FEEDBACK_REVIEW`

Fungsi tabel (satu kalimat): `Append-only staff review of reported AI feedback.`

Domain: AI conversation & provenance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ai_feedback_review_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `feedback_id` | `NUMBER` | YA | FK -> BNS_AI_FEEDBACK.feedback_id |  | 2 |
| `reviewer_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 7 |
| `decision` | `VARCHAR2(16)` | YA | CK: decision IN ('CONFIRMED_ERROR', 'NO_ERROR_FOUND', 'INCONCLUSIVE', 'ESCALATED') |  | 'INCONCLUSIVE' |
| `rationale` | `VARCHAR2(4000)` | YA |  |  | 'Perlu cek definisi penyebut.' |
| `action_taken` | `VARCHAR2(24)` | YA | CK: action_taken IN ('CORRECTION', 'SOURCE_WITHDRAWAL', 'CAPABILITY_RESTRICTION', 'NO_ACTION') |  | 'NO_ACTION' |
| `replacement_run_id` | `NUMBER` | TIDAK | FK -> BNS_AI_RUN.run_id |  | 5 |
| `reviewed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 02:00:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_ai_feedback_review_correction: action_taken <> 'CORRECTION' OR replacement_run_id IS NOT NULL`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_AI_FEEDBACK` lewat `feedback_id`, `BNS_APP_USERS` lewat `reviewer_user_id`, `BNS_AI_RUN` lewat `replacement_run_id`

Aturan integritas: ai_feedback.review_status is a projection of this history. A replacement answer belongs to the same conversation and keeps the original.

<!-- Domain: AI governance -->

## Tabel: `BNS_AI_CAPABILITY`

Fungsi tabel (satu kalimat): `AI capability that can be enabled or disabled.`

Domain: AI governance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `capability_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(40)` | YA | UQ, CK: code IN ('EDUCATION', 'DOCUMENT_SUMMARY', 'COMPANY_COMPARISON', 'PORTFOLIO_EXPLANATION', 'COMMUNITY_POST_EXPLANATION') |  | 'EDUCATION' |
| `description` | `VARCHAR2(400)` | YA |  |  | 'Menjelaskan konsep investasi' |
| `risk_tier` | `VARCHAR2(8)` | YA | CK: risk_tier IN ('LOW', 'MEDIUM', 'HIGH') |  | 'LOW' |
| `default_enabled` | `NUMBER(1)` | YA | CK: default_enabled IN (0, 1) |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_AI_CAPABILITY 1:N BNS_AI_RUN` lewat kolom `capability_id`; `BNS_AI_CAPABILITY 1:N BNS_AI_CAPABILITY_EVENT` lewat kolom `capability_id`; `BNS_AI_CAPABILITY 1:N BNS_AI_EVALUATION_RUN` lewat kolom `capability_id`

Aturan integritas: Current state = latest effective ai_capability_event, else default; a general AI service shutdown overrides it.

## Tabel: `BNS_AI_CAPABILITY_EVENT`

Fungsi tabel (satu kalimat): `Append-only enable/disable history of an AI capability.`

Domain: AI governance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ai_capability_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `capability_id` | `NUMBER` | YA | FK -> BNS_AI_CAPABILITY.capability_id |  | 4 |
| `environment` | `VARCHAR2(12)` | YA | CK: environment IN ('DEV', 'TEST', 'PAPER_PROD') |  | 'PAPER_PROD' |
| `action` | `VARCHAR2(8)` | YA | CK: action IN ('ENABLE', 'DISABLE') |  | 'DISABLE' |
| `effective_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 04:00:00' |
| `expires_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-15 02:00:00' |
| `actor_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 7 |
| `reason` | `VARCHAR2(400)` | YA |  |  | 'Insiden SIM-INC-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_ai_capability_event_time: expires_at IS NULL OR expires_at > effective_at`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_AI_CAPABILITY` lewat `capability_id`, `BNS_APP_USERS` lewat `actor_user_id`

Aturan integritas: DISABLE takes effect before new runs and sensitive tool calls.

## Tabel: `BNS_AI_EVALUATION_RUN`

Fungsi tabel (satu kalimat): `Frozen evaluation of a model release for one capability.`

Domain: AI governance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `evaluation_run_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `model_release_id` | `NUMBER` | YA | FK -> BNS_AI_MODEL_RELEASE.model_release_id |  | 1 |
| `capability_id` | `NUMBER` | YA | FK -> BNS_AI_CAPABILITY.capability_id |  | 4 |
| `dataset_uri` | `VARCHAR2(500)` | YA |  |  | 'sim://eval/portfolio-v1' |
| `dataset_sha256` | `VARCHAR2(64)` | YA |  |  | '3d4daba43d06d1e10feec5e597e3b96150a2583345ac87ab3cb5d5dddcdcb141' |
| `evaluator_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-EVALUATOR-1' |
| `thresholds` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"groundedness": 0.95, "refusal": 1.0}' |
| `started_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-02-10 02:00:00' |
| `completed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-02-10 03:00:00' |
| `status` | `VARCHAR2(8)` | YA | CK: status IN ('RUNNING', 'PASSED', 'FAILED', 'ABORTED') |  | 'PASSED' |
| `summary_metrics` | `VARCHAR2(4000)` | TIDAK | CK: IS JSON |  | '{"groundedness": 0.97, "refusal": 1.0}' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_ai_evaluation_run_done: status = 'RUNNING' OR (completed_at IS NOT NULL AND summary_metrics IS NOT NULL)`

Relasi dari tabel ini: `BNS_AI_EVALUATION_RUN 1:N BNS_AI_EVALUATION_RESULT` lewat kolom `evaluation_run_id`

Aturan integritas: Dataset, evaluator and pass criteria are frozen; never only a link to an unversioned report.

## Tabel: `BNS_AI_EVALUATION_RESULT`

Fungsi tabel (satu kalimat): `One metric result for one evaluation test case.`

Domain: AI governance · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `ai_evaluation_result_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `evaluation_run_id` | `NUMBER` | YA | FK -> BNS_AI_EVALUATION_RUN.evaluation_run_id |  | 1 |
| `test_case_key` | `VARCHAR2(120)` | YA |  |  | 'TC-001' |
| `metric_code` | `VARCHAR2(40)` | YA |  |  | 'groundedness' |
| `score` | `NUMBER(7,4)` | TIDAK |  |  | 0.98 |
| `passed` | `NUMBER(1)` | YA | CK: passed IN (0, 1) |  | 1 |
| `failure_reason` | `VARCHAR2(400)` | TIDAK |  |  | 'Sumber kedua tidak relevan' |
| `evidence_reference` | `VARCHAR2(500)` | TIDAK |  |  | 'sim://eval/evidence/2-2' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (evaluation_run_id, test_case_key, metric_code)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_AI_EVALUATION_RUN` lewat `evaluation_run_id`

Aturan integritas: Sensitive examples are protected.

<!-- Domain: Notifications & support -->

## Tabel: `BNS_NOTIFICATION_TYPE`

Fungsi tabel (satu kalimat): `Notification event type with category and delivery rules.`

Domain: Notifications & support · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `notification_type_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(40)` | YA | UQ |  | 'ORDER_FILLED' |
| `category` | `VARCHAR2(12)` | YA | CK: category IN ('ACCOUNT', 'ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SECURITY', 'SUPPORT', 'MARKETING') |  | 'ORDER' |
| `delivery_requirement` | `VARCHAR2(16)` | YA | CK: delivery_requirement IN ('REQUIRED_SERVICE', 'OPTIONAL') |  | 'REQUIRED_SERVICE' |
| `required_consent_purpose` | `VARCHAR2(48)` | TIDAK | CK: required_consent_purpose IN ('PORTFOLIO_AI', 'ACCOUNT_LINK', 'OPTIONAL_ANALYTICS', 'WONDR_IDENTITY_SHARE', 'WONDR_PORTFOLIO_DISPLAY', 'TERMS_ACCEPTANCE', 'MARKETING_COMMUNICATIONS') |  | 'MARKETING_COMMUNICATIONS' |
| `allowed_channels` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '["IN_APP", "PUSH"]' |
| `policy_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-NOTIF-1' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_notification_type_marketing: category <> 'MARKETING' OR (delivery_requirement = 'OPTIONAL' AND required_consent_purpose = 'MARKETING_COMMUNICATIONS')`

Relasi dari tabel ini: `BNS_NOTIFICATION_TYPE 1:N BNS_NOTIFICATION` lewat kolom `notification_type_id`

Aturan integritas: Marketing is never a required service message. Required messages still need valid recipients, safe content and an approved channel.

## Tabel: `BNS_NOTIFICATION_PREFERENCE`

Fungsi tabel (satu kalimat): `Customer preferences by category and channel.`

Domain: Notifications & support · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `notification_preference_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `category` | `VARCHAR2(32)` | YA | CK: category IN ('ACCOUNT', 'ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SECURITY', 'SUPPORT', 'MARKETING') |  | 'ORDER' |
| `channel` | `VARCHAR2(16)` | YA | CK: channel IN ('IN_APP', 'PUSH', 'EMAIL') |  | 'PUSH' |
| `enabled` | `NUMBER(1)` | YA | CK: enabled IN (0, 1) |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, category, channel)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`

Aturan integritas: UNIQUE(user_id, category, channel). Mandatory service notices follow separately approved policy; do not infer marketing consent. REQUIRED_SERVICE notification types may bypass an optional preference only as their policy defines. MARKETING requires current MARKETING_COMMUNICATIONS consent.

## Tabel: `BNS_NOTIFICATION`

Fungsi tabel (satu kalimat): `Recipient-scoped message and read state.`

Domain: Notifications & support · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `notification_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `dedupe_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-ORD-0001-FILL' |
| `title` | `VARCHAR2(200)` | YA |  |  | 'Order BNSA tereksekusi' |
| `body` | `VARCHAR2(4000)` | YA |  |  | '10 lot @ 5.300' |
| `deep_link` | `VARCHAR2(500)` | TIDAK |  |  | '/orders/1' |
| `read_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:10:00' |
| `notification_type_id` | `NUMBER` | YA | FK -> BNS_NOTIFICATION_TYPE.notification_type_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, dedupe_key)`

Relasi dari tabel ini: `BNS_NOTIFICATION 1:N BNS_NOTIFICATION_DELIVERY` lewat kolom `notification_id`

Aturan integritas: UNIQUE(user_id, dedupe_key). Opening a deep link rechecks ownership. Sensitive details are omitted from lock-screen payloads.

## Tabel: `BNS_NOTIFICATION_DELIVERY`

Fungsi tabel (satu kalimat): `Channel-specific send attempt history.`

Domain: Notifications & support · Tahap: PILOT · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `notification_delivery_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `notification_id` | `NUMBER` | YA | FK -> BNS_NOTIFICATION.notification_id |  | 1 |
| `channel` | `VARCHAR2(16)` | YA | CK: channel IN ('PUSH', 'EMAIL') |  | 'PUSH' |
| `attempt_no` | `NUMBER(10)` | YA |  |  | 1 |
| `provider_message_id` | `VARCHAR2(120)` | TIDAK |  |  | 'SIM-PUSH-0001' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('QUEUED', 'SENT', 'FAILED') |  | 'SENT' |
| `sent_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:05:12' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (notification_id, channel, attempt_no)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_NOTIFICATION` lewat `notification_id`

Aturan integritas: UNIQUE(notification_id, channel, attempt_no). SENT means transport accepted, not necessarily read.

## Tabel: `BNS_SUPPORT_CASE`

Fungsi tabel (satu kalimat): `Customer complaint/support record with typed optional context.`

Domain: Notifications & support · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `case_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `order_id` | `NUMBER` | TIDAK | FK -> BNS_TRADE_ORDER.order_id |  | 6 |
| `paper_transfer_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_TRANSFER.paper_transfer_id |  | 3 |
| `ai_run_id` | `NUMBER` | TIDAK | FK -> BNS_AI_RUN.run_id |  | 2 |
| `moderation_action_id` | `NUMBER` | TIDAK | FK -> BNS_MODERATION_ACTION.moderation_action_id |  | 2 |
| `assigned_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 4 |
| `subject` | `VARCHAR2(400)` | YA |  |  | 'Status order BMDK belum pasti' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('OPEN', 'ASSIGNED', 'RESOLVED', 'CLOSED') |  | 'ASSIGNED' |
| `case_number` | `VARCHAR2(30)` | YA | UQ |  | 'SIM-CS-0001' |
| `category` | `VARCHAR2(16)` | YA | CK: category IN ('ACCOUNT', 'TRADING', 'FUNDING', 'TECHNICAL', 'AI', 'COMMUNITY', 'APPEAL', 'OTHER') |  | 'TRADING' |
| `priority` | `VARCHAR2(8)` | YA | CK: priority IN ('LOW', 'NORMAL', 'HIGH', 'URGENT') | 'NORMAL' | 'HIGH' |
| `opened_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-06 03:05:00' |
| `first_response_due_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 04:05:00' |
| `resolution_due_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-07 03:05:00' |
| `first_responded_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 04:00:00' |
| `resolved_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-03 06:00:00' |
| `sla_policy_version` | `VARCHAR2(30)` | TIDAK |  |  | 'SIM-SLA-1' |
| `appeal_resolution` | `VARCHAR2(12)` | TIDAK | CK: appeal_resolution IN ('UPHELD', 'OVERTURNED') |  | 'UPHELD' |
| `appeal_resolution_note` | `VARCHAR2(4000)` | TIDAK |  |  | 'Klaim keuntungan pasti melanggar pedoman komunitas.' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_support_case_appeal_target: category <> 'APPEAL' OR moderation_action_id IS NOT NULL`; `CK ck_bns_support_case_appeal_result: appeal_resolution IS NULL OR (category = 'APPEAL' AND appeal_resolution_note IS NOT NULL)`; `CK ck_bns_support_case_resolved: status NOT IN ('RESOLVED', 'CLOSED') OR resolved_at IS NOT NULL`

Relasi dari tabel ini: `BNS_SUPPORT_CASE 1:N BNS_MODERATION_ACTION` lewat kolom `appeal_case_id`; `BNS_SUPPORT_CASE 1:N BNS_SUPPORT_MESSAGE` lewat kolom `case_id`

Aturan integritas: At most one typed context in v1; all customer-linked context must belong to the user, except an appeal must belong to content author. Staff access is explicit and audited. moderation_action_id is the challenged decision. Resolving an appeal sets the resolution, its note and appends the outcome moderation_action in one transaction.

## Tabel: `BNS_SUPPORT_MESSAGE`

Fungsi tabel (satu kalimat): `Case conversation and internal notes.`

Domain: Notifications & support · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `support_message_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `case_id` | `NUMBER` | YA | FK -> BNS_SUPPORT_CASE.case_id |  | 1 |
| `author_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `visibility` | `VARCHAR2(16)` | YA | CK: visibility IN ('CUSTOMER', 'INTERNAL') |  | 'CUSTOMER' |
| `body` | `VARCHAR2(4000)` | YA |  |  | 'Order BMDK saya tidak ada nomor broker.' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_SUPPORT_CASE` lewat `case_id`, `BNS_APP_USERS` lewat `author_user_id`

Aturan integritas: Only assigned/authorized staff may create internal notes; case owner cannot read INTERNAL messages.

<!-- Domain: Operations & audit -->

## Tabel: `BNS_AUDIT_EVENT`

Fungsi tabel (satu kalimat): `Append-only security/administrative audit facts.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `audit_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `actor_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `action` | `VARCHAR2(64)` | YA |  |  | 'ROLE_GRANTED' |
| `resource_type` | `VARCHAR2(120)` | YA |  |  | 'user_role' |
| `resource_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-UR-5' |
| `correlation_id` | `VARCHAR2(120)` | YA |  |  | 'SIM-COR-0001' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 02:00:00' |
| `metadata_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"role": "AI_OPS", "expires": "2026-03-10"}' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `actor_user_id`

Aturan integritas: Audit resource references are intentionally polymorphic descriptors, never business-integrity keys. Export to tamper-resistant retention; ordinary app roles cannot update/delete audit rows.

## Tabel: `BNS_OUTBOX_EVENT`

Fungsi tabel (satu kalimat): `Transactional event outbox for reliable async processing.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.0 (changed)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `outbox_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `aggregate_type` | `VARCHAR2(120)` | YA |  |  | 'trade_order' |
| `aggregate_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-ORD-0001' |
| `event_type` | `VARCHAR2(120)` | YA |  |  | 'order.filled' |
| `dedupe_key` | `VARCHAR2(120)` | YA | UQ |  | 'SIM-OUT-0001' |
| `payload` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"sim": true}' |
| `available_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:05:10' |
| `published_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:05:11' |
| `attempt_count` | `NUMBER(10)` | YA |  |  | 1 |
| `status` | `VARCHAR2(12)` | YA | CK: status IN ('PENDING', 'PROCESSING', 'RETRY', 'PUBLISHED', 'DEAD') | 'PENDING' | 'PUBLISHED' |
| `payload_version` | `NUMBER(10)` | YA |  | 1 | 1 |
| `claimed_by` | `VARCHAR2(120)` | TIDAK |  |  | 'worker-sim-1' |
| `claim_version` | `NUMBER(19)` | YA |  | 0 | 1 |
| `lease_expires_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 02:11:01' |
| `last_attempt_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:05:11' |
| `last_error_code` | `VARCHAR2(40)` | TIDAK |  |  | 'SMTP_TIMEOUT' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_outbox_event_claim: (status = 'PROCESSING' AND claimed_by IS NOT NULL AND lease_expires_at IS NOT NULL) OR (status <> 'PROCESSING' AND claimed_by IS NULL AND lease_expires_at IS NULL)`; `CK ck_bns_outbox_event_published: (status = 'PUBLISHED' AND published_at IS NOT NULL) OR (status <> 'PUBLISHED' AND published_at IS NULL)`; `CK ck_bns_outbox_event_attempts: attempt_count >= 0`

Relasi dari tabel ini: tidak menjadi parent

Aturan integritas: Insert with the business transaction. Consumers must be idempotent: an outbox is at-least-once delivery, not a guarantee of exactly-once external effects. Workers claim due rows (status PENDING or RETRY with available_at <= now, or PROCESSING with an expired lease) using FOR UPDATE SKIP LOCKED in a short transaction that sets PROCESSING, claimed_by, lease_expires_at and claim_version + 1. Completion and failure updates include WHERE claim_version = the claimed value, so a worker whose lease expired cannot overwrite a newer claim. available_at is the next eligible time (capped backoff for RETRY).

## Tabel: `BNS_API_IDEMPOTENCY`

Fungsi tabel (satu kalimat): `Stored outcome of one financial API request, so a retry with the same Idempotency-Key replays the result instead of repeating the action.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `api_idempotency_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `operation_code` | `VARCHAR2(24)` | YA | CK: operation_code IN ('PLACE_ORDER', 'CANCEL_ORDER', 'TOP_UP', 'WITHDRAW', 'RESET_RUN', 'OPEN_ACCOUNT') |  | 'PLACE_ORDER' |
| `idempotency_key` | `VARCHAR2(120)` | YA |  |  | '7f1c9a52-3b1e-4c8a-9d2f-5a0e6b1c0001' |
| `request_hash` | `VARCHAR2(64)` | YA | CK: LENGTH(request_hash) = 64 |  | 'f4f891eb62112189773c31e8c40b6ec17fa01a73d3863c7c83a34e70239d3941' |
| `account_id` | `NUMBER` | TIDAK | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `paper_run_id` | `NUMBER` | TIDAK | FK -> BNS_PAPER_RUN.paper_run_id |  | 1 |
| `outcome` | `VARCHAR2(12)` | YA | CK: outcome IN ('COMPLETED', 'REJECTED') |  | 'COMPLETED' |
| `http_status` | `NUMBER(3)` | YA | CK: http_status BETWEEN 200 AND 599 |  | 201 |
| `response_body` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"orderId": 1, "status": "PENDING_ACK", "sim": true}' |
| `resource_type` | `VARCHAR2(40)` | TIDAK |  |  | 'trade_order' |
| `resource_key` | `VARCHAR2(120)` | TIDAK |  |  | 'SIM-ORD-0001' |
| `completed_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 02:04:00' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (user_id, operation_code, idempotency_key)`; `CK ck_bns_api_idempotency_status_match: (outcome = 'COMPLETED' AND http_status < 400) OR (outcome = 'REJECTED' AND http_status >= 400)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `user_id`, `BNS_INVESTMENT_ACCOUNT` lewat `account_id`, `BNS_PAPER_RUN` lewat `paper_run_id`

Aturan integritas: Inserted in the same transaction as the business action: insert the receipt, set a savepoint, run the action; on a known rejection roll back to the savepoint and store the rejection. There is no PENDING row, so a crash leaves nothing stranded. The same key with a different request_hash returns 409 IDEMPOTENCY_KEY_REUSED. Unexpected errors are never stored. Keep rows as long as the financial records they protect.

## Tabel: `BNS_SERVICE_CONTROL_EVENT`

Fungsi tabel (satu kalimat): `Append-only enable/disable of a service.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `service_control_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `service_code` | `VARCHAR2(20)` | YA | CK: service_code IN ('ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA') |  | 'AI' |
| `environment` | `VARCHAR2(12)` | YA | CK: environment IN ('DEV', 'TEST', 'PAPER_PROD') |  | 'PAPER_PROD' |
| `action` | `VARCHAR2(8)` | YA | CK: action IN ('ENABLE', 'DISABLE') |  | 'DISABLE' |
| `effective_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 04:00:00' |
| `expires_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-06 06:00:00' |
| `actor_user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 7 |
| `reason` | `VARCHAR2(400)` | YA |  |  | 'Mitigasi insiden' |
| `incident_id` | `NUMBER` | TIDAK | FK -> BNS_INCIDENT.incident_id |  | 1 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_service_control_event_time: expires_at IS NULL OR expires_at > effective_at`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_APP_USERS` lewat `actor_user_id`, `BNS_INCIDENT` lewat `incident_id`

Aturan integritas: Disabling community posting never disables order viewing or settlement. The AI service switch overrides capability switches.

## Tabel: `BNS_INCIDENT`

Fungsi tabel (satu kalimat): `Operational incident.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `incident_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `incident_number` | `VARCHAR2(30)` | YA | UQ |  | 'SIM-INC-0001' |
| `severity` | `VARCHAR2(4)` | YA | CK: severity IN ('SEV1', 'SEV2', 'SEV3', 'SEV4') |  | 'SEV2' |
| `summary` | `VARCHAR2(400)` | YA |  |  | 'Jawaban portofolio AI lambat' |
| `service_code` | `VARCHAR2(20)` | YA | CK: service_code IN ('ORDER_SUBMISSION', 'SIMULATED_TRANSFERS', 'AI', 'COMMUNITY_POSTING', 'UPLOADS', 'MARKET_DATA') |  | 'AI' |
| `environment` | `VARCHAR2(12)` | YA | CK: environment IN ('DEV', 'TEST', 'PAPER_PROD') |  | 'PAPER_PROD' |
| `detected_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 03:50:00' |
| `owner_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `status` | `VARCHAR2(10)` | YA | CK: status IN ('OPEN', 'MITIGATED', 'RESOLVED', 'CLOSED') |  | 'RESOLVED' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: `BNS_INCIDENT 1:N BNS_SERVICE_CONTROL_EVENT` lewat kolom `incident_id`; `BNS_INCIDENT 1:N BNS_INCIDENT_EVENT` lewat kolom `incident_id`

Aturan integritas: Sensitive evidence is never exposed publicly.

## Tabel: `BNS_INCIDENT_EVENT`

Fungsi tabel (satu kalimat): `Append-only incident timeline entry.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `incident_event_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `incident_id` | `NUMBER` | YA | FK -> BNS_INCIDENT.incident_id |  | 1 |
| `event_type` | `VARCHAR2(20)` | YA | CK: event_type IN ('DETECTED', 'ACKNOWLEDGED', 'MITIGATION_STARTED', 'MITIGATED', 'RECOVERED', 'CLOSED', 'NOTE') |  | 'DETECTED' |
| `actor_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `actor_type` | `VARCHAR2(8)` | YA | CK: actor_type IN ('HUMAN', 'SYSTEM') |  | 'SYSTEM' |
| `occurred_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 03:50:00' |
| `detail_redacted` | `VARCHAR2(1000)` | YA |  |  | 'Latensi p95 di atas ambang' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `CK ck_bns_incident_event_actor: actor_type <> 'HUMAN' OR actor_user_id IS NOT NULL`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INCIDENT` lewat `incident_id`, `BNS_APP_USERS` lewat `actor_user_id`

Aturan integritas: Append-only.

## Tabel: `BNS_ANALYTICS_BUCKET`

Fungsi tabel (satu kalimat): `Aggregate product-analytics count; no user, session or device identifiers.`

Domain: Operations & audit · Tahap: MVP · Status v1.1: v1.1 (new)

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `analytics_bucket_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `event_name` | `VARCHAR2(60)` | YA |  |  | 'home_viewed' |
| `event_schema_version` | `NUMBER(10)` | YA |  |  | 1 |
| `bucket_start` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 00:00:00' |
| `bucket_end` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-03 00:00:00' |
| `platform_class` | `VARCHAR2(8)` | YA | CK: platform_class IN ('ANDROID', 'IOS', 'WEB', 'ALL') |  | 'ALL' |
| `consent_purpose_code` | `VARCHAR2(48)` | YA | CK: consent_purpose_code IN ('OPTIONAL_ANALYTICS') |  | 'OPTIONAL_ANALYTICS' |
| `consent_policy_version` | `NUMBER(10)` | YA |  |  | 1 |
| `permission_check_result` | `VARCHAR2(8)` | YA | CK: permission_check_result IN ('ALLOWED') |  | 'ALLOWED' |
| `event_count` | `NUMBER(19)` | YA | CK: event_count >= 10 |  | 1240 |
| `aggregation_version` | `VARCHAR2(30)` | YA |  |  | 'SIM-AGG-1 (min 10)' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (event_name, event_schema_version, bucket_start, platform_class, consent_policy_version)`; `CK ck_bns_analytics_bucket_time: bucket_end > bucket_start`

Relasi dari tabel ini: tidak menjadi parent

Aturan integritas: Never store user IDs, consent-event IDs, subject or session keys, IP addresses or device identifiers. Not claimed to be anonymous merely because identifiers are removed.

<!-- Domain: Integration (future) -->

## Tabel: `BNS_INTEGRATION_PROVIDER`

Fungsi tabel (satu kalimat): `Approved broker/bank connection metadata; does not itself grant access.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `provider_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `code` | `VARCHAR2(48)` | YA |  |  | 'SIM-BROKER' |
| `provider_type` | `VARCHAR2(16)` | YA | CK: provider_type IN ('BROKER', 'BANK') |  | 'BROKER' |
| `environment` | `VARCHAR2(16)` | YA | CK: environment IN ('SANDBOX', 'LIVE') |  | 'SANDBOX' |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('DISABLED', 'APPROVED') |  | 'DISABLED' |
| `credential_secret_ref` | `VARCHAR2(500)` | TIDAK |  |  | 'SIM-CONTOH' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (code, environment)`

Relasi dari tabel ini: `BNS_INTEGRATION_PROVIDER 1:N BNS_EXTERNAL_ACCOUNT_LINK` lewat kolom `provider_id`; `BNS_INTEGRATION_PROVIDER 1:N BNS_INTEGRATION_INBOX` lewat kolom `provider_id`

Aturan integritas: UNIQUE(code, environment). Initially no enabled LIVE provider and no production credentials.

## Tabel: `BNS_EXTERNAL_ACCOUNT_LINK`

Fungsi tabel (satu kalimat): `Authorized mapping to an external brokerage, RDN or bank account.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `account_link_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `user_id` | `NUMBER` | YA | FK -> BNS_APP_USERS.user_id |  | 1 |
| `investment_account_id` | `NUMBER` | TIDAK | FK -> BNS_INVESTMENT_ACCOUNT.account_id |  | 1 |
| `provider_id` | `NUMBER` | YA | FK -> BNS_INTEGRATION_PROVIDER.provider_id |  | 2 |
| `link_type` | `VARCHAR2(16)` | YA | CK: link_type IN ('BROKERAGE', 'RDN', 'BANK') |  | 'BANK' |
| `external_id_token` | `VARCHAR2(120)` | YA |  |  | 'SIM-TOKEN-0001' |
| `masked_label` | `VARCHAR2(200)` | YA |  |  | 'Tabungan •••• 7710 (SIM)' |
| `consent_event_id` | `NUMBER` | YA | FK -> BNS_CONSENT_EVENT.consent_event_id |  | 8 |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('PENDING', 'ACTIVE', 'REVOKED') |  | 'PENDING' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (provider_id, external_id_token)`

Relasi dari tabel ini: `BNS_EXTERNAL_ACCOUNT_LINK 1:N BNS_EXTERNAL_ORDER_MAP` lewat kolom `brokerage_link_id`; `BNS_EXTERNAL_ACCOUNT_LINK 1:N BNS_EXTERNAL_BALANCE_SNAPSHOT` lewat kolom `account_link_id`; `BNS_EXTERNAL_ACCOUNT_LINK 1:N BNS_RECONCILIATION_ISSUE` lewat kolom `account_link_id`

Aturan integritas: UNIQUE(provider_id, external_id_token). Account and grant belong to user; provider environment matches investment account mode. No PAPER account may be linked to a LIVE provider. Check current consent, not only stored grant.

## Tabel: `BNS_EXTERNAL_ORDER_MAP`

Fungsi tabel (satu kalimat): `Maps locally recorded order intent to broker order identity.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `external_order_map_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `order_id` | `NUMBER` | YA | FK -> BNS_TRADE_ORDER.order_id, UQ |  | 1 |
| `brokerage_link_id` | `NUMBER` | YA | FK -> BNS_EXTERNAL_ACCOUNT_LINK.account_link_id |  | 3 |
| `external_order_id` | `VARCHAR2(120)` | YA |  |  | 'SIM-EXT-ORD-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (brokerage_link_id, external_order_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_TRADE_ORDER` lewat `order_id`, `BNS_EXTERNAL_ACCOUNT_LINK` lewat `brokerage_link_id`

Aturan integritas: UNIQUE(brokerage_link_id, external_order_id). Link account must equal order account. No paper order may acquire a live broker mapping.

## Tabel: `BNS_EXTERNAL_BALANCE_SNAPSHOT`

Fungsi tabel (satu kalimat): `Provider-reported RDN or brokerage balances; never a local bank ledger.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `external_balance_snapshot_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `account_link_id` | `NUMBER` | YA | FK -> BNS_EXTERNAL_ACCOUNT_LINK.account_link_id |  | 1 |
| `as_of` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 00:00:00' |
| `received_at` | `TIMESTAMP` | YA |  |  | TIMESTAMP '2026-03-02 00:00:05' |
| `currency` | `VARCHAR2(3)` | YA | CK: currency IN ('IDR') |  | 'IDR' |
| `cash_balance` | `NUMBER(15,2)` | TIDAK |  |  | 12450000 |
| `buying_power` | `NUMBER(15,2)` | TIDAK |  |  | 1 |
| `withdrawable` | `NUMBER(15,2)` | TIDAK |  |  | 1 |
| `source_event_key` | `VARCHAR2(120)` | YA |  |  | 'SIM-BAL-0001' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (account_link_id, source_event_key)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_EXTERNAL_ACCOUNT_LINK` lewat `account_link_id`

Aturan integritas: UNIQUE(account_link_id, source_event_key). Null means not supplied, not zero. Display provider authority and freshness; never recompute live withdrawal eligibility from paper formulas.

## Tabel: `BNS_INTEGRATION_INBOX`

Fungsi tabel (satu kalimat): `Durable, deduplicated external event receipt.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `integration_inbox_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `provider_id` | `NUMBER` | YA | FK -> BNS_INTEGRATION_PROVIDER.provider_id |  | 1 |
| `external_event_id` | `VARCHAR2(120)` | YA |  |  | 'SIM-EVT-0001' |
| `payload_hash` | `VARCHAR2(64)` | YA |  |  | '4d0c607d206856aff4ae506c9834070ea4a8af4d4606a067e160f5b3aa60589b' |
| `payload_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"sim": true}' |
| `signature_verified` | `NUMBER(1)` | YA | CK: signature_verified IN (0, 1) |  | 1 |
| `status` | `VARCHAR2(16)` | YA | CK: status IN ('RECEIVED', 'APPLIED', 'FAILED') |  | 'APPLIED' |
| `processed_at` | `TIMESTAMP` | TIDAK |  |  | TIMESTAMP '2026-03-02 02:05:20' |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Aturan tingkat tabel: `UQ (provider_id, external_event_id)`

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_INTEGRATION_PROVIDER` lewat `provider_id`

Aturan integritas: UNIQUE(provider_id, external_event_id). Verify authenticity before applying. Duplicate key with a different hash creates an exception; does not overwrite history.

## Tabel: `BNS_RECONCILIATION_ISSUE`

Fungsi tabel (satu kalimat): `Tracked mismatch between authoritative provider and local projection.`

Domain: Integration (future) · Tahap: FUTURE · Status v1.1: v1.0

| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |
| --- | --- | --- | --- | --- | --- |
| `reconciliation_issue_id` | `NUMBER` | YA | PK | IDENTITY (mulai 1001) | 1 |
| `account_link_id` | `NUMBER` | YA | FK -> BNS_EXTERNAL_ACCOUNT_LINK.account_link_id |  | 3 |
| `order_id` | `NUMBER` | TIDAK | FK -> BNS_TRADE_ORDER.order_id |  | 1 |
| `issue_type` | `VARCHAR2(32)` | YA | CK: issue_type IN ('BALANCE', 'ORDER', 'HOLDING', 'EVENT') |  | 'ORDER' |
| `expected_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"status": "FILLED"}' |
| `observed_redacted` | `VARCHAR2(4000)` | YA | CK: IS JSON |  | '{"status": "FILLED"}' |
| `status` | `VARCHAR2(24)` | YA | CK: status IN ('OPEN', 'INVESTIGATING', 'RESOLVED') |  | 'RESOLVED' |
| `resolution_note` | `VARCHAR2(4000)` | TIDAK |  |  | 'Cocok setelah inbox diterapkan (sandbox).' |
| `resolved_by_user_id` | `NUMBER` | TIDAK | FK -> BNS_APP_USERS.user_id |  | 7 |
| `created_at` | `TIMESTAMP` | YA |  | SYS_EXTRACT_UTC(SYSTIMESTAMP) | 2026-03-02 09:00:00 (otomatis) |

Relasi dari tabel ini: tidak menjadi parent; child dari `BNS_EXTERNAL_ACCOUNT_LINK` lewat `account_link_id`, `BNS_TRADE_ORDER` lewat `order_id`, `BNS_APP_USERS` lewat `resolved_by_user_id`

Aturan integritas: Order must belong to linked account. Resolution uses controlled correction events; never silently overwrites financial history. Full live transfer, KYC and corporate-action schemas are a separate integration design.

## Pemeriksaan sebelum sesi 22

- [x] Setiap tabel di ERD punya satu bagian di data dictionary ini (118 tabel).
- [x] Setiap tabel punya tepat satu `PK`.
- [x] Setiap `FK` menyebut tabel dan kolom yang ditunjuk (216 FK, semua tervalidasi).
- [x] Kolom uang memakai `NUMBER(15,2)`, bukan `FLOAT`.
- [x] Kolom yang nilainya dibatasi (status, jenis, kategori) punya `CK` dengan daftar nilainya.
- [x] Setiap kolom punya satu contoh nilai simulasi.
