# Implementation Log: Backend Slice D2 (uploads and published research)

| | |
| --- | --- |
| Date | 4 December 2026 |
| Branch | `feat/backend-slice-d2`, created from `main` at `728a51f` (D1 is merged) |
| Commits | 5 commits, 2 commits for this log, and 1 fix (commit 8, demo attachment files on DEV) |
| Size | 52 files changed (15 new, 37 changed), 5,364 lines added, 102 removed (without this log) |
| Scope | Quarantined uploads scanned by ClamAV, published research with a four-eyes workflow, access grants, scheduled publishing, post attachments and research links |
| Schema | One new table (`bns_stored_file`), one new column on two existing tables, seven new indexes, one new unique key, and a second research publisher in the demo data. TEST and DEV were rebuilt with `db:build` |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, `log-c1.md`, `log-c2.md`, `log-d1.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline 728a51f..feat/backend-slice-d2
git diff --stat -M 728a51f..feat/backend-slice-d2
```

---

## 1. Summary

D2 is the second half of slice D in the developer guide (section 1.3): "published research and controlled uploads", with the acceptance case FILE-01 (a file is quarantined and scanned, and only a clean file can be used).

1. **One table for every upload.** `bns_stored_file` records the purpose, the uploader, a server-made storage key, the declared type and the type read from the bytes, the size, the SHA-256, the scan status and result, and when and why the content was deleted. The row stays after the content is gone, as evidence.
2. **Quarantine first.** An upload is streamed to a temporary file while its size is counted and its hash computed, then moved into storage as `PENDING`. Nothing is shown or downloaded until the worker has scanned it. The type is taken from the first bytes (PDF, PNG, JPEG, WebP), never from the name; SVG, HTML and anything else are refused with `415`. The size limit is checked while streaming (`413`), and at most 20 uploads an hour per user (`429`).
3. **ClamAV.** The worker job `file_scan` sends each `PENDING` file to clamd (`INSTREAM`) and sets `CLEAN`, or `BLOCKED` (content deleted at once, signature kept), or retries after 1, 2, 4, 8 … minutes and gives up as `FAILED` after 5 attempts. A scanner error is never taken as "clean". Uploads are off unless `UPLOADS_ENABLED=true` and `CLAMAV_HOST` is set; the API refuses to start with one and not the other.
4. **Cleanup.** The job `upload_cleanup` deletes uploads never used within `UPLOAD_RETENTION_HOURS` (24) and temporary files left by a crash.
5. **Research documents and versions.** Staff with `RESEARCH_PUBLISHER` create documents (`PUBLIC`, `ENTITLED`, `INTERNAL`) and versions with a PDF, one to ten authors (exactly one `LEAD`, each with a conflict disclosure) and optional trading ideas. Only one version of a document can be in progress at a time, and a file belongs to one version only.
6. **Four eyes.** The workflow is submit → approve (now or at a scheduled time) → publish → withdraw, with request-changes going back to the author. Whoever submitted a version cannot approve it or ask for changes; the demo data has a second publisher, `sim.editor`, for that. Publishing a new version supersedes the old one; withdrawing the last published version withdraws the document. Every step is a workflow event and an audit row.
7. **Scheduled publishing.** The job `research_publish` publishes approved versions whose time has come, in the approver's name.
8. **Reading research.** Customers see `PUBLIC` documents, `ENTITLED` documents only with an active grant, and never `INTERNAL` ones. Only `PUBLISHED` and `SUPERSEDED` versions of an `APPROVED` document are shown; anything else is `404 RESEARCH_NOT_FOUND`, so a reader cannot tell a hidden document from a missing one. Staff grant and revoke access, append-only.
9. **Post attachments and research links.** A post or reply can carry up to 4 of the author's own uploads and cite up to 3 published versions of public research. Other readers only see `CLEAN` attachments. Images are served inline with `Content-Security-Policy: default-src 'none'; sandbox` and `nosniff`; PDFs are always downloaded. Moderators see every attachment of a revision, always as a download. An edit keeps the attachments and links unless it sends new lists.

