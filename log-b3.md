# Implementation Log: Backend Slice B3 (hardening)

| | |
| --- | --- |
| Date | 3 December 2026 |
| Branch | `feat/backend-slice-b3`, created from `main` at `9a4d097` |
| Commits | 10 commits + 1 commit for this log, not pushed |
| Size | 48 files changed (6 new, 40 changed, 2 removed from git), 1,864 lines added, 198 removed. Not counted: the 9,218 `backend/node_modules` files that stopped being tracked. |
| Scope | Ledger triggers and five new data rules, DRAFT → POSTED journals and reversals, a separate test schema, audit records, the service-switch route, fee minimum and cap, settlement-calendar check, `503 DATABASE_BUSY`, new Oracle acceptance tests, `check:data` and `check:openapi` |
| Earlier logs | `log.md` (slice A), `log-b1.md`, `log-b2.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline 9a4d097..feat/backend-slice-b3
git diff --stat 9a4d097..feat/backend-slice-b3 -- . ':!backend/node_modules'
```

---

## 1. Summary

B3 makes what B1 and B2 built harder to break, and proves it against real Oracle.

1. **History cannot be rewritten.** Two database triggers refuse any change to a posted journal (`ORA-20101`, `ORA-20103`) and refuse posting one that does not balance (`ORA-20102`). The backend writes each journal as `DRAFT`, adds its lines, then posts it. A mistake is undone with a linked `REVERSAL` journal (`reverseJournal`), at most once, and a reversal is never reversed.
2. **Five more data rules** in `bns_cek_validasi` (22 in total): fills without a journal, journals without a source, positions that differ from their fills, sell holds above settled shares, negative buying power.
3. **A test schema of its own.** Integration tests now run only in `PASSSIJO_TEST` (the name must end with `_test`), never in `PASSSIJO_DEV`. `npm run db:build:test` and `npm run seed:test` rebuild it in seconds.
4. **Audit records** in the same transaction as the action, with the request id: `ACCOUNT_LOCKED`, `PAPER_RUN_RESET`, `SERVICE_CONTROL_CHANGED`.
5. **Service switches for staff.** `PUT /api/v1/staff/ops/service-controls/{serviceCode}` (SECURITY_OPS or ADMIN) with a reason and an optional end time.
6. **Fee minimum and cap per fill** (`{ rate, min, max }`); the charge row says which limit applied.
7. **No guessed dates.** An order whose settlement day is not in the calendar is refused with `503 SETTLEMENT_CALENDAR_MISSING`; the worker skips such an order instead of filling it.
8. **A clear "busy" answer.** A full connection pool gives `503 DATABASE_BUSY` with `Retry-After: 2` instead of a generic 500.
9. **Checks anyone can run.** `npm run check:data` (read-only) and `npm run check:openapi` (no database).

Also in this slice: `backend/.env`, `backend/.env.test` and `backend/node_modules` were committed by accident in an earlier commit (`7c04332`). They are no longer tracked (`2883dd2`), but they are still in the public history, so the secrets they held must be changed (see section 5).

## 2. Commits and changed files

