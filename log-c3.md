# Implementation Log: Backend Slice C3 (onboarding: risk profile and account applications)

| | |
| --- | --- |
| Date | 4 December 2026 |
| Branch | `feat/backend-slice-c3`, created from `feat/backend-slice-e1` at `a9fc9b6` (E1 is still open as pull request #13, so C3 is built on top of it) |
| Commits | 4 commits, 1 commit for this log (commit 5) and this log's update with the DEV results |
| Size | 32 files changed (6 new, 26 changed), 1,478 lines added, 164 removed (without this log) |
| Scope | A versioned risk questionnaire scored on the server, account applications approved by the system, and the paper account opened inside the application. `POST /accounts` is removed |
| Schema | No new table or column. Two unique keys and two indexes on the onboarding tables. TEST was rebuilt with `db:build:test`; DEV was rebuilt with the user's permission (section 4) |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, `log-c1.md`, `log-c2.md`, `log-d1.md`, `log-d2.md`, `log-e1.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline a9fc9b6..feat/backend-slice-c3
git diff --stat -M a9fc9b6..feat/backend-slice-c3
```

---

## 1. Summary

C3 closes the onboarding gap in the developer guide's endpoint list (11.4: `POST /applications`, `GET /applications/{id}`, `POST /risk-assessments`) and section 12.1: record the terms and a risk assessment before the account, and open the account, first run and starting cash atomically and idempotently. It was carried over as "not done" since slice B1. The name C3 follows slice C (account experience) in the guide.

Three decisions were made with the user before the work started:
- **The system approves at once.** No staff review queue: a complete application is approved in the same request.
- **`POST /applications` replaces `POST /accounts`.** There is one way to open an account, so every account has an application and a risk profile.
- **The risk band is a gate only.** A current result is needed to apply; the band is shown but does not limit trading or warn on orders.

What was built:
1. **Questionnaire.** `onboarding.rules.js` holds 5 questions (Indonesian) with options A, B and C, version `SIM-RQ-3`, scoring `SIM-RS-3`. `GET /risk-questionnaire` shows them without their points.
2. **Risk results.** `POST /risk-assessments` with the version and the answers. An older version is `409 QUESTIONNAIRE_OUTDATED`; missing, unknown or extra answers are `400 VALIDATION_FAILED`. Points A = 0, B = 1, C = 2; score = points / 10 x 100; below 40 CONSERVATIVE, below 70 MODERATE, otherwise AGGRESSIVE; valid for 12 calendar months. Only the option codes are stored. The same answers while the result is current answer 200 and add nothing; other answers add a result that supersedes the previous one. `GET /risk-assessments` marks each one CURRENT, EXPIRED or SUPERSEDED.
3. **Application.** `POST /applications` (`Idempotency-Key`, operation `OPEN_ACCOUNT`), in one transaction after locking the user row: current terms (`403 TERMS_NOT_ACCEPTED`), current risk result (`403 RISK_PROFILE_REQUIRED` or `RISK_PROFILE_EXPIRED`), no open account (`409 ACCOUNT_ALREADY_EXISTS`); then the account, run, cash and ledger accounts, SEED journal and `account.opened` event (`accounts.service.js`, `openAccountIn`); then the application (`APPROVED`, number `APP-YYYYMMDD-XXXXXX`, mode `DEMO`), its history (CREATED and SUBMITTED by the customer, APPROVED by the system) and the link from the risk result to the application. The answer is the application with its `account`, and `Location` points to the application.
4. **Reading.** `GET /applications` and `GET /applications/{id}` (with `events`) for the owner only; another customer's id is `404 APPLICATION_NOT_FOUND`. The acting user of an event is not shown. Staff get `403 CUSTOMERS_ONLY` on both writes.
5. **Removed.** `POST /accounts` and the old `openAccount` service method. Its checks and steps live on in the application.

## 2. Commits and changed files

### 1. `685975e` Add onboarding keys and indexes to the schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/changes_v11.py` | changed | 8 | 3 | `account_application`: unique `account_id`, index `(user_id, created_at)`; `risk_assessment`: unique `supersedes_assessment_id`, index `(user_id, completed_at)`; integrity and purpose texts |
| `database_template/db/01-ddl.sql`, `tools/pg/01-ddl.sql`, `tools/schema_v11.json`, `docs/data-dictionary.md`, `docs/erd-v1.1/*` | regenerated | 92 | 22 | Output of the generator: 118 tables, 216 FKs, 0 errors |
| `database_template/README.md` | changed | 20 | 0 | The new keys and indexes, what the backend stores in the three tables, the TEST check (Indonesian) |

### 2. `625a202` Open paper accounts through an approved application

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/onboarding/onboarding.rules.js` | new | 159 | 0 | Questionnaire, `answerProblems`, `scoreAnswers`, `bandFor`, `validUntil`, `assessmentStatus`, `newApplicationNumber` |
| `backend/src/modules/onboarding/onboarding.repository.js` | new | 177 | 0 | SQL for risk results, applications and their events (owner filter on every read) |
| `backend/src/modules/onboarding/onboarding.service.js` | new | 213 | 0 | The gates, the one-transaction approval, idempotency, a new number if the random one is taken |
| `backend/src/modules/onboarding/onboarding.routes.js` | new | 70 | 0 | Six routes with strict body checks; `Location` only when there is an application |
| `backend/src/modules/accounts/accounts.service.js`, `accounts.controller.js`, `accounts.routes.js` | changed | 41 | 74 | `openAccountIn` (inside the caller's transaction) replaces `openAccount`; `POST /accounts` removed |
| `backend/src/services.js`, `app.js` | changed | 16 | 1 | Wiring of the onboarding repository, service and router |

### 3. `654faab` Test the risk profile and account applications

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/unit/onboarding.test.js` | new | 82 | 0 | 7 tests: questionnaire view, answer checks, scores and band edges, validity (also from 29 February), status, numbers |
| `backend/test/api/onboarding.test.js` | new | 78 | 0 | 5 tests: sign-in needed, answer checks before storing, staff refused, `Idempotency-Key` needed, `POST /accounts` gone |
| `backend/test/integration/onboarding.test.js` | new | 193 | 0 | 7 tests against Oracle (see section 3) |
| `backend/test/helpers/oracleTestApp.js` | changed | 30 | 3 | `completeRiskProfile`, `openPaperAccount`, `MODERATE_ANSWERS`; `newCustomer` also completes the risk profile by default |
| Six other integration tests | changed | 48 | 29 | Open accounts through `openPaperAccount()` or `POST /applications` instead of `POST /accounts` |

### 4. `fdc7d3a` Document slice C3 and bump the version to 0.11.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/docs/openapi.yaml` | changed | 199 | 19 | Six operations, the Onboarding tag, schemas `RiskQuestionnaire`, `RiskAssessment`, `Application`, `ApplicationEvent`; `POST /accounts` removed; version 0.11.0 |
| `backend/README.md` | changed | 45 | 6 | Slice summary, section 6k, endpoints, tests, known limits |
| `README.md` | changed | 4 | 4 | The Swagger steps (questionnaire, then application), new test counts, this log |
| `backend/package.json`, `package-lock.json` | changed | 3 | 3 | Version 0.11.0 |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| Scoring and storage | unit + Oracle | Scores and bands at the edges; the database row holds only the option codes in question order and the score |
| Result chain | Oracle | The same answers return the same result (200); new answers supersede (201, `supersedesAssessmentId`); the list shows CURRENT and SUPERSEDED |
| Questionnaire version | API | An older version is `409 QUESTIONNAIRE_OUTDATED` with the current one; free text, extra fields, unknown questions and options are 400 |
| Terms and risk gates | Oracle | No risk profile `403 RISK_PROFILE_REQUIRED`; an expired one `403 RISK_PROFILE_EXPIRED`; declined terms `403 TERMS_NOT_ACCEPTED`; in each case the same key works once the step is done |
| One transaction (guide 12.1) | Oracle | Application `APPROVED` with the account id, three events, the risk result linked, the account listed, settled cash Rp100,000,000, one `account.opened` event, a COMPLETED receipt pointing to the application |
| Idempotency (TRADE-10/11 style) | Oracle | The same key replays the same body with `Idempotency-Replayed`; a second application with a new key is `409 ACCOUNT_ALREADY_EXISTS`, replayed too, and leaves no application row |
| Concurrency | Oracle | Two applications at the same moment: one 201, one 409; one application and one account |
| Ownership (AUTH-03) | Oracle | Another customer's application is 404, like a missing one; lists show only my own |
| Staff | API | `403 CUSTOMERS_ONLY` on answering and applying |
| Seed data | Oracle | `SIM-APP-0001` of `sim.budi` reads back with its three events and its MODERATE result; the seeded `SIM-RQ-2` result supersedes `SIM-RQ-1` |

## 4. Verification (4 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 225 unit and 95 API tests pass (was 218 and 90) |
| `npm run test:integration` (`PASSSIJO_TEST` rebuilt with the new schema, `seed:test`, ClamAV running) | 108 of 108 pass (12 suites; was 101) |
| `npm run check:openapi` | 117 operations = 117 routes, passed |
| `PASSSIJO_TEST` objects | 118 tables, 57,858 rows after the build, 216 FKs, 118 primary keys, 102 unique keys (was 100), 252 indexes (was 248), every index and object VALID; the four new objects VALID |
| Generator | 118 tables, 216 FKs, 0 errors; reference data unchanged (5,896 rows) |
| Secret scan | run directly before each commit; all passed without changes |
| DEV rebuild (with the user's permission) | `db:build -- --yes`: 118 tables, 57,858 rows, no `ORA-` or `SP2-`; `seed:dev`: 8 demo users, 6 research PDFs, 2 seed attachment files re-recorded (the E1 fix working after a rebuild); `check:data` and `db:check` passed; 102 unique keys, 252 indexes, the four new objects VALID |
| API on the rebuilt DEV (port 3999, stopped afterwards) | `sim.budi` signs in with the code from Mailpit; `GET /risk-questionnaire` gives `SIM-RQ-3` with 5 questions; `GET /risk-assessments` shows `SIM-RQ-2` CURRENT and `SIM-RQ-1` SUPERSEDED; `GET /applications` shows `SIM-APP-0001` APPROVED with CREATED > SUBMITTED > APPROVED; a new application is `409 ACCOUNT_ALREADY_EXISTS` (budi has an account); `POST /accounts` is `404 ROUTE_NOT_FOUND`; no errors in the server log |

No new npm dependency and no new container image.

## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| The generator stopped with a Python syntax error | An apostrophe ("user's") inside a single-quoted string in `changes_v11.py` | Reworded the text without the apostrophe |
| `ORA-01873` in the expiry test | `INTERVAL '400' DAY` has a default precision of 2 digits | `INTERVAL '400' DAY(3)` |
| Two onboarding tests got `429 TOO_MANY_REQUESTS` at sign-in | The test signs in eight users, each with a password and a code step, and reaches the default sign-in limit (20 per 15 minutes) | `LOGIN_RATE_LIMIT_PER_15_MIN=1000` for this test app, as other suites do |
| Counts compared as `1` but arrived as `'1'` | NUMBER columns are fetched as strings (`oracle.js`) | A `count()` helper in the test turns them into numbers |
| The patched `openapi.yaml` was broken | The replacement text contained `$'` (in the pattern `'^[A-Z]$'`), which JavaScript's `String.replace` treats as "the text after the match" | Restored the file and used replacement functions |

## 6. Still to do by hand

- **Restart the API that runs on port 3000** (an older `node src/server.js` was running during the DEV rebuild), so it uses the C3 code. Restart the worker too if it runs.
- **Merge E1 (#13) first**, then open the C3 pull request; C3 is built on top of E1.
- **Change the DEV secrets** (from B3, still open), and the dev-tool advisories (from C2).
- Clients that used `POST /accounts` must switch to `POST /risk-assessments` and `POST /applications`.

## 7. Left for later on purpose

- A staff review of applications (`UNDER_REVIEW`, `ACTION_REQUIRED`, `INFO_PROVIDED`, `REJECTED`) and withdrawing an application. The statuses exist in the schema.
- A suitability warning on orders that do not fit the band; it needs a rule for which stocks count as risky.
- Questionnaire versions in the database instead of in code, so a new version needs no release.
- A notice before a risk result expires.
