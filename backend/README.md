# BIONS Backend (API)

The BIONS paper-trading API, built with **Node.js, Express 5 and Oracle**. All money and trades are simulated.

What is built so far:

**Slice A: foundation**
- The server starts safely: it checks settings, the database connection and the schema version.
- Health checks and API documentation (Swagger UI).
- Sign-in: register, login, refresh, logout, with server-side sessions.
- Ownership checks: a customer only sees their own data.
- Read-only market data: instruments, synthetic quotes, today's trading session.
- One staff route, to show how staff role checks work.

**Slice B1: the trading API**
- Open a paper account with Rp100,000,000 starting cash.
- Cash and buying power, calculated from the double-entry ledger.
- Virtual top-up and withdrawal, with limits.
- Place, list, view and cancel LIMIT orders. Each order is checked against lot size, price step, daily price limits and buying power (or shares to sell).
- Positions with sellable shares.
- Safe retries with `Idempotency-Key`, and a route that tells a client what happened to a request it is unsure about.
- Resetting the simulation.

Not built yet (slice B2, the background worker): price generation, matching, order expiry and T+2 settlement. Until then, orders stay `PENDING_ACK` or `QUEUED` until you cancel them.

---

## 1. What you need

| Tool | Version |
| --- | --- |
| Node.js | 24 or newer (tested on 24.21) |
| npm | 11 (comes with Node) |
| Oracle | The `oracle-alp` container with the BIONS schema in `PASSSIJO_DEV` (see `../database_template/README.md`) |

## 2. First-time setup

```bash
cd backend
npm ci                          # install the exact versions from package-lock.json
cp .env.example .env            # PowerShell: Copy-Item .env.example .env
```

Open `.env` and fill in the values marked as required:

- `DB_PASSWORD`: the password of the `passsijo_dev` database user.
- `JWT_SECRET_HEX`: a new random secret. Create one with:
  `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"`
- `DEV_DEMO_PASSWORD`: a password of at least 15 characters for the demo users.

Then:

```bash
npm run db:check    # can we reach Oracle, and is the schema new enough?
npm run seed:dev    # give the demo users (sim.budi, sim.sari, sim.admin, ...) DEV_DEMO_PASSWORD
npm run dev         # start the API on http://localhost:3000 (restarts when files change)
```

Open http://localhost:3000/docs to try the API in the browser.

> `.env` and `.env.test` hold secrets. They are listed in `.gitignore`. Never commit them.
>
> Rebuilding the database with `00-run-all.sql` removes the demo passwords. Run `npm run seed:dev` again afterwards.

## 3. Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the API and restart it when a file changes. Reads `.env`. |
| `npm start` | Start the API (production style). Settings come from the environment. |
| `npm run db:check` | Check the database connection and schema version, then exit. |
| `npm run seed:dev` | Set the demo users' password. Only runs when `BIONS_ENV=DEV`. |
| `npm run lint` | Check code style with ESLint. |
| `npm test` | Run unit tests and API tests (no database needed). |
| `npm run test:unit` | Run only the unit tests. |
| `npm run test:api` | Run only the API tests. |
| `npm run test:integration` | Run tests against real Oracle. Needs `.env.test` (see `.env.test.example`). |

## 4. Folder structure

