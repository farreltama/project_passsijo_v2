# Implementation Log: Backend Slice C2 (documents and e-mail)

| | |
| --- | --- |
| Date | 3 December 2026 |
| Branch | `feat/backend-slice-c2`, created from `main` at `977a8f4` (C1 is merged) |
| Commits | 9 commits + 2 commits for this log |
| Size | 49 files changed (17 new, 32 changed), 3,709 lines added, 195 removed (without this log) |
| Scope | Private file storage, PDF trade confirmations and monthly statements, document routes, e-mail copies of notifications over SMTP |
| Schema | One generator change (two partial unique keys on `bns_generated_document`, one index on `bns_market_quote`) and one reference-data change (`DOCUMENT_READY`, e-mail channels). No new table or column. DEV and TEST were rebuilt with `db:build` |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, `log-c1.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline 977a8f4..feat/backend-slice-c2
git diff --stat -M 977a8f4..feat/backend-slice-c2
```

---

## 1. Summary

C2 finishes slice C of the developer guide (section 1.3): the documents a customer can download, and a second delivery channel for notifications.

1. **Schema keys.** The generator can now make plain indexes. `bns_generated_document` gets one unique key per document type, so a repeated request can never add a second confirmation or statement. `bns_market_quote` gets an index for "newest quote of a stock".
2. **Private file storage.** Server-made keys, a strict key pattern, no way out of the storage folder, no symbolic links, write-then-link (no half files, no overwrite).
3. **Trade confirmations.** When an order ends with fills, the outbox handler asks for a confirmation. The worker renders it, stores it with its SHA-256, and sends a `DOCUMENT_READY` notification.
4. **Monthly statements.** A customer asks for a finished month (WIB). The statement shows balances from posted journals, cash movements, every trade with its saved fees, and holdings.
5. **PDF rules.** SIMULATED banner and "page X of Y" on every page, repeated table headers, Indonesian or English text and numbers, byte-identical output for the same data, numbers only from saved rows (DOC-01).
6. **Routes.** List, request a statement, view and download, owner only. Downloads are checked against the saved SHA-256 and never cached.
7. **E-mail.** With `EMAIL_ENABLED=true`, account, support and document notices also go out by e-mail (Nodemailer, Mailpit in DEV). This happens only for verified addresses and only while the user's switch allows it. Temporary errors are retried with backoff. The JOB-02 duplicate caveat is proven by a test and softened by a stable Message-ID.

Push notifications were left for slice E on purpose: `bns_device` has no push-token column, and push needs Firebase.

## 2. Commits and changed files

### 1. `c352aa1` Add document generation keys and a newest-quote index to the schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/build_schema.py` | changed | 11 | 2 | `indexes=[...]` on tables and patches ("Added index: …" in the changelog); names `ix_bns_<table>_<name>`; checks that columns exist and names are unique |
| `database_template/tools/gen_sql.py` | changed | 4 | 0 | Section "5. Index biasa" with `CREATE INDEX` for Oracle and PostgreSQL |
| `database_template/tools/gen_docs.py` | changed | 4 | 3 | Plain indexes in the data dictionary, the DBML and the HTML |
| `database_template/tools/changes_v11.py` | changed | 4 | 1 | `ix_bns_market_quote_newest (instrument_id, dataset_id, observed_at)`; partial uniques `confirmation (order_id, version_no)` and `statement (paper_run_id, period_start, period_end, version_no)` |
| `database_template/db/01-ddl.sql`, `tools/pg/01-ddl.sql`, `tools/schema_v11.json`, `docs/data-dictionary.md`, `docs/erd-v1.1/schema.dbml` | regenerated | 428 | 123 | Output of the generator |
| `database_template/README.md` | changed | 12 | 0 | The three objects, 220 indexes, and the ROLLBACK test (`ORA-00001` on duplicates, version 2 accepted) |

