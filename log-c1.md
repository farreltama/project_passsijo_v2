# Implementation Log: Backend Slice C1 (account experience)

| | |
| --- | --- |
| Date | 3 December 2026 |
| Branch | `feat/backend-slice-c1`, created from `main` at `ec04862` (B1–B4 are merged) |
| Commits | 7 commits + 1 commit for this log, not pushed |
| Size | 43 files changed (24 new, 19 changed), 3,428 lines added, 37 removed (without this log) |
| Scope | Terms and consents with a terms gate on account opening, display preferences, watchlists, in-app notifications from outbox events, support cases for customers and staff, the AUTH-04 concurrent-refresh proof, an hourly data check in the worker |
| Schema | No change. C1 only uses tables that were already in the generator's schema |
| Earlier logs | `log.md` (slice A), `log-b1.md` … `log-b4.md`, all unchanged |

To see every change of this slice:

```bash
git log --oneline ec04862..feat/backend-slice-c1
git diff --stat -M ec04862..feat/backend-slice-c1
```

---

## 1. Summary

C1 adds what a customer sees around trading, and what support staff need to help them.

1. **Terms and consents.** `GET`/`POST /me/consents`. Decisions are only ever added (a new `sequence_no`), each one points at the request that made it, and a decision on an old policy version is refused with the current version. Other modules ask `isPermitted()`, which says no by default.
2. **Terms gate.** `POST /accounts` answers `403 TERMS_NOT_ACCEPTED` until the current terms are accepted.
3. **Display preferences.** Language, hidden balances, text size and theme, with defaults before the first save.
4. **Watchlists.** Up to 10 lists of 50 stocks, each stock with its newest quote and a stale flag, read in one query.
5. **In-app notifications.** The worker's outbox dispatcher now has handlers: eight event types become a notification, from a template in the user's language. A `(user, dedupe_key)` unique key makes a repeated delivery harmless. Switches per category and channel respect required notices and the marketing consent.
6. **Support cases.** Customers open cases (linked to their own order or transfer if they like) and reply. Support staff see a queue, take a case (only one agent wins), reply or add internal notes, and resolve. The SLA deadlines are set when the case opens; the first customer-visible reply and the resolution send notifications; assign and resolve are audited.
7. **AUTH-04.** A test proves that five refreshes with the same token at once give one new pair, four `REFRESH_TOKEN_REUSED`, and a revoked session.
8. **Scheduled data check.** The worker runs the `check:data` checks every `DATA_CHECK_EVERY_MINUTES` (60) and shows the result on `/health/worker`.

## 2. Commits and changed files