```text
backend/
  src/
    server.js            starts the process: config -> database -> schema check -> listen; clean shutdown
    app.js               builds the Express app (middleware order, routes); does not listen
    services.js          creates every service and connects it to its repository ("wiring")
    config.js            reads and checks environment variables once
    db/
      oracle.js          connection pool, withConnection, withTransaction
      schemaCheck.js     refuses to start on an old database schema
      oracleErrors.js    recognises Oracle errors (unique constraint, database down)
    middleware/          request id, logging, JSON-only bodies, validation, authentication,
                         staff roles, origin check, rate limit, 404, error handler
    modules/
      health/            /health/live, /health/ready
      identity/          register, login, refresh, logout, /me, passwords, tokens
      accounts/          open account, cash view, run reset; runContext.js locks a run
      ledger/            double-entry rules (ledger.rules.js) and journal / balance SQL
      transfers/         virtual top-up and withdrawal
      trading/           order rules (trading.rules.js), place / list / view / cancel orders
      portfolio/         positions (owned, settled, sellable shares)
      requests/          Idempotency-Key receipts and GET /requests/{key}
      market/            instruments, quotes, trading calendar
      ops/               service switches (and their check), outbox events
    shared/              small helpers: errors, logger, clock, time, money, ids, pagination
  docs/openapi.yaml      the API contract (served at /docs)
  scripts/               db-check.js, seed-dev.js
  test/
    unit/                pure functions
    api/                 the real app with in-memory fake repositories
    integration/         real Oracle
    helpers/             fake database, fake repositories, test config
```

### How a request flows through the layers

```text
route  ->  middleware (auth, validation)  ->  controller  ->  service  ->  repository  ->  Oracle
```

| Layer | File name | Does | Never does |
| --- | --- | --- | --- |
| Route | `*.routes.js` | Connects a URL and method to middleware and a controller | Business rules |
| Controller | `*.controller.js` | Reads checked input, calls the service, picks status code and headers | SQL, business rules |
| Service | `*.service.js` | Business rules, ownership checks, where a transaction starts and ends | Use `req` / `res` |
| Repository | `*.repository.js` | SQL with bind variables; turns rows into camelCase objects | Commit, open its own connection, choose HTTP responses |
| Schemas | `*.schemas.js` | Zod shapes of request bodies and parameters (`.strict()`) | Database checks |
| Mapper | `*.mapper.js` | Chooses which fields the API returns | Return password hashes or raw rows |
| Rules | `*.rules.js` | Pure calculations (fees, limits, buying power, balanced journals) | Read the database, the clock or settings |

## 5. Rules used everywhere

- **Settings:** only `config.js` reads `process.env`. Wrong settings stop the start with a clear list.
- **Money:** a string with two decimals on the API (`"5000.00"`). Oracle `NUMBER` values are read as strings and never pass through a floating-point number. `shared/money.js` has exact BigInt helpers.
- **Ids:** JSON numbers, checked to be safe integers.
- **Time:** stored and sent in UTC (`2026-12-02T03:00:00.000Z`). SQL reads timestamps with `TO_CHAR` and writes them with `TO_TIMESTAMP` in one fixed format, so the driver never guesses a time zone. Trading dates use Asia/Jakarta.
- **"Now":** code asks the injected `clock`, so tests can control time.
- **SQL:** values always go in bind variables (`:name`), never pasted into SQL text.
- **Transactions:** a service opens one with `db.withTransaction(...)` and passes the connection to repositories. Repositories never commit.
- **Errors:** services throw `AppError` with a stable code (for example `INVALID_CREDENTIALS`). The error handler sends:

  ```json
  { "error": { "code": "VALIDATION_FAILED", "message": "Please check the highlighted fields.", "details": [...], "requestId": "..." } }
  ```

  Unknown errors become a generic 500. Stack traces, SQL and Oracle messages never reach the client.
- **Logs:** one JSON line per event. Passwords, tokens, cookies and secrets are replaced with `[REDACTED]`. Request logs use the route pattern, not the real URL.
- **Validation:** every input is checked with Zod `.strict()` schemas, so unknown fields such as `role` or `balance` are rejected.

## 6. How sign-in works

1. `POST /api/v1/auth/login` checks the bcrypt password. Every failure gives the same `401 INVALID_CREDENTIALS`. After `LOGIN_MAX_FAILED_ATTEMPTS` wrong passwords, the account is locked for `LOGIN_LOCK_SECONDS`. Each IP address is also rate-limited.
2. On success the API creates a row in `BNS_AUTH_SESSION` and returns:
   - an **access token** (JWT, 15 minutes) that the client sends as `Authorization: Bearer <token>`;
   - a **refresh token** (random, valid until the session ends, 7 days at most). The database stores only its SHA-256 hash.
     - `clientType: "WEB"` (default): the refresh token is set as an `HttpOnly`, `SameSite=Strict` cookie named `bions_refresh`, never in the body.
     - `clientType: "MOBILE"`: the refresh token is in the body, for the app's secure storage.