### 1. `2883dd2` Stop tracking backend/.env, backend/.env.test and node_modules

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/.env` | removed from git | 0 | 59 | Local settings with secrets. The file stays on disk; `.gitignore` already lists it. |
| `backend/.env.test` | removed from git | 0 | 15 | The same for the test settings |
| `backend/node_modules/**` | removed from git | | | 9,218 installed package files; `npm ci` recreates them |

### 2. `8956327` Protect posted journals with triggers and add five ledger checks

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/gen_sql.py` | changed | 117 | 3 | The generator (source of truth) now writes the triggers, the five rules and the two new invalid statements |
| `database_template/db/08-trigger.sql` | new | 55 | 0 | `bns_trg_ledger_journal_lock` and `bns_trg_ledger_entry_lock`. Runs after the seed, because the seed inserts posted journals directly |
| `database_template/db/00-run-all.sql` | changed | 1 | 0 | Runs `08-trigger.sql` last |
| `database_template/db/03-test-invalid.sql` | changed | 7 | 1 | Statements 14 and 15: changing a posted journal and deleting its line are refused |
| `database_template/db/05-laporan.sql` | changed | 46 | 1 | Five new rules in `bns_cek_validasi` |
| `database_template/tools/pg/05-views.sql` | changed | 46 | 1 | The same rules in the PostgreSQL twin (it has no triggers) |

### 3. `97b8c60` Write journals as DRAFT, then post them; add reverseJournal

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ledger/ledger.repository.js` | changed | 52 | 8 | `postJournal` inserts `DRAFT`, the lines, then posts; `reverseJournal` |
| `backend/src/modules/ledger/ledger.rules.js` | changed | 10 | 0 | `reversalLines`: same lines, sides swapped |

### 4. `8528b8a` Run integration tests in their own PASSSIJO_TEST schema

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/scripts/db-build.js` | new | 70 | 0 | `db:build` / `db:build:test`: copies `database_template/db` into the container and runs `00-run-all.sql`; DEV needs `--yes`; fails on any `ORA-`/`SP2-` line; never prints the password |
| `backend/scripts/seed-dev.js` | changed | 6 | 5 | Also runs for `BIONS_ENV=TEST` |
| `backend/package.json` | changed | 3 | 0 | `db:build`, `db:build:test`, `seed:test` |
| `backend/.env.test.example` | changed | 8 | 5 | Points at `passsijo_test` and explains the setup |
| `backend/test/helpers/oracleTestApp.js` | changed | 11 | 2 | Refuses any schema whose name does not end with `_test` |

### 5. `b597c35` Audit account locks, run resets and service-switch changes

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ops/audit.repository.js` | new | 50 | 0 | `addEvent`: one `bns_audit_event` row in the caller's transaction |
| `backend/src/modules/identity/auth.repository.js` | changed | 7 | 3 | `recordFailedLogin` says whether this failure locked the account |
| `backend/src/modules/identity/auth.service.js` | changed | 26 | 8 | Writes `ACCOUNT_LOCKED` (no actor, no password) |
| `backend/src/modules/identity/auth.controller.js` | changed | 1 | 1 | Passes the request id |
| `backend/src/modules/accounts/accounts.service.js` | changed | 12 | 2 | Writes `PAPER_RUN_RESET` |
| `backend/src/modules/accounts/accounts.controller.js` | changed | 1 | 0 | Passes the request id |
| `backend/src/modules/ops/serviceControls.repository.js` | changed | 16 | 0 | Inserts a switch event |
| `backend/src/modules/ops/serviceControls.service.js` | changed | 67 | 10 | `changeControl`: checks, event and audit row in one transaction |
| `backend/src/modules/ops/serviceControls.routes.js` | changed | 34 | 3 | The `PUT` route with a strict body |
| `backend/src/services.js` | changed | 12 | 2 | Wires the audit repository |
| `backend/test/helpers/fakeRepositories.js` | changed | 28 | 4 | In-memory audit and switch events for the API tests |

### 6. `a108fa2` Fee minimum/cap, visible calendar gaps and a clear 'database busy' answer

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/trading/trading.rules.js` | changed | 28 | 5 | `feeBreakdown` understands `{ rate, min, max }` and reports `limit` |
| `backend/src/modules/trading/trading.service.js` | changed | 9 | 0 | `503 SETTLEMENT_CALENDAR_MISSING` when the settlement day is unknown |
| `backend/src/modules/trading/trading.repository.js` | changed | 2 | 1 | Returns the instrument's settlement days |
| `backend/src/modules/market/market.repository.js` | changed | 19 | 0 | `findDueSession`: the n-th settlement day after a trade date |
| `backend/src/modules/simulator/matching.job.js` | changed | 13 | 5 | Skips an order without a settlement day (`calendarMissing`); records the applied fee limit |
| `backend/src/modules/simulator/simulator.repository.js` | changed | 3 | 16 | Uses the shared `findDueSession` |
| `backend/src/db/oracleErrors.js` | changed | 7 | 0 | `isPoolBusy` (`NJS-040`, `NJS-076`) |
| `backend/src/middleware/errorHandler.js` | changed | 10 | 2 | `503 DATABASE_BUSY` and `Retry-After` (2 s busy, 10 s down) |

### 7. `f72d148` Add Oracle hardening tests and per-test worker repositories

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/integration/hardening.test.js` | new | 491 | 0 | 13 Oracle tests, see section 3 |
| `backend/src/workerJobs.js` | changed | 9 | 7 | Repositories can be replaced, so a test can break the outbox on purpose |
| `backend/test/helpers/oracleTestApp.js` | changed | 1 | 0 | `put` in the API client |
| `backend/test/unit/tradingRules.test.js` | changed | 32 | 0 | Fee minimum and cap, two fills paying the minimum twice, bad rules |
| `backend/test/unit/ledgerAndRequests.test.js` | changed | 18 | 1 | Reversal lines; busy versus down |
| `backend/test/api/resources.test.js` | changed | 40 | 0 | The `PUT` route: success with audit row, validation, customers refused |
| `backend/test/api/contract.test.js` | changed | 19 | 0 | `503 DATABASE_BUSY` / `SERVICE_UNAVAILABLE` with `Retry-After` |
| `backend/test/api/auth.test.js` | changed | 4 | 1 | Lock-out writes one audit row without the password |

### 8. `5985a74` Refuse to reverse a reversal journal

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ledger/ledger.repository.js` | changed | 4 | 2 | `JOURNAL_IS_REVERSAL` |
| `backend/test/integration/hardening.test.js` | changed | 2 | 0 | Checks it |

### 9. `3ebc24f` Add check:data and check:openapi; document B3 in OpenAPI

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/scripts/check-data.js` | new | 113 | 0 | Read-only: the view plus four independent checks; exit code 1 on problems |
| `backend/scripts/check-openapi.js` | new | 126 | 0 | Spec version, `$ref`s, path parameters, and spec routes = app routes |
| `backend/docs/openapi.yaml` | changed | 71 | 11 | Version 0.4.0, the `PUT` route, `ServiceControl` schema, shared `503` response with `Retry-After`, new error codes |
| `backend/package.json` | changed | 5 | 2 | Version 0.4.0, `check:data`, `check:data:test`, `check:openapi` |
| `backend/package-lock.json` | changed | 2 | 2 | Version 0.4.0 |

### 10. `f8d71f4` Document slice B3

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `README.md` | changed | 51 | 5 | Creating `PASSSIJO_TEST`, `db:build`, the checks, new test counts, new problems and fixes |
| `backend/README.md` | changed | 71 | 3 | Slice B3 summary, section 6d (triggers, audit, switches, fees, calendar, busy, upgrading DEV), endpoints, tests, limits |
| `database_template/README.md` | changed | 30 | 4 | Triggers, the five new rules, 15 invalid statements, verification of 3 December 2026 (Indonesian) |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| TRADE-01 | `hardening.test.js` | An order and a withdrawal at the same moment, each wanting 60% of the cash: one `201`, one `409` |
| TRADE-07 | `hardening.test.js` | Cancel and a matching tick racing, three rounds: no double spending, holds match |
| TRADE-08 | `hardening.test.js` | A queued order for a suspended stock is `REJECTED` (`INSTRUMENT_NOT_TRADABLE`) when the session opens |
| TRADE-12 | unit + `hardening.test.js` | Broker fee raised to the minimum, exchange fee cut to the cap, on a real fill; buying power stays ≥ 0 |
| TRADE-13 | `hardening.test.js` | No settlement day → `503` at placement; the worker skips the order (`calendarMissing`) |
| TRADE-14 | `hardening.test.js` | A failure in the middle of a fill writes nothing; the next tick fills normally |
| TRADE-15 | `hardening.test.js` | `UNKNOWN` keeps its hold, cancel gets `409 ORDER_STATUS_UNCERTAIN`, reconcile sets `WORKING` |
| LEDGER-02 | `03-test-invalid.sql` + `hardening.test.js` | `ORA-20101/20102/20103`; a reversal brings the cash back and cannot be repeated or reversed |
| OPS-01 | API + `hardening.test.js` | Pause through the staff route, stale quotes, `503 DATABASE_BUSY` from a pool of one connection |
| DATA-01 | `hardening.test.js` + `check:data` | `bns_cek_validasi` is empty after all tests |

## 4. Verification (3 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 97 unit and 55 API tests pass |
| `npm run test:integration` (`PASSSIJO_TEST`) | 47 of 47 pass (4 suites) |
| `npm run check:openapi` | 26 operations = 26 routes, passed |
| `npm run check:data:test` and `npm run check:data` | no problems in `PASSSIJO_TEST` or `PASSSIJO_DEV` |
| `03-test-invalid.sql` on `PASSSIJO_TEST` | 15 of 15 statements refused, then `Rollback complete` |
| Triggers on `PASSSIJO_TEST` | both `VALID` |
| Secret scan of every commit | no secrets (only test passwords that are wrong on purpose) |

Not run: the PostgreSQL twin (`verify_pg.py`), because PostgreSQL is not installed on this machine.

## 5. Still to do by hand

- **Change the DEV secrets.** `backend/.env` was public in commit `7c04332`. Change the `PASSSIJO_DEV` password (`ALTER USER passsijo_dev IDENTIFIED BY "<NEW_PASSWORD>"` as SYSDBA, then `DB_PASSWORD` in `.env`), make a new `JWT_SECRET_HEX` (signs everyone out) and a new `DEV_DEMO_PASSWORD` (then `npm run seed:dev`). The test secrets were already changed.
- **Upgrade `PASSSIJO_DEV` (optional).** The DEV schema does not have the triggers or the five new rules yet. The code works without them. To add them without losing data, run only `05-laporan.sql` and then `08-trigger.sql` on DEV (see `backend/README.md`, section 6d).
- **Restart the API and the worker** that run on DEV, so they use the new code.

## 6. Left for later on purpose

- Separate seed files for DEV and TEST.
- JOB-02 (worker heartbeat), metrics.
- Bruno contract tests (`test:contract`).
- Docker images for the API and worker, and CI.
- The staff OTP step (D06).
- Migrations for an existing schema (MIG-01); the generator stays the source of truth.