### 1. `7cab577` Add consent decisions and display preferences

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/consent/consent.rules.js` | new | 54 | 0 | Allowed actions per kind (TERMS: ACCEPT/DECLINE, CONSENT: GRANT/REVOKE, NOTICE: ACCEPT); `consentStanding()` gives `NO_DECISION`, `OUTDATED`, `GRANTED`, `REVOKED`, `ACCEPTED` or `DECLINED` and `permitted` |
| `backend/src/modules/consent/consent.repository.js` | new | 96 | 0 | Current policy per purpose (newest published version), latest decision per purpose, `insertDecision` with the next `sequence_no` |
| `backend/src/modules/consent/consent.service.js` | new | 100 | 0 | `isPermitted` (deny by default), `listMyConsents`, `recordDecision`: 404 `POLICY_NOT_FOUND`, 409 `POLICY_VERSION_OUTDATED` with `currentVersion`, 400 `CONSENT_ACTION_NOT_ALLOWED`, 200 for a repeat; locks the user row so two decisions cannot get the same number |
| `backend/src/modules/consent/consent.routes.js` | new | 35 | 0 | `GET`/`POST /me/consents` |
| `backend/src/modules/identity/preferences.repository.js`, `.service.js`, `.routes.js` | new | 117 | 0 | `GET`/`PUT /me/preferences`: defaults (`id`, not hidden, 1.00, `SYSTEM`), partial change with `MERGE`, `textScale` 0.85–1.5 with two decimals |
| `backend/src/services.js`, `backend/src/app.js` | changed | 13 | 0 | Wiring |
| `backend/docs/openapi.yaml` | changed | 109 | 0 | Tag `Me`, the four routes, `Preferences` and `Consent` |
| `backend/test/helpers/oracleTestApp.js` | changed | 1 | 0 | `apiClient.delete` |
| `backend/test/unit/consentRules.test.js` | new | 38 | 0 | Allowed actions and every standing |
| `backend/test/integration/experience.test.js` | new | 110 | 0 | New suite: consents (outdated, repeat, wrong action, deny by default) and preferences on Oracle |

### 2. `3abd668` Require accepted terms before opening a paper account

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/accounts/accounts.service.js` | changed | 8 | 1 | After locking the user: `403 TERMS_NOT_ACCEPTED` unless `TERMS_ACCEPTANCE` is permitted |
| `backend/src/services.js` | changed | 1 | 1 | Passes the consent service |
| `backend/test/helpers/oracleTestApp.js` | changed | 17 | 3 | `newCustomer(app, { acceptTerms = true })` and `acceptCurrentTerms()`, so every older suite still opens accounts |
| `backend/test/integration/experience.test.js` | changed | 21 | 1 | 403 before accepting; the same `Idempotency-Key` then opens the account (a 403 is not stored as a receipt) |
| `backend/docs/openapi.yaml` | changed | 3 | 1 | 403 on `POST /accounts` |

### 3. `80bc039` Add watchlists

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/market/watchlists.repository.js` | new | 147 | 0 | Lists with their items and the newest quote per stock in one query (`ROW_NUMBER`); locks for the user and the list; counts for the limits |
| `backend/src/modules/market/watchlists.service.js` | new | 111 | 0 | 10 lists, 50 stocks; `WATCHLIST_NAME_TAKEN` (from the unique key), `WATCHLIST_LIMIT_REACHED`, `WATCHLIST_FULL`, `WATCHLIST_NOT_FOUND`, `INSTRUMENT_NOT_FOUND`; `ageSeconds` and `isStale` per quote |
| `backend/src/modules/market/watchlists.routes.js` | new | 49 | 0 | Five routes |
| `backend/src/services.js`, `backend/src/app.js` | changed | 6 | 0 | Wiring |
| `backend/docs/openapi.yaml` | changed | 113 | 0 | The routes and `Watchlist` |
| `backend/test/integration/experience.test.js` | changed | 65 | 1 | Create, duplicate name, add twice (200), stale quote, delete twice (204), another user's list (404), both limits |

### 4. `ece1cb4` Add in-app notifications from outbox events

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/notification/notification.rules.js` | new | 147 | 0 | Who gets what (`shouldDeliver`), the switch matrix, change checks, number formats (`1.234,50` / `1,234.50`), and the templates (`SIM-NOTIF-TPL-1`) in Indonesian and English |
| `backend/src/modules/notification/notification.repository.js` | new | 202 | 0 | Types, switches (`MERGE`), `insertOnce` (false on the `(user, dedupe_key)` unique key), list, count, read, read all; the facts for each template (order, settlement, account, support case) |
| `backend/src/modules/notification/notification.service.js` | new | 180 | 0 | `notifyFromEvent` (`NOT_APPLICABLE`, `DUPLICATE`, `SWITCHED_OFF`), list, read, read all, switches (all or nothing, user row locked) |
| `backend/src/modules/notification/notification.routes.js` | new | 57 | 0 | Five routes |
| `backend/src/workerJobs.js` | changed | 18 | 2 | `createNotificationHandlers()`: one handler per notifying event type, given to the dispatcher |
| `backend/src/modules/ops/outboxDispatcher.job.js` | changed | 3 | 2 | Comment |
| `backend/src/services.js`, `backend/src/app.js` | changed | 6 | 0 | Wiring |
| `backend/docs/openapi.yaml` | changed | 125 | 0 | The routes, `Notification`, `NotificationPreference` |
| `backend/test/helpers/oracleTestApp.js` | changed | 1 | 1 | Returns `services` too |
| `backend/test/unit/notificationRules.test.js` | new | 82 | 0 | Delivery rules, matrix, change checks, number formats, every template in both languages |
| `backend/test/integration/experience.test.js` | changed | 78 | 1 | Notifications from real events, unread count, read and read all, switches, marketing consent, all-or-nothing `PUT` |
| `backend/test/integration/worker.test.js` | changed | 28 | 1 | The customer's events delivered twice through the handlers: `ACCOUNT_APPROVED`, `ORDER_FILLED`, `ORDER_EXPIRED` and `SETTLEMENT_COMPLETED`, each exactly once |

