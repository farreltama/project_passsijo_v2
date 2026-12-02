# Implementation Log: Backend Slice B1 (trading API)

| | |
| --- | --- |
| Date | 2 December 2026 |
| Branch | `feat/backend-slice-b1`, created from `feat/backend-slice-a` (slice A is not merged into `main` yet) |
| Commits | 8 code commits + 1 commit for this log, not pushed |
| Size | 40 files changed (23 new, 17 changed), 3,349 lines added, 59 removed. Only `backend/` and this log. |
| Scope | Part B1 of slice B: open account, cash, top-up and withdraw, orders, positions, safe retries, run reset |
| Slice A log | `log.md` (unchanged) |

To see every change of this slice:

```bash
git log --oneline feat/backend-slice-a..feat/backend-slice-b1
git diff --stat feat/backend-slice-a..feat/backend-slice-b1
```

---

## 1. Summary

New in the API:

1. **Open a paper account.** `POST /accounts` creates, in one transaction: the account, its first simulation run, the run's cash account and its six ledger accounts, and **Rp100,000,000** starting cash (a SEED journal; the amount comes from the active simulator rules, `SIM-RULES-1.2`). One open account per customer.
2. **Cash and buying power.** `GET /accounts/{id}/cash` adds up posted ledger entries, read from one consistent database snapshot. There is no editable balance column.
3. **Virtual top-up and withdrawal.**
   - Each completes at once with a balanced journal.
   - Top-ups are limited to Rp100,000,000 per Jakarta business day.
   - A withdrawal cannot exceed withdrawable cash.
   - A refused transfer is listed as FAILED with its reason.
4. **Orders.** Place a LIMIT DAY order, list, view and cancel. Each order is checked in one locked transaction for:
   - active, not suspended instrument;
   - lot size and price step;
   - daily price limits;
   - maximum order value;
   - buying power (BUY) or settled shares (SELL).

   An order is `PENDING_ACK` during trading phases and `QUEUED` for the next trading day otherwise. Cancelling releases the hold at once.
5. **Positions** with total, settled, held and **sellable** shares and the average cost.
6. **Safe retries.** Every money action needs an `Idempotency-Key`:
   - a retry replays the first answer instead of acting twice;
   - a changed request under the same key is refused;
   - `GET /requests/{key}` tells a client what happened to a request it is unsure about.
7. **Reset.** `POST /accounts/{id}/runs` archives the run and starts a fresh one. It is refused while anything is still open.
8. **Service switches** are now enforced: `ORDER_SUBMISSION` pauses new orders and `SIMULATED_TRANSFERS` pauses transfers. Cancelling stays allowed.
9. **Outbox events** (`account.opened`, `transfer.completed`, `order.submitted`, `order.canceled`, `run.reset`) are written in the same transaction, ready for the B2 worker.

## 2. Commits and changed files

### 1. `d0ade15` Add idempotency receipts, read-only snapshots and money helpers

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/middleware/requireIdempotencyKey.js` | new | 35 | 0 | Requires a UUID `Idempotency-Key`; sends replayed answers |
| `backend/src/modules/requests/idempotency.service.js` | new | 125 | 0 | Runs an action at most once per key; stores outcomes; handles races |
| `backend/src/modules/requests/idempotency.repository.js` | new | 58 | 0 | SQL for `BNS_API_IDEMPOTENCY` |
| `backend/src/modules/requests/requestHash.js` | new | 22 | 0 | Request fingerprint (SHA-256 of sorted JSON) |
| `backend/src/modules/requests/requests.routes.js` | new | 43 | 0 | `GET /requests/{key}` |
| `backend/src/modules/ops/outbox.repository.js` | new | 26 | 0 | Writes outbox events in the business transaction |
| `backend/src/modules/ops/serviceControls.service.js` | changed | 18 | 2 | `assertEnabled`: refuses actions of a paused service |
| `backend/src/db/oracle.js` | changed | 24 | 0 | `withReadOnlySnapshot`: several reads at one moment |
| `backend/src/shared/money.js` | changed | 27 | 0 | Sen helpers for SQL binds, overflow guard |
| `backend/src/shared/schemas.js` | changed | 13 | 0 | `safeId`, `positiveMoney` ("5000.00") |
| `backend/src/shared/time.js` | changed | 9 | 0 | Start and end of a Jakarta business day |
| `backend/test/helpers/fakeDb.js` | changed | 1 | 0 | Fake snapshot method for API tests |

### 2. `da9ff2c` Add ledger and paper accounts: open account, cash view, run reset

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/ledger/ledger.rules.js` | new | 77 | 0 | Balanced-journal check, cash-in/out lines, buying power formula |
| `backend/src/modules/ledger/ledger.repository.js` | new | 129 | 0 | New run + ledger accounts, journal posting, cash parts |
| `backend/src/modules/accounts/runContext.js` | new | 42 | 0 | Locks a run and checks owner / active run / active account |
| `backend/src/modules/accounts/accounts.repository.js` | changed | 151 | 2 | Account creation, policy, locked run context, archive, reset blockers |
| `backend/src/modules/accounts/accounts.service.js` | changed | 168 | 4 | Open account, cash view, reset |
| `backend/src/modules/accounts/accounts.controller.js` | changed | 35 | 0 | HTTP for the new account routes |
| `backend/src/modules/accounts/accounts.routes.js` | changed | 15 | 3 | `POST /accounts`, `/cash`, `/runs` |