3. Every protected request checks the JWT **and** the session row. So logout, a revoked session or a suspended user takes effect immediately, even if the token still has minutes left.
4. `POST /api/v1/auth/refresh` swaps the refresh token for a new pair. Each refresh token works once. Using an old one again revokes the whole session (`REFRESH_TOKEN_REUSED`), because it may have been stolen. Browsers must not run two refreshes at the same time.
5. `POST /api/v1/auth/logout` revokes the session and all its refresh tokens.

Staff routes also need the `STAFF` login, an active grant in `BNS_USER_ROLE`, and, when `STAFF_MFA_REQUIRED=true`, a finished OTP step. The OTP step itself is not built yet, so DEV runs with `STAFF_MFA_REQUIRED=false`. `PAPER_PROD` refuses to start like that.

## 6b. How money actions work (slice B1)

**Safe retries (`Idempotency-Key`).** Every action that moves money or creates a record needs this header: open account, top-up, withdraw, place order, cancel order and reset. It holds a UUID that the client creates once per intent and sends again only when retrying that same intent.
- Same key, same request: the API replays the first answer (header `Idempotency-Replayed: true`). No second order, no second transfer.
- Same key, different request: `409 IDEMPOTENCY_KEY_REUSED`.
- Not sure whether a request went through (for example after a timeout)? Ask `GET /api/v1/requests/{key}?operation=PLACE_ORDER` instead of sending it again with a new key.
- Business refusals (409, for example `INSUFFICIENT_BUYING_POWER`) are stored too, so a retry gives the same answer. Input errors (400) are not stored; fix the input and retry.

**Cash comes from the ledger.** There is no editable balance column. Every money movement is a balanced double-entry journal:

| Event | Debit | Credit |
| --- | --- | --- |
| Starting cash, top-up | SETTLED_CASH | SEED_OFFSET |
| Withdrawal | SEED_OFFSET | SETTLED_CASH |

`GET /accounts/{id}/cash` reads everything from one database snapshot:
`buyingPower = settledCash - reservedForBuyOrders - unsettledBuyPayables - pendingWithdrawals`.
Money from sales that have not settled yet is shown, but cannot be spent or withdrawn (`SETTLED_ONLY`).

**Placing an order** happens in one transaction that locks the run first, so two requests can never spend the same cash or sell the same shares:
1. `ORDER_SUBMISSION` must not be paused.
2. The instrument must be active and not suspended.
3. The quantity must be a multiple of the lot (100 shares).
4. The price must sit on a valid price step (for example Rp25 above Rp5,000) and inside the daily limits around the reference price.
5. **BUY:** value plus estimated fees (0.15%) is held from buying power. **SELL:** settled, unheld shares are held.
6. During trading phases the order is `PENDING_ACK`; outside them it is `QUEUED` for the next trading day.
7. The order, its events, the hold, an outbox event and the request receipt are saved together.

Every money action names its `paperRunId`. After a reset, an old browser tab gets `409 PAPER_RUN_CLOSED` instead of trading in the new run.

**Lock order** (used everywhere, so transactions never deadlock): run → cash account → position → order → reservation.

## 7. Endpoints