### 2. `e1277df` Add private file storage for generated documents

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/shared/fileStorage.js` | new | 140 | 0 | `newKey`, `put` (temp file with `wx`, then `link`; `EEXIST` refuses an overwrite), `openReadStream`, `read`, `head`, `delete`; key pattern, root check, symbolic-link and junction refusal |
| `backend/src/config.js` | changed | 8 | 0 | `FILE_STORAGE_DIR` (default `var/files`), resolved once |
| `backend/.gitignore`, `backend/.env.example` | changed | 7 | 0 | `var/` is ignored; the new setting is explained |
| `backend/test/unit/fileStorage.test.js` | new | 83 | 0 | Round trip, no overwrite, no temp file left, 11 bad keys, a junction pointing outside |

### 3. `2962d63` Add the DOCUMENT_READY notice type and e-mail channels to the seed

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/seed_v11.py` | changed | 9 | 2 | Type 9 `DOCUMENT_READY` (ACCOUNT, required); `NT_CHANNELS`: e-mail for `ACCOUNT_APPROVED`, `SUPPORT_REPLY`, `DOCUMENT_READY` (`SIM-NOTIF-2`) |
| `database_template/db/02a-reference.sql`, `tools/pg/02-seed.sql` | regenerated | 6 | 4 | 57,849 rows in all, 5,893 reference-only |

### 4. `2b8f649` Generate PDF trade confirmations and monthly statements

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/documents/documents.rules.js` | new | 123 | 0 | Statement period in WIB (`startsAt`, `cutoffAt`), `needsConfirmation`, exact confirmation and statement totals in BigInt sen (half-up average price), retry wait, WIB times, download file names |
| `backend/src/modules/documents/documents.render.js` | new | 414 | 0 | PDFKit A4: banner, context line and "page X of Y" on every page, tables that repeat their header, fixed creation date (identical bytes), `pdfText()` for characters the built-in fonts lack, Indonesian and English labels |
| `backend/src/modules/documents/documents.repository.js` | new | 401 | 0 | Document rows and events, `lockNextPending` (`SKIP LOCKED`, backoff from the last `FAILED` event), confirmation data (fills with their fee sums, fee lines by code), statement data (balances from posted journals by normal side, transfers and seed cash, fills, holdings at the cutoff) |
| `backend/src/modules/documents/documents.service.js` | new | 260 | 0 | `requestConfirmation`, `requestStatement` (404/409 rules, race falls back to the existing row), list, get, download (owner, ready, SHA-256), `generateNext` (one transaction; delete the file and record the failure on error; `FAILED` after 5 attempts) |
| `backend/src/modules/documents/documents.job.js` | new | 24 | 0 | Worker job `document_generation`, up to 5 documents per tick |
| `backend/src/modules/notification/notification.rules.js`, `.service.js`, `.repository.js` | changed | 37 | 0 | `DOCUMENT_READY` template (no amounts), `document.ready` event, `documentFacts` |
| `backend/src/workerJobs.js` | changed | 40 | 4 | `createOutboxHandlers`: order end events also request a confirmation; job order dispatcher → documents → data check |
| `backend/package.json`, `package-lock.json` | changed | 167 | 3 | `pdfkit` 0.20.2, pinned |
| `backend/test/unit/documents.test.js` | new | 204 | 0 | Rules, a 150-trade statement PDF, an English confirmation PDF |
| `backend/test/integration/hardening.test.js`, `worker.test.js` | changed | 2 | 2 | Leave out the new job like the dispatcher |

### 5. `d95df69` Add document routes for listing, statements and PDF downloads

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/documents/documents.routes.js` | new | 76 | 0 | The four routes with zod checks; download headers (attachment, `private, no-store`, `nosniff`, `X-Document-SHA256`) |
| `backend/src/modules/documents/documents.repository.js` | changed | 7 | 3 | A confirmation includes fills at its cutoff moment (`<=`) |
| `backend/src/services.js`, `backend/src/app.js` | changed | 10 | 2 | Wiring; CORS exposes `Content-Disposition` and `X-Document-SHA256` |
| `backend/docs/openapi.yaml` | changed | 127 | 1 | Tag `Documents`, `DocumentId`, the `Document` schema, four operations |
| `backend/test/helpers/pdfText.js` | new | 29 | 0 | Reads the text of a PDFKit file page by page (shared by unit and integration tests) |
| `backend/test/integration/documents.test.js` | new | 233 | 0 | New suite, see section 3 |
| `backend/test/api/resources.test.js`, `test/unit/documents.test.js` | changed | 23 | 22 | 401 and 400 checks; the unit test uses the shared helper |