## 2. Commits and changed files

### 1. `62827e7` Add the stored_file table and research indexes to the schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/changes_v11.py` | changed | 41 | 3 | Table `bns_stored_file` with its checks (`BLOCKED` needs `purged_at`; `purged_at` and `purge_reason` together); `stored_file_id` on `document_version` (unique) and `post_attachment`; indexes for the scan queue, uploads per user, versions per workflow state, attachments per revision and per file, grants per user and document, and workflow events per version |
| `database_template/tools/seed_v11.py` | changed | 13 | 4 | Staff user `sim.editor` (id 10) with `RESEARCH_PUBLISHER`; three `bns_stored_file` rows for the three demo attachments (`CLEAN`, `BLOCKED`, `PENDING`) |
| `database_template/tools/domains.json` | changed | 1 | 1 | The new table in the "Generated documents" domain |
| `database_template/db/*.sql`, `tools/pg/*`, `tools/schema_v11.json`, `docs/data-dictionary.md`, `docs/erd-v1.1/*` | regenerated | 727 | 44 | Output of the generator: 117 tables, 214 FKs, 0 errors |
| `database_template/README.md` | changed | 31 | 7 | Row counts (57,856), the new objects and what each is for, the TEST check (Indonesian) |

### 2. `8f66af2` Add quarantined uploads scanned by ClamAV

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/shared/virusScanner.js` | new | 107 | 0 | A small clamd client: `VERSION` and `INSTREAM` in chunks, with a time limit; every error is an error, never "clean" |
| `backend/src/shared/fileStorage.js` | changed | 69 | 2 | Streaming into a temporary file with a size limit, hash and first bytes; move into storage; remove old temporary files |
| `backend/src/modules/files/files.rules.js` | new | 89 | 0 | Purposes and allowed types, type from the first bytes, size limits, `scanDecision` with back-off, `isUsable` |
| `backend/src/modules/files/files.repository.js` | new | 155 | 0 | Insert, find, lock, the scan queue, scan results, purge, uploads in the last hour, unused uploads |
| `backend/src/modules/files/files.service.js` | new | 232 | 0 | `upload`, `get`, `scanDue`, `cleanup`, `readUsable` (used by research and community) |
| `backend/src/modules/files/files.routes.js` | new | 58 | 0 | `POST /uploads` (raw body) and `GET /uploads/{fileId}` (owner only) |
| `backend/src/modules/files/files.job.js` | new | 41 | 0 | Jobs `file_scan` and `upload_cleanup` |
| `backend/src/middleware/requireJson.js` | changed | 6 | 1 | A POST to an upload path may carry a non-JSON body; every other route still needs JSON |
| `backend/src/config.js`, `backend/.env.example` | changed | 38 | 0 | `UPLOADS_ENABLED`, `CLAMAV_HOST`, `CLAMAV_PORT`, `SCAN_TIMEOUT_MS`, size limits, `UPLOADS_PER_HOUR`, `UPLOAD_RETENTION_HOURS`; uploads without a scanner stop the start |

### 3. `8d9e3f5` Add published research with four eyes, and post attachments

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/research/research.rules.js` | new | 132 | 0 | Who may read, active grants, `planTransition` with four eyes, author and trading-idea checks |
| `backend/src/modules/research/research.repository.js` | new | 532 | 0 | Documents, versions with their file, authors, trading ideas, instruments, workflow events, grants; the reader filter in SQL |
| `backend/src/modules/research/research.service.js` | new | 625 | 0 | Reader list, detail, versions and download; staff documents, versions, workflow, grants and authors; `publishDue` |
| `backend/src/modules/research/research.routes.js` | new | 294 | 0 | 4 reader routes and 13 staff routes (`RESEARCH_PUBLISHER`), including the PDF upload |
| `backend/src/modules/research/research.job.js` | new | 11 | 0 | Job `research_publish` |
| `backend/src/modules/research/research.fixtures.js` | new | 83 | 0 | A small, always identical PDF for each demo version without a file (DEV only) |
| `backend/scripts/seed-dev.js` | changed | 11 | 1 | Runs the fixture when `BIONS_ENV=DEV` |
| `backend/src/modules/community/community.repository.js` | changed | 120 | 0 | Attachments and research links per revision, copying them to a new revision, citable versions |
| `backend/src/modules/community/community.service.js` | changed | 100 | 10 | Attachments and links when writing and editing; `downloadAttachment` |
| `backend/src/modules/community/community.routes.js` | changed | 51 | 7 | Request checks for both lists; `GET /posts/{postId}/attachments/{attachmentId}` with safe headers |
| `backend/src/modules/community/community.rules.js` | changed | 3 | 0 | `MAX_ATTACHMENTS_PER_POST` 4, `MAX_RESEARCH_LINKS_PER_POST` 3 |
| `backend/src/modules/moderation/moderation.service.js`, `moderation.routes.js` | changed | 45 | 2 | Attachments and links in the revision detail; a download route for moderators |
| `backend/src/services.js`, `backend/src/app.js`, `backend/src/workerJobs.js` | changed | 68 | 6 | Wiring: scanner, files, research, the three jobs, raw bodies for upload paths |

