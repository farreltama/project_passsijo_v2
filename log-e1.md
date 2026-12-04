# Implementation Log: Backend Slice E1 (devices, sign-in codes, push tokens and deep links)

| | |
| --- | --- |
| Date | 4 December 2026 |
| Branch | `feat/backend-slice-e1`, created from `main` at `505ddcc` (D2 is merged) |
| Commits | 4 commits, 1 commit for this log (commit 5), then a fix for the D2 seed files found while rebuilding DEV (commit 6) and this log's update |
| Size | 73 files changed (12 new, 61 changed), 3,456 lines added, 338 removed (without this log) |
| Scope | E-mailed sign-in codes for new devices and for every staff sign-in, device list and removal, push-token registration, an allow-list of in-app links with an ownership check |
| Schema | One new table (`bns_push_registration`), new columns on `bns_device` and `bns_device_verification`, seven new indexes (two of them partial unique), one notification type. TEST was rebuilt with `db:build:test`; DEV was rebuilt with the user's permission (section 4) |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, `log-c1.md`, `log-c2.md`, `log-d1.md`, `log-d2.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline 505ddcc..feat/backend-slice-e1
git diff --stat -M 505ddcc..feat/backend-slice-e1
```

---

## 1. Summary

E1 is the backend part of slice E in the developer guide: customer new-device verification and the staff OTP step (guide 10.2), device management, push-token registration (no sending yet) and deep links (guide 13.3).

Three decisions were made with the user before the work started:
- **The code e-mail is sent at once**, during the sign-in request, not through the outbox. The outbox would have to store the code until the worker sends it; this way only a hash is ever stored.
- **Staff need a code at every sign-in**, not only on a new device. The code step is their MFA.
- **No switch to skip codes.** The API refuses to start without `EMAIL_ENABLED=true`, also in DEV and TEST. The tests read the codes from a fake mailer.

What was built:
1. **Devices.** A device is a random 32-byte key (base64url, 43 characters) that only the client keeps: the app in its secure storage, sent as `deviceKey`; the browser in the HttpOnly cookie `bions_device` (`SameSite=Strict`, path `/api/v1/auth`). The database stores only its SHA-256. A device is `PENDING`, `TRUSTED` after its first code, and `REVOKED` for good once removed.
2. **Sign-in with a code.** After the password check, a customer on a trusted device gets tokens (200). A new device, or any staff sign-in, gets `202 CODE_REQUIRED` with a challenge id, the masked address and the expiry time; a 6-digit code is e-mailed (subject without the code). The challenge stores the SHA-256 of its id and the SHA-256 of "id : code". `POST /auth/login/verify` must come from the same device. Five tries, `SIGN_IN_CODE_TTL_SECONDS` (600), `SIGN_IN_CODES_PER_15_MIN` (5); a new code cancels the older one; an SMTP failure cancels the challenge and answers `503 CODE_NOT_SENT`; a user without an e-mail address gets `403 VERIFICATION_UNAVAILABLE`.
3. **A right code**, in one transaction: the challenge is `VERIFIED`, the device `TRUSTED`, the e-mail address verified (first time only), the session starts with `mfa_verified_at`, and a new device is audited (`DEVICE_TRUSTED`) with an outbox event `security.new_device`. The fifth wrong code is audited as `SIGN_IN_CODE_FAILED`.
4. **New-device notice.** The worker turns `security.new_device` into `NEW_DEVICE_SIGN_IN` (category `SECURITY`, required, channels `IN_APP`, `PUSH`, `EMAIL`) with the link `/settings/devices`.
5. **Staff MFA.** `STAFF_MFA_REQUIRED` is gone. Staff routes always need a session with `mfa_verified_at` (`403 MFA_REQUIRED` otherwise). `staff:create` now needs `--email`.
6. **My devices.** `GET /me/devices` (current one marked), `PATCH /me/devices/{id}` (label cleaned of control and invisible characters), `POST /me/devices/{id}/revoke`: device `REVOKED`, its sessions and refresh tokens ended (`DEVICE_REVOKED`), its push token ended, audited, all in one transaction. A removed device gets `403 DEVICE_REVOKED` at its next sign-in, and a browser loses its device cookie.
7. **Push tokens.** `GET`/`PUT`/`DELETE /me/push-registration` for the FCM token of the current device. The same token again only updates `lastSeenAt`; a new token replaces the old one; a token active on another device moves here. Partial unique indexes keep one `ACTIVE` row per device and per token. The token is never returned (only its last 6 characters). Logout ends it.
8. **Deep links.** `shared/deepLinks.js` holds the allow-list (`/home`, `/portfolio`, `/orders`, `/orders/{id}`, `/accounts/{id}`, `/documents/{id}`, `/support/cases/{id}`, `/posts/{id}`, `/research/{id}`, `/notifications`, `/settings/devices`, `/security`): numeric ids only, no query, fragment or host, at most 200 characters. The worker refuses to store a notification with any other link. `POST /me/deep-links/check` answers `400 DEEP_LINK_NOT_ALLOWED`, or `allowed: true|false` after the owning module's own read check.

## 2. Commits and changed files

### 1. `f99b2ca` Add device, sign-in code and push token columns to the schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/changes_v11.py` | changed | 43 | 9 | `bns_device`: `client_type`, `label`, `trusted_at`, `revoked_at`, check `revoked`; `bns_device_verification`: purpose `STAFF_SIGN_IN`, `code_hash` (length 64), `client_type`, two indexes; `bns_auth_session`: reason `DEVICE_REVOKED`, index on device; new table `bns_push_registration` with check `ended`, two partial unique indexes and a user index |
| `database_template/tools/seed_v11.py` | changed | 22 | 13 | Device rows with the new columns, challenge rows with `code_hash`, one push token for `sim.budi`, notification type `NEW_DEVICE_SIGN_IN` (`SIM-NOTIF-4`) |
| `database_template/tools/domains.json` | changed | 1 | 1 | The new table in the "Identity" domain (edited by hand: `gen_diagrams` needs graphviz) |
| `database_template/db/*.sql`, `tools/pg/*`, `tools/schema_v11.json`, `docs/data-dictionary.md`, `docs/erd-v1.1/*` | regenerated | 720 | 90 | Output of the generator: 118 tables, 216 FKs, 0 errors |
| `database_template/README.md` | changed | 30 | 7 | Counts (118 tables, 57,858 rows, 5,896 reference rows), the new objects and what each is for, the TEST check (Indonesian) |