### 6. `3f3a85d` Send e-mail copies of notifications through SMTP

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/notification/email.rules.js` | new | 65 | 0 | Permanent vs temporary errors, retry wait, Message-ID per notification, plain-text e-mail with a SIMULATED footer and a one-line subject |
| `backend/src/modules/notification/email.service.js` | new | 97 | 0 | `emailBlocker` (active user, verified address, allowed channel, switch and consent) and `sendNext` (lock, check again, send, SENT / FAILED / next attempt) |
| `backend/src/modules/notification/email.job.js` | new | 20 | 0 | Worker job `email_delivery`, only when `EMAIL_ENABLED=true` |
| `backend/src/shared/mailer.js` | new | 38 | 0 | Nodemailer transport with short timeouts, no file or URL access |
| `backend/src/modules/notification/notification.repository.js` | changed | 88 | 7 | `insertOnce` returns the id; `emailContact`, `queueDelivery` (worker clock as `created_at`), `lockNextEmail` (due time from the attempt number), `finishDelivery` |
| `backend/src/modules/notification/notification.service.js`, `.rules.js` | changed | 30 | 10 | Queue the e-mail in the same transaction; `deliveryAvailable` shows the channels really delivered |
| `backend/src/config.js`, `backend/.env.example` | changed | 22 | 0 | `EMAIL_ENABLED`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `MAIL_FROM` |
| `backend/src/workerJobs.js`, `backend/src/services.js` | changed | 28 | 8 | Mailer, e-mail service and job; `emailEnabled` for the handlers |
| `backend/package.json`, `package-lock.json` | changed | 11 | 0 | `nodemailer` 10.6.0, pinned |
| `backend/docs/openapi.yaml` | changed | 1 | 1 | `deliveryAvailable` text |
| `backend/test/unit/email.test.js` | new | 117 | 0 | Rules and the send step with a fake repository and mailer |
| `backend/test/integration/email.test.js` | new | 193 | 0 | New suite, see section 3 |
| `backend/test/integration/documents.test.js`, `experience.test.js` | changed | 5 | 4 | Day range 20–28 December; the handler result now has `notificationId` and `emailQueued` |

### 7. `1cddf26` Share one passphrase constant for throwaway test customers

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/helpers/oracleTestApp.js`, `backend/test/integration/email.test.js` | changed | 6 | 3 | `TEST_CUSTOMER_PASSWORD`, so the test passphrase is written once |

### 8. `acbac3e` Document slice C2 and bump the version to 0.7.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/README.md` | changed | 93 | 12 | C2 summary, folders, worker jobs 9–11, section 6g, endpoints, tests, limits |
| `database_template/README.md` | changed | 20 | 5 | Row counts and the `SIM-NOTIF-2` channel table (Indonesian) |
| `README.md` | changed | 3 | 3 | Test counts; this log |
| `backend/docs/openapi.yaml`, `backend/package.json`, `backend/package-lock.json` | changed | 4 | 4 | Version 0.7.0 |

### 9. `5109340` Say SIMULATED once in e-mail subjects and record the Mailpit check