### 4. `b39de42` Test uploads, research and attachments, with the real ClamAV

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/unit/uploads.test.js` | new | 214 | 0 | 11 tests: types from bytes, scan decisions, streaming limits, a fake clamd, `requireJson` |
| `backend/test/unit/researchRules.test.js` | new | 91 | 0 | 8 tests: reading rules, grants, workflow, four eyes, authors, prices |
| `backend/test/api/resources.test.js` | changed | 93 | 0 | 5 tests: 401s, roles, uploads off by default, refused types and sizes, bad research and post requests |
| `backend/test/integration/research.test.js` | new | 474 | 0 | New suite of 6 tests, see section 3 (4 need ClamAV and are skipped without `CLAMAV_HOST`) |
| `backend/test/helpers/oracleTestApp.js` | changed | 1 | 0 | `patch` in the test client |

### 5. `36239d8` Document slice D2 and bump the version to 0.9.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/docs/openapi.yaml` | changed | 699 | 4 | Tags `Uploads` and `Research`; parameters `VersionNo`, `FileId`, `GrantId`, `AttachmentId`; 15 schemas; 22 operations; version 0.9.0 |
| `backend/README.md` | changed | 97 | 4 | D2 summary, folders, section 6i (ClamAV in Docker), endpoints, tests, known limits |
| `README.md` | changed | 3 | 3 | Test counts; this log |
| `backend/.env.test.example` | changed | 6 | 0 | ClamAV lines for the integration tests (commented out) |
| `backend/package.json`, `backend/package-lock.json` | changed | 3 | 3 | Version 0.9.0 |

### 8. Give the seeded post attachments real files on DEV