### 3. `45d069f` Add virtual top-up and withdrawal

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/transfers/transfers.service.js` | new | 140 | 0 | Limits, withdrawable check under lock, journal, FAILED record |
| `backend/src/modules/transfers/transfers.repository.js` | new | 94 | 0 | SQL for `BNS_PAPER_TRANSFER` |
| `backend/src/modules/transfers/transfers.routes.js` | new | 56 | 0 | `GET/POST /accounts/{id}/transfers` |

### 4. `71117b1` Add orders: place, list, view and cancel

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/trading/trading.rules.js` | new | 119 | 0 | Price steps, daily limits, fees, buy hold, session choice (pure) |
| `backend/src/modules/trading/trading.service.js` | new | 334 | 0 | Place and cancel in one locked transaction each; list; detail |
| `backend/src/modules/trading/trading.repository.js` | new | 332 | 0 | SQL for orders, events, holds, rules, fee schedule, reference price |
| `backend/src/modules/trading/trading.routes.js` | new | 68 | 0 | `/orders` routes and the order body schema |

### 5. `e07db1b` Add positions with sellable shares

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/portfolio/positions.service.js` | new | 40 | 0 | Sellable shares, average cost |
| `backend/src/modules/portfolio/positions.repository.js` | new | 35 | 0 | SQL for `BNS_POSITION` with held shares |
| `backend/src/modules/portfolio/positions.routes.js` | new | 26 | 0 | `GET /accounts/{id}/positions` |

### 6. `b95a53e` Wire slice B1 routes and document them in OpenAPI (v0.2.0)

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/services.js` | changed | 42 | 8 | Builds the new services |
| `backend/src/app.js` | changed | 9 | 1 | Mounts the new routers; CORS allows `Idempotency-Key`, exposes `Location` and `Idempotency-Replayed` |
| `backend/docs/openapi.yaml` | changed | 371 | 1 | 11 new routes, new schemas, version 0.2.0 |
| `backend/package.json` | changed | 2 | 2 | Version 0.2.0 and description |

### 7. `c7d73d6` Add slice B1 tests

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/unit/tradingRules.test.js` | new | 114 | 0 | Steps, limits, fees, holds, session choice |
| `backend/test/unit/ledgerAndRequests.test.js` | new | 72 | 0 | Journals, cash formula (guide examples), request hash, sen helpers |
| `backend/test/api/idempotency.test.js` | new | 71 | 0 | `Idempotency-Key` header, replay header, money body rules |
| `backend/test/integration/trading.test.js` | new | 255 | 0 | The whole B1 flow against Oracle, including races |
| `backend/test/helpers/oracleTestApp.js` | new | 62 | 0 | Shared Oracle test setup and API client |
| `backend/test/integration/oracle.test.js` | changed | 5 | 25 | Uses the shared setup |

### 8. `b2562a9` Update backend README for slice B1

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/README.md` | changed | 84 | 11 | B1 overview, how money actions work, endpoints, tests, limits |

### 9. This log

| File | What it is |
| --- | --- |
| `log-b1.md` | This file |

## 3. Endpoints added

| Method and path | Access | Retry-safe |
| --- | --- | --- |
| `POST /api/v1/accounts` | customer | `Idempotency-Key` |
| `GET /api/v1/accounts/{accountId}/cash` | owner | read |
| `POST /api/v1/accounts/{accountId}/runs` | owner | `Idempotency-Key` |
| `GET /api/v1/accounts/{accountId}/transfers` | owner | read |
| `POST /api/v1/accounts/{accountId}/transfers` | owner | `Idempotency-Key` |
| `GET /api/v1/accounts/{accountId}/positions` | owner | read |
| `POST /api/v1/orders` | owner | `Idempotency-Key` |
| `GET /api/v1/orders?accountId=` | owner | read |
| `GET /api/v1/orders/{orderId}` | owner | read |
| `POST /api/v1/orders/{orderId}/cancel` | owner | `Idempotency-Key` |
| `GET /api/v1/requests/{key}?operation=` | owner | read |

## 4. How it was verified