### 5. `332c534` Add support cases for customers and support staff

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/src/modules/support/support.rules.js` | new | 67 | 0 | `SIM-SLA-1` deadlines per priority, at most 5 open cases, case numbers `SUP-YYYYMMDD-XXXXXX` (no 0/O or 1/I), when a customer may reply, and `staffAccess()` (view, assign, work) |
| `backend/src/modules/support/support.repository.js` | new | 195 | 0 | Cases with user names, staff scopes (queue, mine, all), ownership checks for the linked order or transfer, messages, assign, first response, resolve |
| `backend/src/modules/support/support.service.js` | new | 247 | 0 | Customer and staff actions. Staff actions lock the case and check "may assign" before "may view", so the losing agent of a race gets `409 CASE_NOT_ASSIGNABLE`, not 404. A customer-visible reply adds a `support.replied` outbox event, resolving adds `support.resolved`; assign and resolve are audited. A case-number clash is retried up to 3 times |
| `backend/src/modules/support/support.routes.js` | new | 89 | 0 | Four customer routes and five staff routes (`SUPPORT` or `ADMIN`) |
| `backend/src/modules/ops/audit.repository.js` | changed | 2 | 0 | `SUPPORT_CASE_ASSIGNED`, `SUPPORT_CASE_RESOLVED` |
| `backend/src/services.js`, `backend/src/app.js` | changed | 6 | 0 | Wiring |
| `backend/docs/openapi.yaml` | changed | 242 | 0 | The nine routes, `SupportCase`, `SupportMessage` |
| `backend/test/unit/supportRules.test.js` | new | 49 | 0 | Deadlines, case numbers, reply rule, staff access |
| `backend/test/integration/experience.test.js` | changed | 113 | 0 | Open (own order only), limit, staff refused on customer routes, two agents assigning at once, internal notes hidden, first response, resolve, notifications, audit rows |

### 6. `2b823a1` Prove concurrent refresh behavior and run the data check hourly

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/test/integration/oracle.test.js` | changed | 30 | 0 | AUTH-04: five refreshes with one token at once give one 200 and four `REFRESH_TOKEN_REUSED`; the session ends `REVOKED` (`REFRESH_REUSE`) with exactly one child token |
| `backend/src/modules/ops/dataCheck.job.js` | new | 55 | 0 | Job `data_check`: runs on the first tick, then every interval; logs `data_check_passed` or `data_check_problems` (rule and key only); keeps a short `status()` |
| `backend/src/config.js`, `backend/.env.example` | changed | 5 | 0 | `DATA_CHECK_EVERY_MINUTES` (0–1440, default 60, 0 = off) |
| `backend/src/modules/ops/workerHealth.js` | changed | 6 | 3 | `details()` adds sections to `/health/worker` |
| `backend/src/worker.js`, `backend/src/workerJobs.js` | changed | 7 | 2 | The job is the ninth and last of a tick; its status goes to `/health/worker` as `dataCheck` |
| `backend/test/integration/hardening.test.js`, `worker.test.js` | changed | 2 | 2 | These suites leave out `outbox_dispatcher` and `data_check` when they run the jobs |
| `backend/test/unit/dataCheckJob.test.js` | new | 57 | 0 | Schedule, problem logging, the health section, 0 = off |

