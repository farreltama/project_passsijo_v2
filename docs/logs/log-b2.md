# Implementation Log: Backend Slice B2 (background worker)

| | |
| --- | --- |
| Date | 2 December 2026 |
| Branch | `feat/backend-slice-b2`, created from `feat/backend-slice-b1` (slices A and B1 are not merged into `main` yet) |
| Commits | 6 code commits + 1 commit for this log, not pushed |
| Size | 21 files changed (13 new, 8 changed), 2,112 lines added, 14 removed. Only `backend/` and this log. |
| Scope | Part B2 of slice B: price feed, order life cycle, matching and fills, DAY expiry, T+2 settlement, outbox dispatcher, crash recovery |
| Earlier logs | `log.md` (slice A), `log-b1.md` (slice B1), both unchanged |

To see every change of this slice:

```bash
git log --oneline feat/backend-slice-b1..feat/backend-slice-b2
git diff --stat feat/backend-slice-b1..feat/backend-slice-b2
```

---

## 1. Summary

A second process, the **background worker** (`npm run worker:dev`), now runs next to the API. It uses the same code, settings and database. Every second it runs these jobs once, in this order, and a new round ("tick") only starts after the last one finished:

1. **Reconcile.** An order left `UNKNOWN` is decided from its own fill records.
2. **Expire.** A DAY order whose session has closed becomes `EXPIRED` (`SESSION_END`); its hold is released.
3. **Settle.** Every `PENDING` settlement whose `due_at` has passed (08:00 WIB on the due day) is settled:
   - BUY: Dr PAYABLE / Cr SETTLED_CASH, and the bought shares become sellable;
   - SELL: Dr SETTLED_CASH / Cr RECEIVABLE, and the sale money can be spent or withdrawn.
4. **Price feed.**
   - From pre-opening it creates today's daily bar: reference price and price limits.
   - During the sessions it writes a new quote every 5 seconds: a small random walk on valid price steps, inside the limits, with ask = last price and bid = one step lower.
   - The random numbers come from a hash of stable ids, so a day can be replayed.