### 2. `7f62dc1` Add sign-in codes, devices, push tokens and deep links

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/identity/device.rules.js` | new | 95 | 0 | Device keys, `codePurpose`, `newChallenge`, `hashCode`, `codeMatches` (constant time), `afterWrongCode`, `maskEmail`, `cleanLabel` |
| `backend/src/modules/identity/device.repository.js` | new | 318 | 0 | SQL for devices, their sessions, code challenges (locked while checked) and push registrations |
| `backend/src/modules/identity/signInCode.js` | new | 44 | 0 | The code e-mail (Indonesian with an English line; the code never in the subject) and its Message-ID |
| `backend/src/modules/identity/auth.service.js` | changed | 264 | 33 | `login` with the device and code steps (outcome-style transaction), `verifyCode`, logout ends the push token |
| `backend/src/modules/identity/auth.controller.js`, `auth.mapper.js`, `auth.routes.js`, `auth.schemas.js`, `auth.repository.js`, `refreshCookie.js` | changed | 125 | 30 | The device cookie, the 202 answer, `POST /auth/login/verify`, `deviceKey` required for MOBILE and refused for WEB, e-mail required at registration, sessions with `device_id` and `mfa_verified_at` |
| `backend/src/modules/identity/devices.service.js`, `devices.routes.js` | new | 204 | 0 | Device list, rename, revoke; push token read, register, remove |
| `backend/src/shared/deepLinks.js` | new | 64 | 0 | The allow-list, `parseDeepLink`, `deepLink` |
| `backend/src/modules/deeplinks/*` | new | 69 | 0 | `POST /me/deep-links/check` with the owning services' read checks |
| `backend/src/modules/notification/*` | changed | 35 | 0 | `security.new_device` → `NEW_DEVICE_SIGN_IN` (texts and `deviceFacts`); links must be on the allow-list |
| `backend/src/services.js`, `app.js` | changed | 46 | 13 | Wiring: the mailer (injectable for tests), the device repository, the devices and deep-link services and routes |
| `backend/src/config.js`, `server.js`, `middleware/requireStaffRole.js`, `db/schemaCheck.js` | changed | 18 | 10 | `SIGN_IN_CODE_TTL_SECONDS`, `SIGN_IN_CODES_PER_15_MIN`; `STAFF_MFA_REQUIRED` removed; no start without e-mail; staff always need MFA; four new required columns |
| `backend/scripts/staff-create.js`, `.env.example`, `.env.test.example`, three route comments | changed | 20 | 19 | `--email` required; `EMAIL_ENABLED=true` in the example |

### 3. `9714a2a` Test sign-in codes, devices, push tokens and deep links

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/helpers/signIn.js` | new | 96 | 0 | Fake mailer, stable test device keys, `startSignIn` and `signIn` (reads the code and verifies) |
| `backend/test/helpers/fakeRepositories.js`, `buildTestApp.js`, `oracleTestApp.js`, `testConfig.js` | changed | 171 | 17 | Fake device and outbox repositories, e-mail addresses for the demo users, the fake mailer in both test apps, a high code limit for Oracle tests, `newCustomer` with an e-mail |
| `backend/test/unit/devices.test.js` | new | 149 | 0 | 14 tests: keys, codes, tries, masking, labels, the code e-mail, the deep-link list (18 refused paths), the notice text |
| `backend/test/api/devices.test.js` | new | 301 | 0 | 20 tests: the whole flow with fake repositories (see section 3) |
| `backend/test/integration/devices.test.js` | new | 208 | 0 | 7 tests against Oracle |
| Other API, unit and integration tests | changed | 93 | 59 | Sign-in through `signIn()`; test staff users get an e-mail; the old MFA-switch tests now test a session without the code step |

### 4. `6a6da1d` Document slice E1 and bump the version to 0.10.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/docs/openapi.yaml` | changed | 235 | 8 | Eight new operations, the 202 login answer, `CodeRequired`, `Device`, `PushRegistration`, version 0.10.0 |
| `backend/README.md` | changed | 65 | 16 | Section 6j, the sign-in steps, setup with Mailpit, endpoints, tests, known limits |
| `README.md` | changed | 17 | 10 | Mailpit before starting the API, the code step in Swagger, 118 tables and 57,858 rows, new test counts, this log |
| `backend/package.json`, `package-lock.json` | changed | 3 | 3 | Version 0.10.0 |

### 6. `41fd62d` Re-record seed attachment files that survive a rebuild

A bug from slice D2, found while rebuilding DEV (section 5).

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/files/files.fixtures.js` | changed | 18 | 8 | `attachSeedUploadFiles` reads and hashes a file that is already stored; when the row does not match it, the row gets the true size and hash and goes back to `PENDING`. A matching row keeps its scan result |
| `backend/test/unit/uploads.test.js` | changed | 41 | 1 | One test: a new file is written, a kept file is not replaced but its row is fixed, a matching row and an unknown type are left alone |
| `backend/scripts/seed-dev.js` | changed | 1 | 1 | The message says "written or re-recorded" |
| `README.md` | changed | 1 | 1 | 218 unit tests |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| New-device verification | API + `devices.test.js` (Oracle) | A new phone gets `202` with the masked address, one e-mail with the code in the text only, and no session; only hashes are stored; the code signs in, trusts the device, verifies the address and queues one `security.new_device`; the same device then signs in with the password alone |
| Browser device cookie | API | The cookie is HttpOnly, `SameSite=Strict`, path `/api/v1/auth`; without it the challenge is `CODE_CHALLENGE_INVALID`; with it the next sign-in needs no code |
| Staff OTP at every sign-in | API + Oracle | Two sign-ins give two `STAFF_SIGN_IN` codes; sessions have `mfa_verified_at`; a staff session without it gets `403 MFA_REQUIRED` |
| Wrong, old, expired and foreign codes | API + Oracle | `CODE_INVALID` with `attemptsLeft`, `TOO_MANY_ATTEMPTS` on the fifth (row `FAILED`, attempt count 5, one audit row), then even the right code is `CODE_CHALLENGE_ENDED`; a newer code ends the older one; a late code is `CODE_EXPIRED`; another device's key is `CODE_CHALLENGE_INVALID` |
| Code limits and failures | API | The per-user limit gives `429 TOO_MANY_CODES` until the window passes; no address gives `403 VERIFICATION_UNAVAILABLE`; an SMTP failure gives `503 CODE_NOT_SENT` and a canceled challenge |
| Removing a device | API + Oracle | Sessions, refresh tokens and the push token end in one transaction (checked in the tables); the old access token is `SESSION_ENDED`, the refresh token refused; the device's next sign-in is `403 DEVICE_REVOKED`; other devices keep working |
| Push tokens | API + Oracle | Register (201), again (200), replace, move to another device (the partial unique indexes hold), bad tokens and providers refused, logout ends the token |
| New-device notice | Oracle | The event becomes one `NEW_DEVICE_SIGN_IN` (`SECURITY`, link `/settings/devices`); a second delivery is a duplicate |
| Concurrent first sign-in | Oracle | Two first sign-ins from the same new device at once both get `202` and make one device row |
| Deep links | unit + API + Oracle | Only listed paths parse; my account and order are `allowed: true`, another customer's are `false`; other paths are `400 DEEP_LINK_NOT_ALLOWED` |

## 4. Verification (4 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 217 unit and 90 API tests pass; 218 unit after commit 6 |
| `npm run test:integration` (`PASSSIJO_TEST`, rebuilt with the new schema, `seed:test`, ClamAV running) | 101 of 101 pass (11 suites) |
| `npm run check:openapi` | 112 operations = 112 routes, passed |
| `PASSSIJO_TEST` objects | 118 tables, 57,858 rows after the build, 216 FKs, 118 primary keys, 100 unique keys, 248 indexes (was 241), every index and object VALID |
| Generator | 118 tables, 216 FKs, 0 errors; reference data 5,896 rows (one new notification type) |
| API start without e-mail | stops with `email_required` |
| API start on the old DEV schema | stops with `schema_too_old` (the four new columns); DEV needs a rebuild |
| DEV rebuild (with the user's permission) | `db:build -- --yes`: 118 tables, 57,858 rows, no `ORA-` or `SP2-`; `seed:dev`: 8 demo users; `check:data` and `db:check` passed |
| API start on the rebuilt DEV | `/health/ready` answers `ready`; an unknown user's sign-in gets 401 |
| DEV seed attachments after commit 6 | `seed:dev` re-recorded 2 rows (a second run: 0); rows 1 and 3 match their files; the worker scanned both `CLEAN` with ClamAV; row 2 stays `BLOCKED` with no file; `check:data` passed |
| Secret scan | run directly before each commit. Commits 1, 2 and 4 passed after rewording two lines (a code comment and an OpenAPI example). In commit 3 the pattern check flagged five fake test passwords that were already in the tests before this slice; the real-secret checks passed, and the user approved the commit |

No new npm dependency and no new container image.

## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| `cleanLabel` held raw invisible characters in its regular expression | The file writer turned `​`-style escapes into the characters themselves | Rewrote the line with a script that builds the escapes at run time; the line is plain ASCII now |
| `npx jest` failed with "Must use import" | Jest needs `--experimental-vm-modules` for ESM | Use the npm scripts (`test:unit`, `test:api`, `test:integration`) |
| 14 integration tests failed with `VERIFICATION_UNAVAILABLE` | Test staff users were made without an e-mail address | `email: <username>@it.bions.test` in the three tests that provision staff |
| `oracle.test.js` and `documents.test.js` had their own `signIn` | The new helper had the same name | Imported as `signInWithCode` there |
| A wrong-password test answered 400 | MOBILE now needs a device key | `startSignIn()` sends one |
| `email.test.js` expected an unverified address | The first code now verifies the address | The test clears `email_verified_at` for its "unverified" customer |
| The code-limit test still got 429 after 15 minutes | The window includes its start (`>=`), the same as the SQL | The test moves the clock 15 minutes and 1 second |
| The notification check used `typeCode` | The list returns `type` and `category` | Fixed in the test |
| After the DEV rebuild, `seed:dev` wrote files for 0 post attachments, and rows 1 and 3 kept the seed's made-up size and hash, so their downloads would fail the SHA-256 check (bug from D2) | A rebuild resets the rows but the files from the earlier seed stay in storage, and `attachSeedUploadFiles` skipped every key that already had a file | Commit 6: a kept file is hashed and the row is fixed when it differs |

## 6. Still to do by hand

- **Keep Mailpit running** for DEV: every new device and every staff sign-in needs a code from http://localhost:8025.
- **Change the DEV secrets** (from B3, still open), and the dev-tool advisories (from C2).
- **Open the E1 pull request** after review.

## 7. Left for later on purpose

- Sending push messages through FCM (tokens are only registered).
- Other code channels: authenticator app (TOTP), SMS, passkeys; a recovery path for a lost mailbox.
- "Ask again after N days" for trusted devices, and IP or place in the device list.
- A separate "verify / change my e-mail" flow.
- The rate limits are still counted in memory per API instance.