### 7. `3e53eb3` Document slice C1 and bump the version to 0.6.0

| File | Change | + | - | What it is |
| --- | --- | ---: | ---: | --- |
| `backend/README.md` | changed | 109 | 9 | C1 summary, folders, job 9, the refresh rule, section 6f, endpoints, tests, limits |
| `README.md` | changed | 4 | 4 | Accept the terms before opening an account in Swagger; test counts; this log |
| `backend/docs/openapi.yaml`, `backend/package.json`, `backend/package-lock.json` | changed | 5 | 5 | Version 0.6.0 |

## 3. Acceptance cases covered

| Case | Where | What is proven |
| --- | --- | --- |
| Consent decisions | unit + `experience.test.js` | Append only; an old version is refused; a repeat adds nothing; no decision means no permission |
| Terms gate | `experience.test.js` | No account before the terms; the same `Idempotency-Key` works after accepting |
| Watchlist limits and ownership | `experience.test.js` | Limits under the user/list lock; another user's list is 404 |
| Notifications from events (JOB-02 style) | `worker.test.js` + `experience.test.js` | At-least-once delivery gives one notification per event |
| Support race | `experience.test.js` | Two agents take one case at once: one 200, one 409 |
| AUTH-04 | `oracle.test.js` | Concurrent refreshes never create two live token chains |
| Scheduled data check | unit + running worker on DEV | `/health/worker` showed `dataCheck` with 0 problems after 103 ms, and the log showed `data_check_passed` |

## 4. Verification (3 December 2026)

| Check | Result |
| --- | --- |
| `npm run lint` | no problems |
| `npm test` | 137 unit and 59 API tests pass |
| `npm run test:integration` (`PASSSIJO_TEST`) | 71 of 71 pass (6 suites) |
| `npm run check:openapi` | 53 operations = 53 routes, passed |
| `npm run check:data:test` and `npm run check:data` | no problems in `PASSSIJO_TEST` or `PASSSIJO_DEV` |
| API and worker on `PASSSIJO_DEV` | restarted by `--watch` after each commit; `/health/worker` shows the data check |
| Secret scan of every commit | no secrets |

## 5. Problems met and how they were fixed

| Problem | Cause | Fix |
| --- | --- | --- |
| The watchlist limit test got 429 | It signs in many users, which hit the login rate limit | The suite sets `LOGIN_RATE_LIMIT_PER_15_MIN` to 1000 for its own app |
| A test expected BBRI for instrument 2 | Instrument 2 is BMDK in the seed | Test corrected |
| The losing agent of the assign race got 404 | The service checked "may view" before "may assign"; after the winner took the case, the loser could no longer view it | Check "may assign" first, so the loser gets `409 CASE_NOT_ASSIGNABLE` |
| `localhost:3000` answered with old code | An old API process still listened on IPv6 | The user stopped it |

## 6. Still to do by hand

- **Change the DEV secrets** (from B3, still open). `backend/.env` was public in commit `7c04332`: change the `PASSSIJO_DEV` password, `JWT_SECRET_HEX` and `DEV_DEMO_PASSWORD`.
- **Delete the merged local branches.** Old branches still track `.env`, and checking one out overwrites the local file.
- **Open the C1 pull request** after review.

## 7. Left for later on purpose

- Push and e-mail delivery (C2). The switches are already stored.
- An index for the newest-quote lookups on `bns_market_quote` (a generator change).
- Support: changing the priority, reopening, closing (`CLOSED` is unused), and `APPEAL` cases.
- A risk profile before opening an account.