5. **Activate.** A `QUEUED` order whose session has opened goes to `PENDING_ACK`, or is `REJECTED` (suspended stock, price outside today's limits) with its hold released.
6. **Acknowledge.** `PENDING_ACK` becomes `WORKING`.
7. **Match.** Each working order is compared with the newest quote (not older than 15 seconds):
   - BUY fills at the ask when ask ≤ limit; SELL fills at the bid when bid ≥ limit;
   - each quote offers each order 10–200 lots, so big orders fill in parts;
   - one fill is one transaction: fill, fee lines, balanced journal, position (average cost), smaller hold, settlement row with `due_at`, order status and event, daily volume, outbox event.
8. **Outbox.** Due events are claimed with a lease and a `claim_version`, handled, then marked `PUBLISHED`, or `RETRY` with a growing wait, or `DEAD` after 10 attempts. A worker whose lease ran out is "fenced out": its late update changes nothing.

**Crash safety.** Timers only wake the worker. What has to happen is always read from the database, so after a stop it catches up on the next tick. Every step is one transaction protected by a unique key, so running a step twice, or running two workers, never does the work twice.

With this slice, the full loop works: **buy → fill → T+2 settlement → sell → fill → T+2 settlement → withdraw.**

## 2. Commits and changed files

### 1. `56fe360` Add worker settings and fenced outbox claims

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/config.js` | changed | 16 | 0 | `config.worker`: worker id, tick length, batch size, outbox lease and maximum attempts |
| `backend/.env.example` | changed | 10 | 0 | The new worker settings, with comments |
| `backend/src/modules/ops/outbox.repository.js` | changed | 75 | 0 | `claimDue` (`FOR UPDATE SKIP LOCKED`, lease, `claim_version + 1`), `markPublished`, `markFailed`; both finish only when the claim version still matches |
| `backend/src/modules/ops/serviceControls.service.js` | changed | 6 | 0 | `isEnabled`: lets the price feed check the `MARKET_DATA` switch |

### 2. `f5eae12` Add simulator rules and repository for the worker

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/simulator/simulator.rules.js` | new | 143 | 0 | Pure maths: repeatable random `draw`, next price, bid/ask, liquidity, average-cost sell, fill journal lines, remaining buy hold, settlement lines, `due_at`, current phase, retry wait |
| `backend/src/modules/simulator/simulator.repository.js` | new | 468 | 0 | SQL for quotes, daily bars, orders and holds, fills and fee lines, positions, settlements; every batch query has `FETCH FIRST :limit ROWS ONLY` |
| `backend/src/modules/simulator/marketDay.js` | new | 23 | 0 | Loads today's session, its phases and the current phase |
| `backend/src/modules/simulator/orderLocks.js` | new | 19 | 0 | Locks an order in the standard order: run → position → order |

### 3. `f9d5b87` Add worker jobs: price feed, order life cycle, matching, settlement, outbox

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/simulator/marketFeed.job.js` | new | 115 | 0 | Daily bar from pre-opening; a quote every `quote_interval_seconds` during sessions |
| `backend/src/modules/simulator/orderLifecycle.job.js` | new | 177 | 0 | Activate queued, acknowledge, expire, reconcile `UNKNOWN`; each a locked, version-checked transition with an order event (and an outbox event where useful) |
| `backend/src/modules/simulator/matching.job.js` | new | 211 | 0 | Fills against the newest quote, one transaction per fill |
| `backend/src/modules/simulator/settlement.job.js` | new | 74 | 0 | T+2 settlement at `due_at`; the amount is taken from the fill's own journal |
| `backend/src/modules/ops/outboxDispatcher.job.js` | new | 63 | 0 | Claim → handle outside the transaction → finish with the claim version |

### 4. `7b37960` Add the worker process and tick loop (v0.3.0)

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/worker.js` | new | 114 | 0 | Entry point: settings, database ping, schema check, a tick loop that never overlaps, a heartbeat log line every minute, clean shutdown |
| `backend/src/workerJobs.js` | new | 79 | 0 | Creates the jobs in tick order ("wiring") and runs them once; one failing job does not stop the others |
| `backend/package.json` | changed | 3 | 1 | Scripts `worker:dev` and `worker`; version 0.3.0 |
| `backend/package-lock.json` | changed | 2 | 2 | Version 0.3.0 (no dependency changes) |

### 5. `3e989f9` Add slice B2 tests

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/unit/simulatorRules.test.js` | new | 138 | 0 | 16 tests for the pure simulator maths |
| `backend/test/integration/worker.test.js` | new | 293 | 0 | 12 tests: the whole trading loop on Oracle with a test clock |
| `backend/test/helpers/oracleTestApp.js` | changed | 11 | 6 | Accepts a shared test clock and setting overrides; returns the logger and the test customer's password |

### 6. `00875a9` Update backend README for slice B2

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/README.md` | changed | 72 | 5 | What B2 adds, the worker commands, folder tree, new section 6c "How the background worker works", tests, known limits |

### 7. This log

| File | What it is |
| --- | --- |
| `log-b2.md` | This file |

## 3. New commands and settings

No new endpoints: the API contract (`docs/openapi.yaml`) stays at 0.2.0. Order, position and cash responses now change over time because the worker moves the orders forward.

| Command | What it does |
| --- | --- |
| `npm run worker:dev` | Start the worker, restart on file changes, read `.env` |
| `npm run worker` | Start the worker (production style) |

| Setting | Default | Meaning |
| --- | --- | --- |
| `WORKER_TICK_MS` | 1000 | Time between two ticks (200–60,000) |
| `WORKER_BATCH_SIZE` | 50 | Most items each job handles per tick (1–1,000) |
| `OUTBOX_LEASE_SECONDS` | 30 | How long a claimed outbox event stays reserved for one worker |
| `OUTBOX_MAX_ATTEMPTS` | 10 | Attempts before an event becomes `DEAD` |
| `WORKER_ID` | `<hostname>-<pid>` | Name written on claimed events |

## 4. How it was verified

| Check | Result |
| --- | --- |
| `npm run lint` | No errors |
| `npm run test:unit` | 91 / 91 passed (16 new) |
| `npm run test:api` | 51 / 51 passed (unchanged) |
| `npm run test:integration` (real Oracle, `PASSSIJO_DEV`) | 34 / 34 passed (12 new); the worker tests alone passed 3 runs in a row, each on a different random 2027 trading day |
| Worker start-up | With an unreachable database it logs `database_unavailable` and exits with code 1, so every module loads and the start-up checks work |
| Secret scan before the commits | No secrets found |

The worker was **not** run live against `PASSSIJO_DEV` with the real clock, because that would change the seed data (see section 6). The integration tests run the same jobs with a test clock instead.

Developer-guide acceptance cases covered by the Oracle tests:

| Case | What it proves |
| --- | --- |
| TRADE-03 | A buy fill raises total shares, but not settled (sellable) shares |
| TRADE-04 | Bought shares cannot be sold, and sale money cannot be spent or withdrawn, before T+2 settlement |
| TRADE-05 | Running the worker again does not fill the same order twice from the same quote |
| TRADE-06 | A big order fills in parts; cancelling stops the rest and keeps the filled part |
| TRADE-08 (activation) | An order placed before the open is `QUEUED`, then sent and acknowledged when the session opens |
| TRADE-09 | An unfilled DAY order expires after the close and its hold is released |
| TRADE-13 | `due_at` is counted in trading days from the calendar (weekends and holidays skipped); nothing settles before it, and nothing settles twice |
| JOB-01, JOB-03 | An outbox claim whose lease ran out is taken over by a second worker; the first worker's late update is refused |
| LEDGER-01 | Every journal of the test account balances, including fills, fees, profit and settlement |
| DATA-01 | `BNS_CEK_VALIDASI` stays at 0 violations |

Also checked in the unit tests: the guide's 9.3 worked example (buy 1,000 × 5,000.00 costs 5,007,500.00; selling at 5,500.00 gives a profit of 484,250.00) and the loss case (REALIZED_PNL on the debit side, journal still balanced).

## 5. Decisions taken during implementation

| Topic | Decision | Why |
| --- | --- | --- |
| Separate process | The worker is its own process (`src/worker.js`), not part of the API | The API can be restarted or scaled without touching the jobs; a slow job never slows down a request |
| Ticks | `setTimeout` after each tick, never `setInterval` | Two ticks can never run at the same time |
| Random numbers | SHA-256 of stable ids (`draw()`), no `Math.random` | The same day gives the same prices and fills again: easy to test and to explain |
| Quotes | Written only during matching phases, every `quote_interval_seconds` (5 s) of `SIM-RULES-1.2`; stopped while `MARKET_DATA` is off | Matches the simulator rules; no quotes outside trading hours |
| Daily bar | Created from pre-opening, using the newest quote as the reference price | Orders placed before the open are already checked against today's limits |
| Fill price | BUY at the ask, SELL at the bid (approved rule), never worse than the limit | The customer gets the better price; the unused part of the hold is released |
| Liquidity | Each quote offers each order its own 10–200 lots | Simple and fair; users never trade with each other |
| Double-fill guard | Fill key `quote:<quoteId>` is unique per order | Even a retry or a second worker cannot fill the same order twice from one quote |
| Cash check at fill time | A BUY is checked again against buying power before it fills; if short, it is skipped and stays working | Holds already cover it, but this is a second guard |
| Missing calendar | A fill without a known T+2 trading day is skipped (`CALENDAR_MISSING`) | Better no fill than a settlement without a due date; the calendar runs to 2027-12-31 |
| Settlement amount | Read from the fill's own PAYABLE / RECEIVABLE journal line | Settlement always equals the trade, even if fee rules change in between |
| Outbox handlers | None yet: every event is marked `PUBLISHED` | Notifications come in a later slice; handlers can then be added without changing the dispatcher |
| Retry wait | 2, 4, 8 … seconds, at most 300, plus up to 20% jitter | Fewer retries hitting at the same moment |
| Test isolation | Tests use market dataset 2 and limit order and settlement jobs to their own account (`onlyAccountId`) | The tests do not touch real orders while running on `PASSSIJO_DEV` |
| Version | `package.json` 0.3.0; OpenAPI stays 0.2.0 | New program behaviour, but no change to the API contract |

## 6. Side effects on the development database (`PASSSIJO_DEV`)

From the integration tests (already happened):

- Each run creates one test customer (`it.*`) with an account, orders, fills, positions, settlements and journals on a random 2027 trading day. Its login sessions also carry 2027 timestamps, because the test clock was in 2027.
- Each run writes daily bars and quotes for dataset 2 on that 2027 day. The app uses dataset 1, so customers do not see them.
- **The outbox test publishes every waiting outbox event.** It claims all due events (up to 500) with the real time and marks them `PUBLISHED`, including the seed's events and those left by earlier test runs. Nothing reads them yet, so nothing is lost, but they no longer show as `PENDING`.
- `BNS_CEK_VALIDASI` stays at 0 violations.

If you start `npm run worker:dev` on `PASSSIJO_DEV` (not done yet), its first tick will also:

- expire the seeded March 2026 orders that are still open;
- settle the seeded pending settlement;
- decide `sim.budi`'s `UNKNOWN` order;
- start writing today's daily bars and quotes for dataset 1.

Rebuilding with `00-run-all.sql`, then `npm run seed:dev`, brings back the original seed.

## 7. Notes

- Slices A (`feat/backend-slice-a`) and B1 (`feat/backend-slice-b1`) are still waiting for your review. This branch is built on both, so merging it brings in all three.
- Port 3000 may still be taken by another Node app on this machine. The worker does not listen on a port, so it is not affected.

## 8. Not done yet

1. Outbox handlers that deliver to the outside (notifications, websocket push). Today events are only marked `PUBLISHED`.
2. An operator view for `DEAD` outbox events and for a manual worker pause.
3. Order types beyond LIMIT DAY (for example market orders or GTC).
4. Back-filling quotes for hours or days the worker was not running.
5. Onboarding checks before opening an account (terms acceptance, risk profile), carried over from B1.
6. A separate test schema (`PASSSIJO_TEST`), so integration tests stop changing `PASSSIJO_DEV`. This matters more now that the outbox test publishes real events.
