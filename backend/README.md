# BIONS Backend (API)

The BIONS paper-trading API, built with **Node.js, Express 5 and Oracle**. All money and trades are simulated.

This is **slice A** of the developer guide: the foundation that every later feature builds on.

- The server starts safely: it checks settings, the database connection and the schema version.
- Health checks and API documentation (Swagger UI).
- Sign-in: register, login, refresh, logout, with server-side sessions.
- Ownership checks: a customer only sees their own data.
- Read-only market data: instruments, synthetic quotes, today's trading session.
- One staff route, to show how staff role checks work.

Trading, cash and funding (slice B) are not here yet.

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
      accounts/          my paper accounts
      market/            instruments, quotes, trading calendar
      ops/               staff view of the service switches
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

## 7. Endpoints in this slice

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

The full contract, with request and response shapes, is in `docs/openapi.yaml`.

## 8. Tests

- **Unit** (`test/unit`): money, ids, time, config, passwords, tokens, log redaction.
- **API** (`test/api`): the real Express app and real services, with in-memory fake repositories and a fixed clock. Covers the error format, body rules, CORS, docs, every sign-in flow, ownership, market data and staff checks.
- **Integration** (`test/integration`): the same flows against real Oracle, plus rollback and database constraint checks. They only run when `.env.test` exists and `INTEGRATION_DB_CONFIRM` equals `DB_USER`, so they never hit the wrong schema by accident.

## 9. Known limits of slice A

- The login rate limit is counted in memory. With more than one API instance, a shared store is needed.
- The OTP / new-device step is not built yet (`device_verification` exists in the schema).
- Sign-in through an external identity provider (`BNS_AUTH_IDENTITY`) is not built yet.
- No trading, cash, transfers, idempotency receipts or background workers yet (slice B).
- There is no separate test schema yet. Integration tests run against `PASSSIJO_DEV` and leave revoked sessions behind. A dedicated schema such as `PASSSIJO_TEST` is recommended.