Commits 6 and 7 are this log. Commit 8 came out of the DEV check in section 4.

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/files/files.fixtures.js` | new | 138 | 0 | `renderSeedPdf`, `renderSeedPng` (a small bar-chart PNG made with zlib, no image library), `attachSeedUploadFiles`: for each seeded attachment row with a `sim/` key, not deleted and without a file, writes the file, records its true size and hash, and sets the row and the attachment back to `PENDING` |
| `backend/src/modules/research/research.fixtures.js` | changed | 7 | 12 | Uses `renderSeedPdf` |
| `backend/scripts/seed-dev.js` | changed | 8 | 3 | Runs `attachSeedUploadFiles` after the research PDFs (DEV only) |
| `backend/test/unit/uploads.test.js` | changed | 24 | 0 | 1 test: the generated PNG and PDF have the right type, valid PNG chunks and the same bytes every time |
| `README.md`, `backend/README.md` | changed | 8 | 8 | 117 tables and 57,856 rows (the root README was out of date since C2), 202 unit tests, `seed:dev` and the folder list |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| FILE-01: quarantine and scan | `research.test.js` with ClamAV `1.5.5` | An upload answers `202` as `PENDING` with its size and SHA-256; a version with a file not yet scanned cannot be submitted (`409 FILE_NOT_CLEAN`); after `file_scan` the file is `CLEAN` with the scanner name and version; another user gets `404 FILE_NOT_FOUND`, so cannot even learn the file exists |
| FILE-01: a threat | `research.test.js` with ClamAV | An EICAR test file in quarantine becomes `BLOCKED` with `Eicar-Test-Signature`; its content is gone from storage, `purged_at` and `purge_reason` are set, and a research version with it is refused (`409 FILE_NOT_USABLE`) |
| Refused before storing | unit + API + `research.test.js` | SVG, HTML, and a PNG sent as research give `415 UNSUPPORTED_FILE_TYPE`; bytes that do not match the declared type give `415 FILE_TYPE_MISMATCH`; too large gives `413 FILE_TOO_LARGE` and leaves no file; staff cannot use the customer upload and customers cannot use the research upload (`403`); a broken client stream stores nothing |
| Scanner failures | unit (fake clamd) | A clamd error, a time-out, nothing listening and an unreadable file are all errors; retries back off, then `FAILED` |
| Four eyes | unit + `research.test.js` | The submitter gets `403 SECOND_PERSON_REQUIRED` on approve and request-changes; a second publisher approves; the events are `DRAFT_CREATED`, `SUBMITTED`, `APPROVED`, `PUBLISHED`, and every step has an audit row |
| Publish, schedule, supersede, withdraw | unit + `research.test.js` | Only one version in preparation (`409 VERSION_IN_PROGRESS`); request-changes needs a reason; a version approved for later cannot be published early (`409 NOT_YET_DUE`) and is then published by `publishDue` in the approver's name; version 1 becomes `SUPERSEDED`; withdrawing the only published version withdraws the document |
| Access classes | unit + `research.test.js` | `ENTITLED` is missing from the list and gives `404 RESEARCH_NOT_FOUND` without a grant, is readable and downloadable (same SHA-256) with one, and is `404` again right after the grant is revoked; a second active grant is `409 GRANT_EXISTS`; `INTERNAL` is staff only |
| Attachments and links | `research.test.js` | Non-public research cannot be cited (`400 RESEARCH_NOT_CITABLE`); another user's file gives `404`, a used file `409 FILE_ALREADY_USED`; before the scan others see no attachment and get `404`; after it the image is served `inline` with the CSP sandbox and `nosniff`; an edit without the lists keeps them, an empty list removes them; moderators see revision 1's attachment and always get a download; a withdrawn research link shows as unavailable, without its title |
| Role separation | API tests | Research tools need `RESEARCH_PUBLISHER`; `ADMIN` alone gets `403 ROLE_REQUIRED`; customers get `403 STAFF_ONLY` |
| Demo data without files | `research.test.js` | Seeded versions without a file give `409` on download instead of a broken file |

## 4. Verification (4 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 201 unit and 69 API tests pass (202 unit tests after commit 8) |
| `npm run test:integration` (`PASSSIJO_TEST`, rebuilt with the new schema and seed, ClamAV running) | 94 of 94 pass (10 suites); without `CLAMAV_HOST` the 4 scanner tests are skipped and 90 pass |
| `npm run check:openapi` | 104 operations = 104 routes, passed |
| `npm run check:data:test` | passed |
| `PASSSIJO_TEST` objects | 117 tables, 57,856 rows, 214 FKs, 117 primary keys, 100 unique keys (was 98), 241 indexes (was 231), every index and object VALID |
| Generator | 117 tables, 214 FKs, 0 errors; reference data unchanged (5,895 rows) |
| ClamAV | `clamav/clamav:1.5.5` in Docker on `127.0.0.1:3310`; Windows Defender did not interfere with the EICAR test |
| `PASSSIJO_DEV` rebuild (`db:build -- --yes`, `seed:dev`, `check:data`) | 117 tables, 57,856 rows, no ORA/SP2 errors, data check passed; 214 FKs, 100 unique keys, 241 indexes, every index and object VALID. `seed:dev` stored a PDF for each of the 6 demo research versions as a `PENDING` upload |
| Worker on `PASSSIJO_DEV` with ClamAV (one minute, before the fix in commit 8) | All 6 research PDFs (files 1001 to 1006, 1.8 KB each) scanned `CLEAN` on the first attempt by `ClamAV 1.5.5/28196`; every demo version now points at a `CLEAN` file (document 1: version 1 `SUPERSEDED`, version 2 `PUBLISHED`; documents 2 to 4 `PUBLISHED`; document 5 `IN_REVIEW`). The demo attachment file 3 (`PENDING` in the seed, but with no content on disk) became `FAILED` with `FILE_MISSING` and was not retried, as designed: a missing file is never "clean", and its attachment stays `PENDING`, so nobody else sees it. No errors in the worker log |
| Seeded attachment files on `PASSSIJO_DEV` (after commit 8) | `seed:dev` wrote a generated PNG (280 bytes) for file 1 and a generated PDF (1,760 bytes) for file 3 under their seed keys, recorded their true size and hash, and set both back to `PENDING`. A 30-second worker run scanned both `CLEAN` with `ClamAV 1.5.5/28196`, and both attachments are now `CLEAN`. The `BLOCKED` demo (file 2) was left alone. Running `seed:dev` again wrote nothing. `db:check`: 117 tables, schema check passed |
| Secret scan | run directly before each commit: no findings |

No new npm dependency was added. One new container image: `clamav/clamav:1.5.5`.


## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| The joined research list failed with `ORA-00918` | The document and version columns used the same aliases, which `OFFSET … FETCH` does not allow | Version columns got their own aliases (`version_document_id`, `version_created_at`) |
| The title search failed with `ORA-01425` | A backslash as the `LIKE` escape character | `ESCAPE '!'` |
| `research_publish` failed with `ORA-01400` | The audit row had no correlation id (the column is `NOT NULL`) | `job-research_publish-<versionId>` as the correlation id |
| The 10 MiB `413` test failed with `ECONNRESET` | The server answers before the client has sent the whole body, and closes the connection | The test builds an app with a 2 KiB limit and sends a little more |
| A real EICAR upload was "clean" or refused | ClamAV only finds EICAR at the start of a file, and the type check needs a PDF or image header there | The upload checks use real PDFs; the `BLOCKED` path is tested with an EICAR file put into quarantine directly |
| `openapi.yaml` would not parse ("nested mappings") | New descriptions with a colon or comma in a plain YAML value | Quoted those 28 new lines |
| ESLint `no-useless-assignment` in `fileStorage.js` | A variable set before every path assigned it | `let names;` |
| Version updates lost the storage key | `mapVersion` did not return it | Added `storageKey` to `mapVersion` |
| On DEV the demo attachment file 3 became `FAILED` (`FILE_MISSING`), and the `CLEAN` demo file 1 could not be downloaded | The seed has rows for these files but no content, because SQL files carry no files | Commit 8: `files.fixtures.js` writes a generated PNG or PDF under each seed key that has no file, with its true size and hash, and puts it back in quarantine for the worker |
| The root `README.md` still said 116 tables and 57,848 rows | It was not updated in C2, D1 or D2 | Commit 8: 117 tables, 57,856 rows |

## 6. Still to do by hand

- **Change the DEV secrets** (from B3, still open): the `PASSSIJO_DEV` password, `JWT_SECRET_HEX` and `DEV_DEMO_PASSWORD`.
- **Dev-tool advisories** (from C2): update ESLint and Jest dependencies in a separate change.
- **Open the D2 pull request** after review.

## 7. Left for later on purpose

- Object storage (S3 or similar) instead of the local folder; the storage key is already server-made and opaque.
- Re-scanning stored files when ClamAV signatures change.
- Image re-encoding (to strip metadata and hidden content) before showing images.
- Text extraction from research PDFs, and search over it (for the later RAG work).
- Research notifications (new version of a followed document) and reader analytics.
- Paid entitlements: grants are given by staff only.