| Method and path | Who | Purpose |
| --- | --- | --- |
| `GET /health/live` | anyone | The process is running |
| `GET /health/ready` | anyone | Ready for traffic (database answers) |
| `GET /docs` | anyone, not in production | Swagger UI |
| `POST /api/v1/auth/register` | anyone | Create a customer |
| `POST /api/v1/auth/login` | anyone | Sign in |
| `POST /api/v1/auth/refresh` | holder of a refresh token | New token pair |
| `POST /api/v1/auth/logout` | signed in | End the session |
| `GET /api/v1/me` | signed in | My profile and staff roles |
| `GET /api/v1/accounts` | signed in | My paper accounts |
| `GET /api/v1/accounts/{accountId}` | signed in, owner | One account with its runs |
| `GET /api/v1/instruments` | signed in | Instruments, paged |
| `GET /api/v1/instruments/{instrumentId}` | signed in | One instrument with its rules |
| `GET /api/v1/instruments/{instrumentId}/quote` | signed in | Newest synthetic quote with a stale flag |
| `GET /api/v1/market/sessions/today` | signed in | Today's trading day and phases |
| `GET /api/v1/staff/ops/service-controls` | staff: TRADING_OPS, SECURITY_OPS or ADMIN | Service switch states |
| **Slice B1** | | |
| `POST /api/v1/accounts` | customer, `Idempotency-Key` | Open my paper account (Rp100,000,000 starting cash) |
| `GET /api/v1/accounts/{accountId}/cash` | owner | Cash and buying power |
| `POST /api/v1/accounts/{accountId}/runs` | owner, `Idempotency-Key` | Reset: archive the run, start a fresh one |
| `GET /api/v1/accounts/{accountId}/transfers` | owner | Top-ups and withdrawals, paged |
| `POST /api/v1/accounts/{accountId}/transfers` | owner, `Idempotency-Key` | Top up or withdraw virtual cash |
| `GET /api/v1/accounts/{accountId}/positions` | owner | Holdings with sellable shares |
| `POST /api/v1/orders` | owner, `Idempotency-Key` | Place a LIMIT DAY order |
| `GET /api/v1/orders?accountId=` | owner | My orders, paged, filter by status |
| `GET /api/v1/orders/{orderId}` | owner | Order with events, hold and fills |
| `POST /api/v1/orders/{orderId}/cancel` | owner, `Idempotency-Key` | Cancel the open part |
| `GET /api/v1/requests/{key}?operation=` | owner | Outcome of an earlier request |

The full contract, with request and response shapes, is in `docs/openapi.yaml`.

## 8. Tests

- **Unit** (`test/unit`):
  - money, ids, time, config, passwords, tokens, log redaction;
  - (B1) price steps, price limits, fees, holds, choosing the order's session, journal balance, the cash formula and request fingerprints.
- **API** (`test/api`): the real Express app and real services, with in-memory fake repositories and a fixed clock. Covers:
  - the error format, body rules, CORS, docs;
  - every sign-in flow, ownership, market data and staff checks;
  - (B1) the `Idempotency-Key` header and the money body rules.
- **Integration** (`test/integration`): the same flows against real Oracle, plus rollback and database constraint checks. For B1:
  - open account, cash, transfers and limits;
  - order rules, holds, cancel, reset and replays;
  - two buys, and two sells, at the same moment (only one may win);
  - balanced journals.

  They only run when `.env.test` exists and `INTEGRATION_DB_CONFIRM` equals `DB_USER`, so they never hit the wrong schema by accident.

## 9. Known limits

- The login rate limit is counted in memory. With more than one API instance, a shared store is needed.
- The OTP / new-device step is not built yet (`device_verification` exists in the schema).
- Sign-in through an external identity provider (`BNS_AUTH_IDENTITY`) is not built yet.
- **No background worker yet (slice B2):** no price generation, matching, fills, expiry or settlement. Orders stay `PENDING_ACK` / `QUEUED` until canceled, and quotes stay stale. Outbox events wait in `BNS_OUTBOX_EVENT` for the worker.
- Opening an account does not yet ask for terms acceptance or a risk profile (onboarding and consents come later).
- Daily price limits use the session's daily bar when there is one; otherwise the newest quote. Until the B2 price generator writes daily bars, that is the seeded March 2026 quote.
- There is no separate test schema yet. Integration tests run against `PASSSIJO_DEV`. Each run registers a new test customer (username `it.*`) and leaves its account and history behind. `sim.budi` gets one canceled sell order per run. A dedicated schema such as `PASSSIJO_TEST` is recommended.