| Check | Result |
| --- | --- |
| `npm run lint` | No errors |
| `npm run test:unit` | 75 / 75 passed (25 new) |
| `npm run test:api` | 51 / 51 passed (11 new) |
| `npm run test:integration` (real Oracle, `PASSSIJO_DEV`) | 22 / 22 passed (15 new), run twice |
| Live server check (port 3100) | `sim.budi`'s cash view matches the ERD document's own worked example exactly: settled 13,139,222.00, unsettled sale proceeds 2,154,600.00, held 2,701,546.25, buying power 10,437,675.75 |
| Server log | 0 errors; 0 occurrences of the database password, demo password or JWT secret |
| Secret scan before every commit | No secrets found |

Developer-guide acceptance cases covered by the Oracle tests:

| Case | What it proves |
| --- | --- |
| TRADE-01 | Two buys sent at the same moment: exactly one is accepted, the other gets 409 |
| TRADE-02 | Two sells sent at the same moment: exactly one is accepted; sellable shares never go negative |
| TRADE-07 (part) | Cancelling a finished order is refused and recorded as `CANCEL_REJECTED` |
| TRADE-10 | The same request sent again returns the original order; no second order |
| TRADE-11 | The same key with a changed body gets 409 `IDEMPOTENCY_KEY_REUSED`; another user cannot see the order |
| RUN-01 | Reset with an open order gets 409 `RUN_RESET_BLOCKED` with the blockers listed |
| RUN-02 | After a reset, the old run keeps its history; an order for the old run gets 409 `PAPER_RUN_CLOSED` |
| MONEY-01 | Amounts stay exact; wrong money formats (`100.5`, numbers) are rejected |
| LEDGER-01 | Every journal of the test account balances; `BNS_CEK_VALIDASI` stays at 0 violations |
| AUTH-03 | Another customer gets 404 for my order, my cancel and my cash |

The remaining TRADE cases (fills, partial fills, expiry, settlement, crash recovery) need the worker and belong to B2.

## 5. Decisions taken during implementation

| Topic | Decision | Why |
| --- | --- | --- |
| Duplicate protection | The Idempotency-Key is also stored as the order's `client_order_key` and the transfer's `idempotency_key` | The database's own unique constraints then block a duplicate, even when two copies arrive at the same moment |
| Receipts | Saved in the same transaction as the action; business refusals (409) are saved too, input errors (400) are not | A crash can never leave an action without its receipt; a retry always gets the same answer |
| Writing money | Amounts are sent to Oracle as whole sen (`:amountSen / 100`) | Exact, and independent of the database's decimal-comma settings |
| Reading cash | `SET TRANSACTION READ ONLY` snapshot | All parts of the cash view describe the same moment |
| Locking | Every money action locks run → cash account → position → order → reservation, in that order | Two transactions can never wait for each other (deadlock) |
| One account per customer | `POST /accounts` refuses a second open account; the user row is locked during the check | Matches the product design; no race between two requests |
| Price limits | Reference = the session's daily bar; if there is none, the newest quote. Limits are rounded inward to valid price steps | No daily bars exist for today until the B2 price generator writes them |
| Fees | Newest version in force of fee schedule `SIM-FEE` (today v1: buy 0.15%, sell 0.25%), each part rounded half up | Matches the seed data and the guide's worked example (Rp5,007,500 for 1,000 × 5,000) |
| Cancel | Immediate (no outside exchange to ask); allowed for restricted accounts and while order submission is paused | Cancelling must always be possible (guide 20.2) |
| Order errors | Lot, price-step, price-limit and order-value problems are 400 `VALIDATION_FAILED` (not stored); money and share shortages are 409 (stored) | The client fixes input errors and retries; business refusals keep their answer per key |

## 6. Side effects on the development database (`PASSSIJO_DEV`)

- Each run of `npm run test:integration` creates one or two test customers (`it.*`), each with an account, two runs, transfers, canceled orders, receipts and outbox events.
- Each run also places one SELL order for `sim.budi` and cancels it again (visible in his order list as CANCELED).
- None of this breaks the data rules: `BNS_CEK_VALIDASI` stays at 0. Rebuilding with `00-run-all.sql` removes all of it (then run `npm run seed:dev` again).

## 7. Notes

- During the live check, another Node app was using port 3000 (it answered `{"message":"Route not found"}`). It was left alone; this API was tested on port 3100.
- Slice A (`feat/backend-slice-a`) is still waiting for your review. This branch is built on it, so merge slice A first, or merge this branch, which contains both.

## 8. Not done yet

1. **B2, background worker:**
   - price generator, so quotes stop being stale and daily bars are written;
   - order activation, then matching with fills, fees, journals and positions;
   - DAY expiry;
   - T+2 settlement at `due_at` (08:00 WIB);
   - outbox dispatcher, and recovery after a crash.
2. Onboarding checks before opening an account (terms acceptance, risk profile).
3. A separate test schema, so integration tests stop adding data to `PASSSIJO_DEV`.