Made after the log, when e-mail was tried on DEV with a real Mailpit.

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/notification/email.rules.js` | changed | 7 | 2 | The subject starts with `[SIMULASI]` / `[SIMULATED]` and drops a title's "(SIMULASI)" ending |
| `backend/test/unit/email.test.js` | changed | 4 | 0 | Subjects in both languages |
| `backend/README.md`, `log-c2.md` | changed | 3 | 2 | How to see the e-mail in Mailpit; the DEV check |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| DOC-01 fees from saved lines | unit + `documents.test.js` | The fee total printed in the confirmation equals `SUM(bns_fill_charge.amount)` of the order's fills; statement fees are the sum of the fills' saved fees |
| DOC-01 no duplicate document | `documents.test.js` + ROLLBACK test on the schema | The same events delivered twice give one confirmation; the same statement asked twice gives 202 then 200 with the same id; the unique keys refuse a second row |
| Documents say SIMULATED (guide 15.2) | unit | Banner and "page X of Y" on every page of a 3-page statement; header row repeated after a page break |
| Same data, same file | unit | Two renders give the same SHA-256 |
| AUTH-03 for documents | `documents.test.js` | Another customer gets 404 for the document, its download, the account's list and a statement request |
| Download integrity | `documents.test.js` | Headers and SHA-256 match the row. (The service answers `503 DOCUMENT_FILE_UNAVAILABLE` for a missing or changed file; no test covers that path yet.) |
| JOB-02 for e-mail | `email.test.js` | A lost update after a successful send sends the e-mail again with the same Message-ID; the in-app notification stays single |
| Preferences checked right before sending (guide 15.3) | unit + `email.test.js` | Switching e-mail off after it was queued means nothing is sent; unverified or inactive users get nothing |
| Retries | unit + `email.test.js` | Temporary errors wait exactly 1, 2, 4 … minutes, at most 5 attempts; permanent errors stop at once |

## 4. Verification (3 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 167 unit and 61 API tests pass |
| `npm run test:integration` (`PASSSIJO_TEST`, rebuilt with the new seed) | 81 of 81 pass (8 suites) |
| `npm run check:openapi` | 57 operations = 57 routes, passed |
| `npm audit --omit=dev` | 0 vulnerabilities in runtime dependencies |
| `PASSSIJO_DEV` rebuild (`db:build`, `seed:dev`, `check:data`) | 116 tables, 57,849 rows, no ORA/SP2 errors, data check passed |
| API and worker on `PASSSIJO_DEV` | restarted after the rebuild; the worker lists `document_generation` and passes its data check |
| E-mail on `PASSSIJO_DEV` with Mailpit `v1.34.0` | `EMAIL_ENABLED=true`; the worker started with `email_delivery`. As `sim.budi`, `POST /accounts/1/statements` for 2026-11 and 2026-10 gave 202; each document was `GENERATED` within 2 seconds and downloaded as a PDF; each sent one e-mail to `budi.sim@example.com` (plain text, no attachment, SIMULATED footer, path `/documents/<id>`). The delivery rows are `SENT` with `<bions-notification-<id>@bions.example>`; the worker log shows `document_generated` then `email_sent`, without the address |
| Secret scan | every commit scanned; one finding in commit 6 was reviewed: the fixed passphrase of throwaway test customers, already in the repository (see section 5) |

## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| The newest PDFKit (0.21.0) was 13 days old | Rule: dependencies at least two weeks old | Pinned 0.20.2 |
| `put` replaced an existing file | `rename` overwrites on every platform | Write a temp file, then `link` it (`EEXIST` refuses), then remove the temp file |
| A test could not find the banner text in the PDF | PDFKit writes text as hex pieces split by kerning numbers | `test/helpers/pdfText.js` joins the pieces |
| An em dash in a name disappeared from the PDF | The built-in PDF fonts only have Latin-1 | `pdfText()` maps dashes, quotes and "…" and replaces other characters with `?` |
| Starting cash showed up as a withdrawal | The seed journal is neither a top-up nor a withdrawal | Its own `SEED` line, "Modal awal simulasi" |
| Statement dates were off by the time zone | `AT TIME ZONE` on a plain `TIMESTAMP` | `FROM_TZ(col, 'UTC') AT TIME ZONE 'Asia/Jakarta'` |
| A confirmation showed no fills | The fill and the request happen at the same clock moment, and the query kept only fills before the cutoff | Confirmations include fills at the cutoff (`<=`); statements keep their exclusive month end |
| The documents test failed now and then | On 29 December 2027 a buy has no T+2 day in the calendar (31 December is no settlement day, the calendar ends in 2027): `503 SETTLEMENT_CALENDAR_MISSING` | The test picks 20–28 December |
| A C1 test failed | It compared the handler result exactly, which now has two more fields | Expectation updated |
| The first Mailpit e-mail had the subject "[SIMULASI] Laporan bulanan siap (SIMULASI)" | Some in-app titles already end with "(SIMULASI)" | The subject drops that ending and starts with `[SIMULASI]` (or `[SIMULATED]` in English); the second e-mail showed "[SIMULASI] Laporan bulanan siap" |
| A commit went in while the secret scan reported a finding | The scan's output was piped into `tail`, which hid its exit code | The finding was reviewed (not a secret: the passphrase of throwaway test customers, the same text as in `oracleTestApp.js`), moved to one shared constant, and every later commit ran the scan directly before `git commit` |

## 6. Still to do by hand

- **Change the DEV secrets** (from B3, still open): the `PASSSIJO_DEV` password, `JWT_SECRET_HEX` and `DEV_DEMO_PASSWORD`.
- **Dev-tool advisories.** `npm audit` now reports advisories in tools used only for development (`cross-spawn` under ESLint, `glob` under Jest). Runtime dependencies have none. Update those tools in a separate change.
- **Open the C2 pull request** after review.

## 7. Left for later on purpose

- Push notifications (slice E): a push-token column and Firebase are needed.
- An e-mail verification flow. Today only addresses that already have `email_verified_at` get e-mail.
- Automatic month-end statements, corrected document versions (`supersedes_document_id`), and e-mail attachments.
- A cleanup job for a file left behind when the worker dies between storing a PDF and committing.
- Shared storage (an object store) for more than one API or worker machine.
