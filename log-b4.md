# Implementation Log: Backend Slice B4 (valuation, market history and operations)

| | |
| --- | --- |
| Date | 3 December 2026 |
| Branch | `feat/backend-slice-b4`, created from `feat/backend-slice-b3` at `b1670b9` (B3 is still open as PR #7, so B4 sits on top of it) |
| Commits | 8 commits + 1 commit for this log, not pushed |
| Size | 54 files changed (18 new, 35 changed, 1 renamed), 2,680 lines added, 375 removed |
| Scope | Portfolio valuation and performance, daily bars and index levels, worker health port, staff ops status page, JOB-02 and API-02 tests, seed split into reference and demo data, `npm run staff:create`, `npm run db:upgrade` with an MIG-01 test |
| Earlier logs | `log.md` (slice A), `log-b1.md`, `log-b2.md`, `log-b3.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline b1670b9..feat/backend-slice-b4
git diff --stat -M b1670b9..feat/backend-slice-b4
```

---

## 1. Summary

B4 adds what a trader and an operator need to see, and makes the database safer to change.

1. **Performance (guide 9.9, VALUE-01).** `GET /accounts/{id}/performance` gives equity, money paid in, and realized and unrealized profit, all from the ledger. Holds are not subtracted from cash, money paid in is never counted as profit, and net profit = realized + unrealized exactly. A held stock without a price gives `null` values, never 0.
2. **Market history.** `GET /instruments/{id}/bars` (daily bars, at most 366 days) and `GET /market/indices` (newest level with a stale flag). The market feed marks a closed day's bars final.
3. **Worker health.** The worker has its own small HTTP server on port 3101: `/health/live`, `/health/ready` (503 when no tick finished recently or the database is down) and `/health/worker` (the last tick and each job's last result). No new table.
4. **Staff status page.** `GET /staff/ops/status` shows outbox, settlement and `UNKNOWN` order backlogs, the newest quote's age, data-check rows and the connection pool, plus an `attention` list.
5. **Repeat-safe outbox handlers (JOB-02)** and a **stable, two-query orders list (API-02)**, both proven on Oracle.
6. **Seed split (D17).** `02a-reference.sql` (what the app needs to run) and `02b-demo.sql` (the demo story). `00-run-all.sql` loads both, so a full build is the same as before. The new `00-run-reference.sql` loads only reference data, and `npm run staff:create` creates the first operator.
7. **Upgrade without losing data (part of MIG-01).** `npm run db:upgrade` replaces the views and triggers of a live schema and proves that no row changed.

Also in this slice: the OPS-01 test no longer breaks when an earlier test run used the same random December day (see commit 5).

## 2. Commits and changed files

### 1. `e9011ea` Add portfolio valuation rules (guide 9.9) with the worked example

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/portfolio/valuation.rules.js` | new | 75 | 0 | `computeValuation`: pure maths from ledger balances and holdings to equity and profit. A missing price makes every value `null` |
| `backend/test/unit/valuation.test.js` | new | 129 | 0 | 10 tests: the guide's 9.3 stages (ending at 10,484,250 equity and 484,250 profit), a loss, a top-up, a missing price, a stale price, two stocks with the identity check |

### 2. `e65051e` Add GET /accounts/{id}/performance (VALUE-01)

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/portfolio/performance.service.js` | new | 100 | 0 | Reads balances, positions and newest quotes in one read-only snapshot; method `VAL-1.0`; `returnPercent: null` |
| `backend/src/modules/ledger/ledger.repository.js` | changed | 14 | 4 | `readRunBalances`: net balance of all six run accounts (0 when an account has no lines) |
| `backend/src/modules/portfolio/positions.routes.js` | changed | 12 | 10 | The new route |
| `backend/src/modules/portfolio/positions.service.js` | changed | 1 | 1 | Comment |
| `backend/src/services.js`, `backend/src/app.js` | changed | 11 | 1 | Wiring |
| `backend/docs/openapi.yaml` | changed | 62 | 0 | The route and its response; 401/404 for positions |
| `backend/test/integration/hardening.test.js` | changed | 46 | 1 | VALUE-01 on Oracle: a top-up of 5M and a withdrawal of 2M give contributions 103,000,000.00; one filled and one open buy; the equity formula and identities; 404 for another user's account |

### 3. `1922a9a` Add daily bars and index routes; mark bars final after the close

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/market/market.repository.js` | changed | 84 | 0 | `listDailyBars` (newest revision per day) and `listIndexLevels` (newest level per index) |
| `backend/src/modules/market/market.service.js` | changed | 59 | 1 | Default 30 days ending today (Jakarta), at most 366 days, 400 `AFTER_TO` / `RANGE_TOO_LONG`, 404 for an unknown stock; index stale flag |
| `backend/src/modules/market/market.routes.js`, `market.controller.js` | changed | 16 | 0 | Two routes; `from` and `to` checked as ISO dates |
| `backend/src/modules/simulator/simulator.repository.js` | changed | 18 | 0 | `finalizeClosedBars`: `is_final = 1` for sessions that closed |
| `backend/src/modules/simulator/marketFeed.job.js` | changed | 7 | 2 | Finalises bars first, in its own transaction, and logs how many |
| `backend/docs/openapi.yaml` | changed | 87 | 0 | Both routes |
| `backend/test/helpers/fakeRepositories.js` | changed | 15 | 0 | Fake bars and index levels |
| `backend/test/api/resources.test.js` | changed | 27 | 0 | Bars defaults and validation; index stale flag |
| `backend/test/integration/hardening.test.js` | changed | 17 | 0 | After the close the day's bars are final and readable; low ≤ close ≤ high; volume > 0 |

### 4. `85cf5a4` Add worker health endpoints and the staff ops status page

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ops/workerHealth.js` | new | 118 | 0 | Tick tracker (`staleAfterMs = max(3 × tick, 30 s)`) and a `node:http` server for `/health/live`, `/health/ready`, `/health/worker` |
| `backend/src/worker.js` | changed | 16 | 0 | Starts the health server (a failure is logged, the worker keeps working), records every tick, closes the server on shutdown |
| `backend/src/config.js`, `backend/.env.example` | changed | 5 | 0 | `WORKER_HEALTH_PORT` (default 3101, 0 = off) |
| `backend/src/modules/ops/opsStatus.repository.js` | new | 50 | 0 | Backlog queries: outbox, settlements, `UNKNOWN` orders, newest quote, validation rows |
| `backend/src/modules/ops/opsStatus.service.js` | new | 63 | 0 | Ages and the `attention` list (5 minutes before a backlog needs a person) |
| `backend/src/modules/ops/opsStatus.routes.js` | new | 22 | 0 | `GET /staff/ops/status` for TRADING_OPS, SECURITY_OPS or ADMIN |
| `backend/src/services.js`, `backend/src/app.js` | changed | 6 | 0 | Wiring |
| `backend/docs/openapi.yaml` | changed | 52 | 0 | The route |
| `backend/test/helpers/fakeRepositories.js` | changed | 13 | 1 | Fake backlogs |
| `backend/test/api/resources.test.js` | changed | 23 | 0 | Calm (`attention: []`), busy (five codes), customer refused (403) |
| `backend/test/unit/workerHealth.test.js` | new | 83 | 0 | 4 tests of the tick tracker and the server |

### 5. `6970fff` Add JOB-02 and API-02 tests; read the orders list in one snapshot

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ops/outbox.repository.js` | changed | 3 | 1 | A claimed event now carries its `dedupeKey` |
| `backend/src/modules/ops/outboxDispatcher.job.js` | changed | 4 | 1 | Comment: key local effects on `dedupeKey` and pass it on as the idempotency key |
| `backend/src/modules/trading/trading.service.js` | changed | 6 | 2 | `listOrders` reads the count and the page in one read-only snapshot |
| `backend/test/integration/worker.test.js` | changed | 37 | 1 | JOB-02: delivery works but the "done" update is lost; the next worker delivers again, and the local effect still happens once |
| `backend/test/integration/hardening.test.js` | changed | 74 | 4 | API-02: 7 orders at the same instant (3 filled), pages of 3: no duplicates, nothing missing, same order as one big page, newest id first, the same number of SQL statements per page. Also the OPS-01 fix below |

**OPS-01 fix.** The full integration suite failed once, only in OPS-01: the order filled while the quote feed was switched off. The cause was in the test, not the product. Service-switch events and quotes are placed on the test clock, and the suite picks a random December day, so an `ENABLE` event or a quote left by an earlier run on the same day could fall inside this run's outage. The test now sets the switch again at each moment it checks, and moves on until no quote from any run is fresh.

### 6. `97b9b30` Split the seed into reference and demo data; add npm run staff:create (D17)

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `database_template/tools/seed_v11.py` | changed | 21 | 2 | `REFERENCE_TABLES`: the 29 tables that hold reference data |
| `database_template/tools/gen_sql.py` | changed | 64 | 17 | Writes `02a-reference.sql` and `02b-demo.sql` and `00-run-reference.sql`; refuses to run when a reference row points at a demo table |
| `database_template/db/02a-reference.sql` | new | 219 | 0 | Roles, calendar and phases, stocks and rules, simulated market data, policies, fee schedules, catalogues |
| `database_template/db/02b-demo.sql` | renamed from `02-seed.sql` | 2 | 211 | The demo story only |
| `database_template/db/00-run-reference.sql` | new | 129 | 0 | `01`, `02a`, `05`, `07`, `08`: no users, no orders |
| `database_template/db/00-run-all.sql`, `08-trigger.sql` | changed | 4 | 2 | Run `02a` then `02b`; header comment |
| `database_template/README.md` | changed | 7 | 5 | The file diagram |
| `backend/src/modules/identity/staffProvisioning.js` | new | 71 | 0 | One transaction: STAFF user, one role grant per role, a `STAFF_USER_CREATED` audit record |
| `backend/scripts/staff-create.js` | new | 114 | 0 | `npm run staff:create`: DEV/TEST only, password from `STAFF_PASSWORD` or a hidden prompt, never printed |
| `backend/scripts/db-build.js` | changed | 16 | 5 | `--reference` builds with `00-run-reference.sql` |
| `backend/package.json` | changed | 2 | 0 | `staff:create`, `staff:create:test` |
| `backend/src/modules/ops/audit.repository.js` | changed | 1 | 0 | The new audit action in the list |
| `backend/test/integration/oracle.test.js` | changed | 39 | 1 | Provisioning: a bad role leaves nothing, `CUSTOMER` refused, a taken name refused, the audit record holds no password or hash, the new operator signs in and reaches a staff route |

How the split was checked:
- the old `02-seed.sql` and `02a` + `02b` hold exactly the same statements (sorted and compared);
- the generator's guard fires when a demo table is marked as reference (3 errors for `watchlist`);
- a reference-only build of `PASSSIJO_TEST` has 5,892 rows, 0 users, 0 accounts, 0 orders, 9 roles, 1,095 calendar days, an empty `bns_cek_validasi` and both triggers on;
- the full build that followed has 57,848 rows, as before.

### 7. `21f5963` Add npm run db:upgrade: replace views and triggers without losing data (MIG-01)

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/db/sqlScript.js` | new | 52 | 0 | Splits a `.sql` file: `;` ends SQL, `/` ends PL/SQL, SQL*Plus commands are refused |
| `backend/src/db/upgrade.js` | new | 104 | 0 | Refuses anything but `CREATE OR REPLACE VIEW/TRIGGER`, counts rows before and after, checks objects are VALID/ENABLED and the schema columns exist |
| `backend/src/db/dataChecks.js` | new | 80 | 0 | The data checks, moved out of `check-data.js` so the upgrade can run them too |
| `backend/scripts/db-upgrade.js` | new | 61 | 0 | `npm run db:upgrade`: DEV/TEST only; prints each check |
| `backend/scripts/check-data.js` | changed | 11 | 80 | Uses `dataChecks.js`; same output |
| `backend/package.json` | changed | 3 | 1 | `db:upgrade`, `db:upgrade:test` |
| `backend/test/unit/sqlScript.test.js` | new | 64 | 0 | The splitter, and the plan from the real `05` and `08` files (4 views, 2 triggers); a `DELETE` in a file is refused before anything runs |
| `backend/test/integration/upgrade.test.js` | new | 74 | 0 | MIG-01 on Oracle: drop both triggers and swap in an old validation view, upgrade, then the triggers refuse `UPDATE` of a POSTED journal (`ORA-20101`), the view is the new one, and every row count and data-check result is the same |

The upgrade runs the files through `node-oracledb`, so it needs no Docker or SQL*Plus. The bodies of the views and triggers are plain ASCII (only comments have other characters), so nothing depends on `NLS_LANG`.

### 8. `173a60e` Document slice B4 and bump the version to 0.5.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/README.md` | changed | 132 | 11 | B4 summary, commands, folders, section 6e, endpoints, tests, limits |
| `README.md` | changed | 12 | 3 | Upgrade without losing data, reference-only builds, worker health URL, test counts |
| `database_template/README.md` | changed | 38 | 2 | (Indonesian) reference and demo files, `db:upgrade`, verification of 3 December 2026 |
| `backend/docs/openapi.yaml`, `backend/package.json`, `backend/package-lock.json` | changed | 5 | 5 | Version 0.5.0 |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| VALUE-01 | unit + `hardening.test.js` | Holds are not subtracted; money paid in is not profit; net = realized + unrealized = equity − contributions; missing price → `null` |
| API-02 | `hardening.test.js` | Pages are stable with equal submit times, complete and without duplicates; the total matches; two SQL statements per page for any page size |
| JOB-02 | `worker.test.js` | A lost "done" update means a second delivery, but the local effect keyed on `dedupeKey` happens once |
| MIG-01 (views and triggers) | `upgrade.test.js` + unit | An old schema is upgraded in place; every row count and data-check result is unchanged |
| D17 | `oracle.test.js` + generator guard + reference-only build | Reference data loads alone; staff come from `staff:create`, with an audit record |
| OPS-01 (now also the worker) | API tests + `workerHealth.test.js` | The worker reports `NO_RECENT_TICK`; staff see backlogs and `attention` codes |

## 4. Verification (3 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 115 unit and 59 API tests pass |
| `npm run test:integration` (`PASSSIJO_TEST`) | 53 of 53 pass (5 suites); the full suite passed twice in a row after the OPS-01 fix |
| `npm run check:openapi` | 30 operations = 30 routes, passed |
| `npm run check:data:test` and `npm run check:data` | no problems in `PASSSIJO_TEST` or `PASSSIJO_DEV` |
| `npm run db:build:test -- --reference` | no ORA/SP2 errors, 116 tables, 5,892 rows |
| `npm run db:build:test` | no ORA/SP2 errors, 116 tables, 57,848 rows |
| `03-test-invalid.sql` on `PASSSIJO_TEST` | 15 of 15 statements refused |
| `npm run db:upgrade:test` | 4 views and 2 triggers replaced, row counts unchanged, objects valid, data checks pass |
| `npm run staff:create:test` | user, 2 role grants and 1 audit record; taken name, unknown role, short password, `PAPER_PROD` and a missing password are all refused without leaving rows |
| Secret scan of every commit | no secrets |

Not run: the PostgreSQL twin (`verify_pg.py`), because PostgreSQL is not installed on this machine. Its seed stays one file, `tools/pg/02-seed.sql`, and did not change.

## 5. Still to do by hand

- **Change the DEV secrets** (from B3, still open). `backend/.env` was public in commit `7c04332`: change the `PASSSIJO_DEV` password, `JWT_SECRET_HEX` and `DEV_DEMO_PASSWORD` (see `log-b3.md`, section 5).
- **Upgrade `PASSSIJO_DEV`.** DEV still has no ledger triggers and the older validation view. Stop the API and the worker, then in `backend` run `npm run db:upgrade`. It keeps every row and says if anything changed.
- **Restart the API and the worker** on DEV so they use the new code. The worker now also opens port 3101.
- **PR #7 (B3)** is still open. Merge it first, then open the B4 pull request (B4 is built on top of B3).

## 6. Left for later on purpose

- A percentage return (`returnPercent`): time-weighted or money-weighted needs an approved method (D19).
- Calculating index levels in the worker; today the seeded levels show as stale.
- Migrations for new tables or columns (the rest of MIG-01); `db:upgrade` covers views and triggers only.
- Metrics export, the staff OTP step (D06), Bruno contract tests, Docker images and CI.
- `staff:create` for `PAPER_PROD`: production staff need an approved provisioning process.
