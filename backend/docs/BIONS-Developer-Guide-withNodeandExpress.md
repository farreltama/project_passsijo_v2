# BIONS Developer Guide

**Version 2.0 | 2 December 2026 | Node.js, Express and Oracle | Paper-trading MVP**

This is the implementation guide for the BIONS team. It replaces the Java/Spring implementation direction in version 1.0 with the backend approach taught in Sessions 25–36. The product remains an investing practice app with research, an AI assistant and a moderated community.

Read sections 1–5 first. Before changing trading, funding, ledger or portfolio code, read sections 6–9. Before exposing an endpoint, read sections 10–12. The later sections cover the frontend, AI, workers, setup, testing and delivery.

## How to use this guide

| Label | Meaning |
| --- | --- |
| **Course core** | Technology or engineering practice taught in Sessions 25–36. |
| **BIONS extension** | Additional work needed by this product, such as durable workers, refresh-token rotation, PDFs or AI retrieval. It is not claimed to be a complete classroom implementation. |
| **Proposed default** | A concrete starting configuration to measure and adjust. It is not a regulatory requirement or a measured performance result. |
| **Schema check** | A field, constraint or object must be checked against the actual ERD and SQL before implementation. |

**Evidence boundary.** This revision was written from the supplied version 1.0 guide and the twelve session PDFs. The prototype ZIP, ERD PDF, schema generator and SQL repository referenced by version 1.0 were not available for inspection. Version 1.0 describes 101 tables and 183 foreign keys; those counts are not independently certified here. Table names retained below come from that guide. New operational fields/tables are explicitly proposed and must enter the ERD through reviewed migrations. No application, Oracle integration test, deployment or user test is claimed to have been completed by writing this guide.

**Code status.** Code blocks are reference implementations or clearly identified repository contracts. They are not evidence that these files already exist. SQL column mappings must come from the checked-in data dictionary. The setup scripts listed later are required deliverables for the repository; do not advertise a command as working until its implementation and a clean-clone run pass.

## Contents

1. [Product, scope and delivery slices](#1-product-scope-and-delivery-slices)
2. [Architecture and technology choices](#2-architecture-and-technology-choices)
3. [Repository structure and module ownership](#3-repository-structure-and-module-ownership)
4. [Request lifecycle and coding rules](#4-request-lifecycle-and-coding-rules)
5. [Configuration and resource lifecycle](#5-configuration-and-resource-lifecycle)
6. [Oracle schema and migrations](#6-oracle-schema-and-migrations)
7. [Repositories, transactions and concurrency](#7-repositories-transactions-and-concurrency)
8. [Money, time and identifiers](#8-money-time-and-identifiers)
9. [Trading, ledger and settlement rules](#9-trading-ledger-and-settlement-rules)
10. [Authentication, sessions and authorization](#10-authentication-sessions-and-authorization)
11. [API contract and errors](#11-api-contract-and-errors)
12. [Input, rate limits and data protection](#12-input-rate-limits-and-data-protection)
13. [Web and mobile applications](#13-web-and-mobile-applications)
14. [Research and AI assistant](#14-research-and-ai-assistant)
15. [Files, statements and notifications](#15-files-statements-and-notifications)
16. [Background jobs, outbox and recovery](#16-background-jobs-outbox-and-recovery)
17. [Local setup and repository commands](#17-local-setup-and-repository-commands)
18. [Testing and acceptance evidence](#18-testing-and-acceptance-evidence)
19. [Docker, CI/CD and deployment](#19-docker-cicd-and-deployment)
20. [Monitoring, incidents and rollback](#20-monitoring-incidents-and-rollback)
21. [Team workflow and definition of done](#21-team-workflow-and-definition-of-done)
22. [Troubleshooting](#22-troubleshooting)
23. [Schema and implementation decisions to close](#23-schema-and-implementation-decisions-to-close)
24. [Course mapping and references](#24-course-mapping-and-references)
25. [Glossary and version history](#25-glossary-and-version-history)

---

## 1. Product, scope and delivery slices

### 1.1 What the customer can do

| Product area | Required behavior |
| --- | --- |
| **Invest** | Top up virtual cash; place and cancel simulated stock orders; inspect order events, fills, positions and unsettled amounts; receive simulated confirmations and statements. |
| **Learn** | Read published research and ask an AI assistant questions grounded in approved sources. Sources and limitations are visible. |
| **Connect** | Publish ideas, reply, react, follow and report content. Moderation decisions retain the revision and evidence involved. |
| **Staff operations** | Manage permitted research, moderation, support, simulator and AI operations, with current-role checks and an audit trail. |

### 1.2 Simulation boundary

- All investment accounts are `PAPER`. All cash and executions are simulated.
- Instruments such as BNSA, PNGN and TLNK are fictional. Prices come from a synthetic feed.
- `wondr demo wallet` is a label, not an integration with a real bank account.
- No endpoint submits a real broker order, transfers actual money, or collects actual bank-account credentials.
- Every customer screen displays the simulation ribbon. Every page of a generated financial document displays `SIMULATED`.
- `PAPER_PROD` may contain real user identities and conversations even though its trading is simulated. Protect that personal information.
- Live brokerage or bank integration requires a separate design, authorization model, data contract and release decision. It is outside this MVP.

### 1.3 Scope versus implementation order

The complete product scope is retained. Build it in reviewable slices rather than opening all modules at once.

| Slice | Working outcome | Evidence before the next slice |
| --- | --- | --- |
| A — foundation | API startup, migrations, authentication, ownership, synthetic market reads, API docs | Clean database setup; 401/403 cases; no secret leakage; health/readiness tests |
| B — trading loop | Seed cash → reserve → buy fill → settle → sell fill → settle → withdraw | Balanced journals, concurrent-spend protection, exact amounts, restart recovery |
| C — account experience | Watchlists, performance, statements, notifications, support | Ownership checks, reproducible documents, outbox recovery |
| D — community and research | Posting/revisions, moderation, published research and controlled uploads | Revision-specific moderation; safe rendering; quarantined-file workflow |
| E — AI and mobile | Cited AI answers, consent enforcement, mobile auth/storage and approved deep links | Retrieval/tool authorization, evaluation evidence, token lifecycle and device tests |

This sequence is not a promise that every slice fits a fixed deadline. If the earlier four-person, 3.5-week project window still applies, use it to set a dated acceptance scope for the first demonstrable slice. Keep unfinished features visible in the backlog and disabled through service controls; never present a mock as an implemented integration.

### 1.4 Existing assets to verify

| Asset named in version 1.0 | Intended use | Verification required |
| --- | --- | --- |
| `bions-prototype-source.zip` | Screens, flows, Verdana, design tokens and UI copy | Confirm actual package versions, routes, API assumptions and licensing of assets |
| `docs/erd-mvp/BIONS_ERD_and_Data_Dictionary_v1.1_MVP.pdf` | Domain and column meanings | Verify table/relationship counts and every mapping used by code |
| `db/00-run-all.sql` through `db/07-index.sql` | Disposable lab setup | Inventory sequences, indexes, views, reference data and destructive statements |
| `tools/schema_v11.json` and generators | Schema, SQL and documentation source | Verify that generated outputs agree and identify the authoritative source |
| `presentasi-core/` | Simplified presentation | Do not treat the 41-table presentation as the implementation schema |

## 2. Architecture and technology choices

### 2.1 System shape

Use a **modular monolith**. The API and worker may be separate Node processes built from the same repository and image. They share the same domain code and Oracle database; this does not turn the project into independent microservices.

```mermaid
flowchart TD
  Web["React web or Capacitor app"] --> API["Express API"]
  API --> Services["Domain services"]
  Worker["Node worker"] --> Services
  Services --> Repo["Repository interfaces"]
  Repo --> SQL["Direct SQL baseline"]
  Repo --> ORM["Optional Sequelize repositories"]
  SQL --> DB["Oracle"]
  ORM --> DB
  Services --> Adapters["AI and storage adapters"]
  Worker --> Delivery["Mail, push and document adapters"]
```

Database state is authoritative. The frontend does not calculate spendable cash. Workers do not infer a financial outcome from a notification. External calls do not run while financial rows are locked.

### 2.2 Technology baseline

| Layer | Selected direction | Classification / rule |
| --- | --- | --- |
| Backend language | JavaScript with ES Modules (`type: module`) | Course core; do not mix module styles casually |
| Runtime | Node.js 26 LTS | Main course baseline; pin a tested patch and image. Node 24 may be a documented lab fallback, not a random per-developer choice |
| Packages | npm, committed `package-lock.json`, `npm ci` | Course core |
| API | Express 5 | Course core |
| Validation | Zod 4 and small pure validators | Course core |
| Oracle driver | `oracledb`, Thin mode | Course core; no Instant Client for the baseline |
| ORM | Sequelize v6 where approved for CRUD | Course core; prove Oracle dialect compatibility with the actual pinned dependency set |
| API specification | Reviewed OpenAPI 3.1 artifact and Swagger UI | Course core; `/docs` is the local documentation route |
| Login | Async `bcrypt`, `jsonwebtoken`, custom middleware | Course core for basic login/JWT; recovery, session rotation and MFA are extensions |
| API defenses | Helmet, CORS allowlist, `express-rate-limit` | Course core; rate-limit storage must match deployment topology |
| Database changes | Versioned Oracle SQL; standalone Flyway CLI/container | Migration principle is course core; Flyway is retained operational tooling, no Spring application needed |
| API tests | Jest, Supertest, Bruno CLI/desktop and curl | Course core; `node:test` can test isolated utilities but avoid duplicate suites for the same behavior |
| Frontend | Existing React + TypeScript + Vite application | Retained project tooling; no forced React major upgrade during backend migration |
| Frontend tests | Vitest, React Testing Library, Playwright | Retained extensions |
| AI | Node provider adapter, authorized retrieval, read-only tools | BIONS extension; no Spring AI dependency |
| PDF | PDFKit behind a document adapter | BIONS extension; validate fonts and pagination before adopting templates |
| E-mail | Nodemailer; Mailpit locally; SMTP in production | BIONS extension |
| Push | Firebase Admin SDK for Node.js | BIONS extension |
| Storage | `fs/promises` and streams locally; object-storage adapter for deployment | Node I/O is course core; hosted storage integration is an extension |
| Packaging / CI | Docker, Compose, GitHub Actions | Course core |
| Deployment example | Railway for the API, Oracle separately | Course core example; organization-approved hosting can replace it without changing the API |
| Observability | JSON logs, request IDs, health/readiness, application metrics | Principles are course core; Prometheus/Grafana integrations are optional extensions |

### 2.3 One primary data-access path

Start with direct SQL for the backend, as in Sessions 30–31. Implement and test financial operations there first. Introduce Sequelize for independent CRUD modules only after their repository contracts and tests are stable, following Sessions 32–33.

Do not maintain two production implementations of every endpoint merely to demonstrate both lessons. A deliberate refactor can replace a repository while running the same contract tests. If direct SQL and Sequelize coexist, they must use a compatible numeric-decoding policy and a documented total connection budget. Do not apply conflicting global `oracledb.fetchAsString` and `fetchTypeHandler` settings from different modules.

### 2.4 Changes from version 1.0

Java, Spring Boot, Spring Security, Spring AI, JPA, JdbcTemplate, Maven, Spring annotations, JasperReports and Actuator leave the application implementation. Keycloak is not a default dependency for the course-based local-auth build. An identity-provider adapter may remain if required for existing users or MFA continuity.

Oracle, the ledger, paper-only rules, domain ownership, consent, audit, durable events, React UI requirements and migration discipline remain. Keep the nine BIONS roles; the classroom ADMIN/TELLER/CUSTOMER matrix is an example, not the BIONS permission model.

## 3. Repository structure and module ownership

### 3.1 Target layout

The following are target repository paths, not a claim that a source archive has already been created.

```text
bions/
  backend/
    package.json
    package-lock.json
    src/
      app.js
      server.js
      worker.js
      config.js
      db/oracle.js
      middleware/
      shared/
      modules/
        identity/
        consent/
        market/
        ledger/
        portfolio/
        trading/
        documents/
        community/
        moderation/
        research/
        ai/
        notification/
        support/
        ops/
    assets/fonts/
    assets/templates/
    scripts/
    test/unit/
    test/api/
    test/integration/
    bruno/
  frontend/
    src/app/
    src/features/
    src/shared/
    tests/e2e/
  db/lab/
  db/migrations/
  db/fixtures/dev/
  docs/openapi.yaml
  docs/erd-mvp/
  docs/decisions/
  infra/compose.yml
  infra/compose.test.yml
  infra/flyway/
  infra/nginx/
  tools/
  .github/workflows/
```

Inside `modules/trading/`, use `trading.routes.js`, `trading.controller.js`, `trading.service.js`, `trading.repository.js`, `trading.schemas.js`, `trading.rules.js` and `trading.mapper.js`. Add subfolders when the module becomes large. Repository model files belong to the module using Sequelize. Avoid a large shared `utils` directory containing unrelated business rules.

### 3.2 Responsibilities

| Component | Owns | Must not do |
| --- | --- | --- |
| Route | Method/path and middleware composition | Implement money rules |
| Middleware | Cross-cutting request controls | Decide trade settlement accounting |
| Controller | HTTP input/output, status and headers | Execute SQL or decide buying power |
| Service | Business use case, authorization and transaction boundary | Depend on Express `req`/`res` |
| Repository | SQL/model calls and row mapping | Choose HTTP responses or commit an outer transaction |
| Rules/helpers | Pure calculations and transitions | Read global time, environment or database implicitly |
| Mapper | Select public response fields | Return password hashes, raw rows or complete ORM entities |
| Worker | Claim work, invoke services, report outcomes | Reimplement business logic outside services |
| Adapter | External model, storage, mail or push integration | Bypass ownership/consent or silently mutate money |

### 3.3 Domain ownership

| Module | Tables / responsibilities retained from version 1.0 |
| --- | --- |
| identity | `BNS_APP_USERS`, `BNS_AUTH_IDENTITY`, `BNS_ROLE`, `BNS_USER_ROLE`, `BNS_DEVICE`, `BNS_DEVICE_VERIFICATION`, `BNS_USER_PREFERENCE`; proposed session storage |
| consent | `BNS_CONSENT_POLICY`, `BNS_CONSENT_EVENT`, `BNS_ACCOUNT_APPLICATION`, `BNS_RISK_ASSESSMENT` |
| market | Venues, sessions/phases, instrument/rule versions, synthetic quotes/bars, fundamentals, watchlists |
| ledger | `BNS_INVESTMENT_ACCOUNT`, `BNS_PAPER_RUN`, `BNS_PAPER_CASH_ACCOUNT`, ledger accounts/journals/entries and `BNS_PAPER_TRANSFER` |
| portfolio | `BNS_POSITION`, position and performance calculations |
| trading | Fee schedules, orders/events, fills/charges, reservations and settlements |
| documents | Generated documents, template versions, generation events |
| community | Public profiles, posts/revisions, reactions, follows and topics |
| moderation | Reports, automated flags, actions and restriction events |
| research | Documents, versions, chunks, authors and ideas; embedding index ownership |
| ai | Conversations/messages, runs, tool calls, citations, answer parts, capabilities, model releases and evaluations |
| notification | Notification types, preferences, notifications and delivery attempts |
| support | Cases and messages |
| ops | Audit, outbox, service controls, incidents, analytics and worker coordination |

A module may read another module through its public service/repository contract. Writes to another module happen through that module's service. Cross-module financial calls receive the same transaction context. Such a call must not open another connection or commit early. Keep dependency direction documented; a small orchestration service may coordinate trading, ledger and portfolio without circular imports.

## 4. Request lifecycle and coding rules

### 4.1 Middleware order

Use an explicit order in `app.js`:

1. Create a server-generated `requestId` and attach `X-Request-Id`.
2. Record timing and response status through `finish`/`close` handlers.
3. Apply security headers, allowed origins and global resource limits.
4. Parse only supported content types, with bounded bodies.
5. Mount explicit public routes, such as login and minimal liveness.
6. Mount protected routers: verify token, resolve current user/session, check roles, validate input, then call controller.
7. Handle unmatched routes as a consistent 404.
8. Install the four-argument centralized error handler last.

Allow legitimate CORS preflight without requiring an access token. Keep upload parsers and AI-specific limits scoped to their routes. A middleware must either finish the response or call `next()`, not leave the request pending. Return after sending a response where further execution would be incorrect.

### 4.2 Conventions

- Use ES Modules and explicit local file extensions. Keep imports case-correct for Linux.
- Await or return every Promise, or deliberately catch it in a supervised background task.
- Use `for...of` for ordered asynchronous work. `forEach(async ...)` does not wait for its callbacks.
- Use `Promise.all` only for independent work with controlled concurrency. It does not cancel unfinished work when one Promise rejects.
- Avoid synchronous file/password operations and large CPU loops in request handlers. Batch work, stream files or use a worker for expensive jobs.
- Use bind variables for direct/raw SQL values. Sort identifiers come from a server allowlist. ORM filters must come from validated inputs, not arbitrary client JSON.
- Services receive plain values and return plain results. Use response mappers rather than exposing database column names or model instances.
- Use an injected clock (`clock.now()`) and random source where reproducibility matters.
- Prefer stable domain codes such as `INSUFFICIENT_BUYING_POWER`. HTTP mapping happens at the boundary.
- Do not log secrets, request bodies, authorization headers, prompt text or customer names by default.
- Choose one formatting configuration, ESLint and small focused modules. Comments explain a non-obvious rule or trade-off.

### 4.3 Validation example

This complete schema example validates an order request's shape. Database services still check ownership, active run, instrument rules, account status and cash.

```js
import { z } from 'zod';

const safeId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const positiveMoney = z.string()
  .regex(/^(0|[1-9]\d{0,12})\.\d{2}$/)
  .refine((value) => value !== '0.00', 'Must be positive');

export const placeOrderSchema = z.object({
  accountId: safeId,
  paperRunId: safeId,
  instrumentId: safeId,
  side: z.enum(['BUY', 'SELL']),
  orderType: z.literal('LIMIT'),
  quantity: safeId,
  limitPrice: positiveMoney,
  timeInForce: z.literal('DAY'),
}).strict();
```

`paperRunId` makes the target simulation run explicit. This is a contract addition from version 1.0: update clients and schema mappings together. A strict object rejects client-supplied `status`, `role`, `balance` and other unknown fields. Apply `@`-style Java validation nowhere in the Node implementation.

### 4.4 Public error representation

Use this envelope everywhere:

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Please check the highlighted fields.",
    "details": [{"field": "quantity", "issue": "INVALID_LOT_MULTIPLE"}],
    "requestId": "server-generated-uuid"
  }
}
```

The error handler recognizes trusted domain errors, Zod errors, body-parser errors and known Oracle/Sequelize failures. Unknown errors become a generic 500. Never send the raw database error message, constraint SQL, stack, token or rejected sensitive value. If `res.headersSent` is true, delegate to Express's error handling instead of attempting a second JSON response.

Express 5 forwards rejected returned Promises from handlers. It does not supervise arbitrary timer callbacks, event listeners or detached Promises. Workers have their own top-level error boundary. An unexpected process-level fault is logged safely and the process shuts down under its supervisor; do not swallow it and continue with uncertain state.

## 5. Configuration and resource lifecycle

### 5.1 Environment variables

`NODE_ENV` controls framework behavior; `BIONS_ENV` is the business environment. Use `NODE_ENV=production` for deployed TEST as well as PAPER_PROD, while keeping their business codes distinct.

| Variable | Purpose | Required behavior |
| --- | --- | --- |
| `NODE_ENV` | development, test or production | Never expose development error details on a deployed endpoint |
| `BIONS_ENV` | DEV, TEST, PAPER_PROD | Must match allowed business environment codes |
| `PORT`, `HOST` | HTTP binding | Use the platform's port; bind `0.0.0.0` in containers |
| `DB_USER`, `DB_PASSWORD`, `DB_CONNECT_STRING` | Oracle application connection | Required; validate without logging values |
| `DB_POOL_MIN`, `DB_POOL_MAX`, `DB_QUEUE_TIMEOUT_MS` | Per-process pool | Bound and measured; account for all instances and workers |
| `DB_CALL_TIMEOUT_MS` | Database call deadline | Does not by itself guarantee the whole business-operation deadline |
| `JWT_SECRET_HEX`, `JWT_ISSUER`, `JWT_AUDIENCE` | Local JWT signing and verification | Random 32-byte minimum secret; distinct per environment |
| `ACCESS_TOKEN_TTL_SECONDS` | Access lifetime | Proposed default 900; enforced by issuer and verifier |
| `CORS_ORIGINS` | Exact browser origins | No production wildcard with credentialed requests |
| `FILES_ROOT` | Local storage root | Private, outside public static assets |
| `SMTP_HOST`, `SMTP_PORT`, SMTP credentials | Mail delivery | Mailpit in development; protected credentials in production |
| AI provider/model configuration | Approved adapter and endpoint | Required only when capability is enabled; release must be APPROVED |
| Worker and quota settings | Batch sizes, polling, deadlines | Validated bounds; never use zero to mean unlimited accidentally |
| `TZ` | Process timezone | UTC; venue calendar logic still explicitly uses Asia/Jakarta |

Do not treat a missing enabled integration as a successful no-op. Startup should reject incomplete required configuration, or explicitly disable an optional capability and expose that state to operators. Ignore unknown test secrets only when the test substitutes the integration intentionally.

### 5.2 Startup

1. Parse and validate configuration once.
2. Create the Oracle pool; borrow a connection and execute a lightweight connection check.
3. Use that connection to confirm the expected migration version is installed before accepting financial traffic. Deployment runs migrations separately; the API runtime account should not normally own unrestricted DDL privileges.
4. Initialize necessary adapters and validate approved runtime configuration.
5. Start the HTTP listener, then mark readiness true.
6. Start workers through their own entry point. Never accidentally start another scheduler from importing `app.js` in a test.

Thin-mode pool creation alone must not be treated as proof that credentials work. Connection errors should appear during startup rather than the first customer order.

### 5.3 Shutdown

On SIGTERM or SIGINT, mark readiness false, stop accepting new HTTP requests and new job claims, allow bounded in-flight work to finish, then close pools and adapters. A worker whose lease cannot be completed leaves recoverable database state; it must not mark success merely because shutdown began. A hard deadline ends the process and recovery handles unfinished work.

Use a single shutdown path that is safe if more than one signal arrives. Container grace time must exceed the application shutdown budget. Never use an unbounded wait on a hanging AI request or database call.

## 6. Oracle schema and migrations

### 6.1 Preserve database guarantees

Keep named primary, foreign, unique and CHECK constraints; PAPER-only account mode; JSON validity checks; history records; instrument/fee version references; and relationship restrictions. Application validation complements these constraints. It cannot replace uniqueness checks under concurrency.

Ordinary CHECK constraints cannot enforce all multi-row accounting rules. The service transaction enforces the selected invariants, while database procedures/triggers can enforce additional rules if deliberately designed and tested. Do not claim Oracle is intrinsically unable to enforce cross-row rules. `BNS_CEK_VALIDASI` is a detection/control view, not a substitute for preventing invalid writes.

Use explicit projection columns instead of `SELECT *` in application queries. A deliberate diagnostic `SELECT * FROM BNS_CEK_VALIDASI` is allowed in test/operations tooling with controlled output.

### 6.2 Migrations and reference data

Use one migration authority. Keep Flyway as a standalone CLI/container step and remove Spring-specific configuration. Do not add a second competing Sequelize schema-migration history. Never use `sync({force:true})` or `sync({alter:true})` on shared data.

Before creating the baseline, inventory all original lab scripts, not just the main DDL and one view file. Include tables, identity/sequence objects, constraints, indexes, views, required roles, ledger-account definitions, permissions, service controls and calendar/rule reference data. Include approved operational tables and vector-index objects when those features are enabled.

| Location | Contents | Environment |
| --- | --- | --- |
| `db/migrations/` | Versioned schema and essential reference-data changes; repeatable views where suitable | All environments |
| `db/fixtures/dev/` | Fictional customers, demo credentials, disposable sample orders and quotes | DEV / explicitly isolated test databases only |
| `db/lab/` | Original destructive teaching scripts, clearly marked | Disposable lab schema only |

Do not put demo users/passwords into the production migration history. Do not put mandatory role definitions only into a development seed file. Keep an auditable provisioning procedure for the first staff account.

For an empty schema, apply the baseline normally. For a nonempty pre-existing schema, compare the actual schema with the baseline and use a reviewed baseline/adoption procedure. Do not switch on automatic baselining simply to hide discrepancies. Oracle DDL has commit behavior that requires tested migration recovery; an application rollback does not undo a schema migration.

### 6.3 Change process

1. Update the schema definition/data dictionary and name every constraint.
2. Add a new versioned migration. Never modify an applied shared migration.
3. Separate compatible expansion from removal of old objects.
4. Run against an empty database and an upgrade database containing representative prior-version data.
5. Check query plans/index use for affected financial or large-list queries.
6. Update model/row mappings, OpenAPI and tests in the same PR.
7. Record the minimum and maximum schema versions supported by the release.

Split schema-owner/migration privileges from runtime DML privileges for deployed environments. Restrict UPDATE/DELETE on immutable ledger/history data where the chosen database-access design permits it. Audit exceptional repair procedures; do not give the normal API a generic data-repair endpoint.

## 7. Repositories, transactions and concurrency

### 7.1 Transaction contract

Financial orchestration lives in a service. Repository methods accept the connection supplied by that service and never call `commit()`, open an independent connection or turn `autoCommit` on. The same rule applies to cross-module services for ledger, positions, reservations, idempotency and outbox.

Outside a transaction, a read helper may borrow and release a connection. Give these helpers names that make ownership clear. Do not accidentally call the general read helper halfway through a locked financial transaction.

A Node process running JavaScript on one main thread does not serialize all database operations. Requests interleave at `await`, other processes run simultaneously, and Oracle remains responsible for transaction isolation.

### 7.2 Reference transaction helper

This helper is dependency-injected and can be tested without Oracle. The caller must inspect commit-uncertainty through the error-mapping policy; a failed commit acknowledgement is not proof that Oracle rolled back.

```js
export function createTransactionRunner(pool, logger) {
  return async function withTransaction(work) {
    const conn = await pool.getConnection();
    let commitAttempted = false;
    try {
      const result = await work(conn);
      commitAttempted = true;
      await conn.commit();
      return result;
    } catch (error) {
      try {
        await conn.rollback();
      } catch (rollbackError) {
        logger.error({ event: 'rollback_failed', code: rollbackError.code });
      }
      if (commitAttempted) {
        const uncertain = new Error('Commit outcome requires reconciliation', {
          cause: error,
        });
        uncertain.code = 'OUTCOME_UNCONFIRMED';
        throw uncertain;
      }
      throw error;
    } finally {
      try {
        await conn.close();
      } catch (closeError) {
        logger.error({ event: 'connection_release_failed', code: closeError.code });
      }
    }
  };
}
```

All SQL executed inside `work` uses `autoCommit: false`. The global driver setting must not enable autocommit. Use serial `await` calls for dependent operations on this connection. Never place DDL inside this helper. Logging failures must not themselves throw; a release failure is an operational alert even when a commit succeeded.

### 7.3 Sequelize boundary

For a use case implemented entirely through Sequelize, use a managed transaction and pass `{ transaction: t }` explicitly to every model or raw query. An exception escapes the callback to trigger rollback. Do not manually commit a managed transaction.

If raw SQL is needed within that operation, execute it through `sequelize.query(..., { transaction: t, bind: ... })`. A separately acquired `oracledb` connection is a different transaction. Financial operations remain on the direct-SQL baseline until an equivalent ORM implementation passes the same contract, rollback and concurrency tests.

Use explicit `tableName`, column `field`, `timestamps` options and relationship aliases. Oracle quoted/unquoted identifier case matters. `include` can reduce N+1 queries but can also multiply joined rows and inflate counts. Bound nested collections, verify count SQL, and use separate queries where appropriate.

### 7.4 Concurrency rules

| Operation | Lock / check | Result |
| --- | --- | --- |
| Buy, withdrawal, buy fill/settlement | Run cash-account anchor plus affected rows | All writers that change buying power serialize on the same anchor |
| Sell, sell fill, position-changing buy fill/settlement | Affected position plus any required cash anchor | Sellable quantity and cost changes are atomic |
| Cancel versus fill | Same order and reservation under a consistent global lock order | No overfill or double release |
| Run reset | Investment-account/run anchor and obligation checks | No old-run obligations leak into the new run |
| Background duplicate | Conditional claim plus unique business-event key | Already-completed work produces no new financial effect |

Adopt one global order, for example account/run anchor → cash anchor → positions ordered by instrument ID → orders ordered by ID → reservations. Apply it to API and worker paths, including paths that only need a subset. Document the final order in an architecture decision and test opposite-direction concurrent operations.

For optimistic updates, use an expected version predicate and increment the version in the same statement. Zero affected rows means a conflict; do not overwrite automatically. The presence of a `version` column or Sequelize model option does not protect arbitrary raw SQL.

Retry deadlock/transient failures only after rolling back the entire operation, with a small bounded attempt count and the same idempotency key. Recheck business rules on retry. Do not retry insufficient funds as an infrastructure fault. Keep external calls outside the transaction.

## 8. Money, time and identifiers

### 8.1 Numeric contract

- Wire money is a canonical decimal string with exactly two fractional digits, such as `"5000.00"`. Signed values are permitted only on fields that may be negative, such as P&L.
- Oracle money columns use the actual schema's precision/scale. Version 1.0 describes `NUMBER(15,2)` for ordinary amounts. Aggregates may need a wider explicit precision.
- Use Oracle decimal arithmetic for financial SQL. In JavaScript, use exact minor-unit `BigInt` helpers for sums/comparisons where applicable.
- Never first convert a decimal string with `Number`, `parseFloat` or `parseInt` and then try to restore precision.
- Rates and percentages are decimal/rational values with explicit precision. Do not assume a percentage fits two-decimal money precision.
- Read decimal Oracle values as strings using an approved driver fetch policy. Cast monetary aggregates when metadata would otherwise lose the intended scale. Normalize Oracle strings such as `.3` to `0.30` without floating-point conversion.
- Return BigInt as a string; JSON does not directly serialize BigInt.
- IDs and share quantities are positive safe integers in this API version. Enforce `Number.MAX_SAFE_INTEGER` or a smaller documented domain bound before converting an Oracle integer. If the actual schema/data require larger IDs, change the whole ID contract to strings before client release; do not alternate types by record.

### 8.2 Exact wire-money helpers

The parser below is for canonical API values, not arbitrary Oracle formatting or human locale input. A separate database mapper handles Oracle's decimal string variants.

```js
export function moneyToMinor(value) {
  if (typeof value !== 'string' || !/^-?(0|[1-9]\d*)\.\d{2}$/.test(value)) {
    throw new Error('INVALID_MONEY_FORMAT');
  }
  const negative = value.startsWith('-');
  const unsigned = negative ? value.slice(1) : value;
  const [whole, fraction] = unsigned.split('.');
  const units = BigInt(whole) * 100n + BigInt(fraction);
  return negative ? -units : units;
}

export function minorToMoney(units) {
  if (typeof units !== 'bigint') throw new Error('EXPECTED_BIGINT');
  const negative = units < 0n;
  const magnitude = negative ? -units : units;
  return `${negative ? '-' : ''}${magnitude / 100n}.${String(magnitude % 100n).padStart(2, '0')}`;
}
```

Field schemas enforce maximum digits, positivity and business limits separately. The frontend format helper must not silently coerce a large decimal string to Number. Use a verified decimal-string formatter or an explicitly bounded conversion for display only. Never use formatted `Rp` strings in arithmetic.

### 8.3 Time contract

Store instants as UTC and send ISO-8601 strings ending in `Z`. Display them in Asia/Jakarta. Store business dates separately as `YYYY-MM-DD`. A venue's trading date is not always the UTC calendar date.

Oracle `TIMESTAMP` without timezone does not itself prove that a value is UTC. Define the driver/session/write mapping and test it under both UTC and Asia/Jakarta process settings. Do not copy Session 33's lab-specific WIB-wall-clock workaround into a UTC schema. Do not replace a `Z` suffix with `+07:00` as a timezone conversion.

Inject a clock into services and jobs. Use the trading calendar for T+2 and session phases. Handle missing future calendar data as a visible configuration failure; never silently fall back to two calendar days.

## 9. Trading, ledger and settlement rules

These rules are product requirements, independent of Express or the repository technology. Implement them in services and pure rule functions; enforce suitable uniqueness and row constraints in Oracle as well.

### 9.1 Cash, reservations and journals

The ledger is the source of truth for cash. Do not add an independently editable balance column. A projection may accelerate reads only when it has a defined event checkpoint, is rebuildable from posted journals, and is reconciled against them.

Each posted journal has at least two lines, a unique business `event_key`, and equal debit and credit totals. Never change or delete its lines after posting. A correction creates a linked reversal and, when necessary, a new corrected journal. The posting service must enforce the balance before changing status to POSTED; a row-level CHECK constraint cannot sum other rows.

| Business event | Debit | Credit | Unique source |
| --- | --- | --- | --- |
| Starting virtual cash | SETTLED_CASH | SEED_OFFSET | Paper run seed |
| Virtual top-up | SETTLED_CASH | SEED_OFFSET | Transfer ID |
| Virtual withdrawal | SEED_OFFSET | SETTLED_CASH | Transfer ID |
| Buy fill | INVESTMENT_COST, including allocated fees | PAYABLE | Execution fill ID |
| Buy settlement | PAYABLE | SETTLED_CASH | Settlement ID |
| Sell fill | RECEIVABLE for net proceeds; REALIZED_PNL if a loss | INVESTMENT_COST for allocated carrying cost; REALIZED_PNL if a profit | Execution fill ID |
| Sell settlement | SETTLED_CASH | RECEIVABLE | Settlement ID |

Use distinct, deterministic event-key prefixes, for example `fill:77:trade` and `settlement:91:cash`. Store both the key and the source relationship. A string alone does not replace referential integrity.

For a paper run with policy `SETTLED_ONLY`:

```text
buyingPower = withdrawableCash
           = settledCash
           - activeBuyReservations
           - unsettledBuyPayables
           - pendingWithdrawalHolds

sellableQuantity = settledQuantity - activeSellReservations
```

An unpaid buy is subtracted until settlement. Sell receivables add no buying power before settlement. Once a withdrawal posts, reduce settled cash and release its hold in the same transaction; otherwise the amount is subtracted twice. A canceled/failed withdrawal releases only an unconsumed hold.

### 9.2 Position interpretation — explicit clarification

The following interpretation closes a gap in version 1.0. Map it to the real position columns before implementation.

| Event | Total owned quantity | Settled quantity | Reservation / accounting effect |
| --- | --- | --- | --- |
| Buy accepted | Unchanged | Unchanged | Hold cash for the unfilled quantity |
| Buy fill | Increase by filled quantity | Unchanged | Move filled cost from cash reservation to payable; increase carrying cost |
| Buy settlement | Unchanged | Increase by settled fill quantity | Pay payable using settled cash |
| Sell accepted | Unchanged | Unchanged | Reserve settled shares |
| Sell fill | Decrease by filled quantity | **Decrease immediately by filled quantity** | Consume corresponding share reservation; remove allocated cost; create receivable and realized P&L |
| Sell settlement | Unchanged | **Unchanged** | Collect receivable into settled cash |
| Cancel or expiry | Keep all filled changes | Keep all filled changes | Release only the unfilled reservation |

Reducing settled shares at sell fill prevents the same shares becoming available again when their reservation is consumed. Do not subtract those shares a second time at sell settlement. Short selling and reuse of unsettled buy shares are outside this MVP.

Use a documented moving-average cost policy. Allocate cost in integer minor units; carry rounding residuals into the remaining position and allocate the full residual on the final disposal. Persist the allocated cost on each sell fill so historical P&L does not change after later purchases. Concurrent fills affecting one position use the same lock policy.

### 9.3 Worked accounting example

This example uses an **illustrative** 0.15% fee on each side, with no minimum fee. It is a test fixture, not a real broker fee schedule. Buy 1,000 shares at `5000.00`; later sell them at `5500.00` after the buy settles.

| Stage | Settled cash | Buy reservation | Buy payable | Sell receivable | Buying power | Total / settled shares |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Seed | 10,000,000.00 | 0.00 | 0.00 | 0.00 | 10,000,000.00 | 0 / 0 |
| Buy submitted | 10,000,000.00 | 5,007,500.00 | 0.00 | 0.00 | 4,992,500.00 | 0 / 0 |
| Buy filled | 10,000,000.00 | 0.00 | 5,007,500.00 | 0.00 | 4,992,500.00 | 1,000 / 0 |
| Buy settled | 4,992,500.00 | 0.00 | 0.00 | 0.00 | 4,992,500.00 | 1,000 / 1,000 |
| Sell filled | 4,992,500.00 | 0.00 | 0.00 | 5,491,750.00 | 4,992,500.00 | 0 / 0 |
| Sell settled | 10,484,250.00 | 0.00 | 0.00 | 0.00 | 10,484,250.00 | 0 / 0 |

Buy cost is 5,000,000.00 + 7,500.00. Sell proceeds are 5,500,000.00 − 8,250.00. Realized profit is 484,250.00. The sell-fill journal debits RECEIVABLE 5,491,750.00, credits INVESTMENT_COST 5,007,500.00 and credits REALIZED_PNL 484,250.00.

For a partial fill, reduce the reservation for that filled portion, create the actual payable, and retain a freshly calculated reservation for the remainder. Fee minima, caps and rounding can make a simple percentage release incorrect. Under the cash lock, ensure actual new obligations plus remaining holds fit available funds. If not, reduce or reject the candidate fill under an explicit engine policy; never allow a negative available balance because a fee estimate was optimistic.

### 9.4 Submission transaction

The controller receives a validated DTO, authenticated principal, request ID and idempotency key. The service owns the following sequence:

1. Authenticate; load current authorization and account ownership. Identify the requested `paperRunId`, not just the account's current run.
2. Enter one Oracle transaction. Establish the idempotency receipt described below. Lock the account/run and cash/position rows in the shared lock order.
3. Verify PAPER mode, active run, service controls, trading date/phase, instrument status, supported LIMIT/DAY type, quantity/lot size, price step/limits and current customer restrictions.
4. Select the effective instrument-rule and fee-schedule versions. Persist their IDs and the calculated session date/expiry; do not recalculate old facts using a newer fee schedule.
5. Calculate the reservation with exact arithmetic and verify cash or sellable shares under the lock.
6. Insert the order, first order event, reservation, idempotency outcome and required outbox rows. Commit together.
7. Return the committed representation. The worker acknowledges and matches later. A committed order can therefore initially be QUEUED or PENDING_ACK.

Do not send e-mail, request an AI model, generate a PDF, or wait for a quote provider inside this transaction. Read persisted synthetic market data and record the snapshot/version used. The matching engine checks quote freshness, current suspensions and matching phases again before execution.

Check derived totals against the actual column precision and configured per-order limits before inserting: a valid quantity multiplied by a valid price can still overflow a money column. Bound fee totals, aggregate obligations and sequence/ID conversions as well as individual request fields. An overflow becomes a safe validation/business failure, not a rounded amount.

### 9.5 Order states and races

| Current state | Allowed next states | Required behavior |
| --- | --- | --- |
| QUEUED | PENDING_ACK, REJECTED, CANCELED, EXPIRED | Recheck at the intended session; expire a missed DAY session during recovery |
| PENDING_ACK | WORKING, REJECTED, UNKNOWN | Keep the reservation until the acknowledgement outcome is known |
| WORKING | PARTIALLY_FILLED, FILLED, CANCELED, EXPIRED, UNKNOWN | Serialize fills and cancellation using the order lock/version |
| PARTIALLY_FILLED | PARTIALLY_FILLED, FILLED, CANCELED, EXPIRED, UNKNOWN | Preserve all fills and their settlement obligations |
| UNKNOWN | A supported state established by reconciliation | Keep uncertain obligations reserved; never choose a state just because a timer elapsed |
| FILLED, CANCELED, REJECTED, EXPIRED | No business-state transition | A later rejected command can add an event without changing the final state |

The QUEUED → EXPIRED edge is an explicit addition to handle downtime covering an entire session. Reconciliation may restore QUEUED or PENDING_ACK only when durable evidence proves no acknowledgement/execution has occurred; otherwise it must establish the actual working or terminal outcome. Review state CHECK constraints and event types against this table.

Every transition increments the order version, inserts an event with the next per-order `sequence_no`, and updates the snapshot in one transaction. Enforce uniqueness on `(order_id, sequence_no)` and the event's business key. A stale version is a conflict, not a successful no-op.

For a cancel/fill race, whichever transaction obtains the relevant locks first determines the committed result. If the order is already FILLED, append `CANCEL_REJECTED` once and keep FILLED. If a partial cancellation succeeds, cancel only the remaining quantity. When an order is terminal, release its remaining reservation; filled buy payables and sell receivables still settle.

**A lost HTTP response is not automatically an UNKNOWN order.** The database may contain a normal committed order. Retry with the same idempotency key or query the authenticated request-status endpoint first. UNKNOWN is for unresolved execution/acknowledgement state, with `uncertain_since`, `last_confirmed_status`, a reason code and an operator-visible reconciliation record. If the database is unavailable, do not claim that an UNKNOWN row was saved.

### 9.6 Matching and settlement transactions

The simulator uses only synthetic quotes. A BUY limit may fill when ask ≤ limit; a SELL limit may fill when bid ≥ limit. Specify price selection, price/time priority, per-tick available quantity, and partial-fill allocation in an engine policy version. A seed by itself does not guarantee reproducibility: persist the seed, engine version, quote sequence, input order sequence and deterministic random-draw position, or derive draws from stable event identifiers. Do not use unconstrained `Math.random()` in reproducible matching.

For each candidate fill, lock in the standard order and re-read the order, reservation and position. Check the phase, expiry, quote timestamp, remaining quantity and controls again. Insert fill, fee lines, journal, position changes, reservation changes, settlement row, order event and outbox records in one transaction. Unique execution and journal keys prevent duplicates after a retry.

Calculate the due date by advancing through **settlement days** on the configured venue calendar. Each settlement worker selects due items with `due_at <= now`, including old overdue items. Posting the settlement journal, updating its status, updating buy settled quantity where appropriate and writing the outbox event form one transaction. A duplicate completed settlement returns its existing result.

No calendar coverage means no silently guessed settlement date. Hold the affected action in a documented blocked/error state, alert operations, repair reference data, then retry idempotently. The UI shows unsettled amounts and their dates; it never represents a missing date as already settled.

### 9.7 Idempotency and uncertain commits

| Operation | Durable uniqueness / replay requirement |
| --- | --- |
| Order submission | Existing account-scoped `client_order_key`, plus request fingerprint and owner-scoped receipt |
| Top-up / withdrawal | Transfer idempotency key, run ID, normalized request fingerprint |
| Cancel / paper-run reset | Proposed request receipt and unique business event; inspect existing schema support |
| Fill / journal / settlement | Unique source execution, event or settlement key |
| Order event | Unique event key and per-order sequence |
| Notification / outbox | Stable event and consumer-specific deduplication keys |

The client creates one UUID **when it submits a finalized user intent** and reuses it for retries of that unchanged intent. Editing quantity or price creates a new intent and key. Disable accidental double submission; the database remains the final protection.

Proposed receipt key: `(authenticated_user_id, operation_code, idempotency_key)`. Normalize only approved fields and hash a canonical representation including API version, method/route, account ID, paper run ID and payload. Use an explicit stable-field serializer and SHA-256, not whichever JSON key order a client happened to send. Never log the full body to diagnose a fingerprint.

| Observed receipt | Response |
| --- | --- |
| Same principal, operation, key and fingerprint; completed | Original status and sanitized response, with a replay indicator header |
| Same key but different fingerprint | 409 `IDEMPOTENCY_KEY_REUSED` |
| Another uncommitted request holds the key | Bounded wait, then 409 `REQUEST_IN_PROGRESS` with retry guidance; do not create a second business action |
| No completed receipt and prior outcome uncertain | Resolve using unique business/source keys before retrying execution |
| Another user's key/resource | No disclosure; apply authentication and ownership first |

**Atomic receipt pattern.** In the same transaction, insert the unique receipt, establish a constant-name savepoint, then execute the business operation. On success, store its final response and commit. On a known business rejection after the savepoint, roll back business writes to that savepoint, store the safe rejection and commit the receipt. Unexpected errors roll back the entire transaction; they are not cached as a permanent business rejection. Syntax/authentication failures before the service need no receipt. Handle a duplicate on the receipt's specific unique constraint by rolling back the attempted transaction and reading the existing committed receipt; do not classify every ORA-00001 as an idempotent replay.

This pattern is a BIONS extension requiring schema support and concurrent Oracle tests. Do not implement an independently committed PENDING receipt without a separate recovery design, because a crash can strand it forever. Preserve financial uniqueness keys for the lifetime of their records. If large response bodies are archived, keep enough fingerprint/source information to prevent an old key becoming a new transaction.

Expose `GET /requests/{idempotencyKey}?operation=PLACE_ORDER` for the current user. It returns a completed receipt/resource or a safe pending/unknown response. Its absence alone does not prove rollback while another transaction is still in flight. A commit-transport error is `OUTCOME_UNCONFIRMED`; the frontend retains the key and reconciles. Never automatically reissue it with a new key.

### 9.8 Paper-run reset and funding

Reset is an auditable operation, not deletion. Under the account/run lock, verify there are no open/UNKNOWN orders, unsettled fills or transfers, active reservations, or pending withdrawal holds. Return 409 with actionable blockers if any exist. Close the old run, create the new run and cash account, post one seed journal and append audit/outbox/receipt records atomically. Keep historical positions, journals and documents attached to the old run.

Every financial read/write filters by both an owned account and the selected run. A stale tab submitting the old run receives `PAPER_RUN_CLOSED`; it cannot accidentally trade in the new run. Top-up and withdrawal amounts are positive decimal strings and use configured simulation limits. A transfer explicitly says whether it is completed immediately or pending; pending withdrawals require a durable hold and recovery worker.

### 9.9 Portfolio valuation and performance

Keep availability separate from ownership. A reservation reduces what can be spent, but does not destroy an asset. Under the position interpretation above, calculate an account/run snapshot as:

```text
marketValue = sum(totalOwnedQuantity × selected valuation price)
totalEquity = settledCash + unsettledSellReceivables
            - unsettledBuyPayables + marketValue
netContributions = seedCash + completedTopUps - completedWithdrawals
netProfitLoss = totalEquity - netContributions
unrealizedProfitLoss = marketValue - remainingPositionCarryingCost
```

Do not subtract buy reservations or pending withdrawal holds again from total equity. Do not add already-sold shares while also adding their receivable. The example in section 9.3 ends with total equity 10,484,250.00 and net P&L 484,250.00. Reconcile realized plus unrealized P&L with net P&L under the supported transaction set; any adjustment/reversal needs a documented classification.

Use a defined synthetic valuation price, proposed last valid trade price for the MVP, and persist/report its source timestamp. If no acceptable price exists, mark that valuation incomplete/stale; do not assume zero and show a fabricated loss. Read cash, obligations and positions from a consistent database snapshot or a validated projection checkpoint, and report the quote as-of time separately when it differs.

Show absolute IDR P&L first. A percentage “investment return” needs a named methodology for timed contributions/withdrawals; dividing today's equity by seed cash after top-ups is misleading. Keep that metric unavailable until its formula, period and cash-flow treatment are specified and tested. Distinguish realized P&L, unrealized P&L, net contributions, cash availability and total equity in the API/UI.

## 10. Authentication, sessions and authorization

### 10.1 Local login and identity migration

Use async bcrypt hashing/comparison and signed JWT access tokens for the course-aligned implementation. Registration always assigns the approved customer role server-side. Clients cannot supply roles, account mode, verification status or password hashes. Passwords never appear in logs, audit metadata, notifications or API responses.

**Proposed defaults:** bcrypt cost 12, measured on the deployment host; reject passwords exceeding bcrypt's 72-byte input limit instead of truncating; a project password policy of at least 15 characters with long passphrases permitted within that byte limit. Treat these as product defaults to review, not facts taught in every slide. Use generic login failures, bounded attempts and a valid dummy hash for nonexistent-account comparisons. Do not block the Node event loop with synchronous hashing.

Existing Keycloak identities cannot be converted by filling `password_hash` with a placeholder. Keep the issuer/subject relationship in `BNS_AUTH_IDENTITY`. Either retain an external identity adapter or implement a verified account-linking/password-enrolment flow. Do not merge users merely because e-mail addresses match. A classroom database with newly seeded local users is a different migration case from existing customer accounts.

### 10.2 Token and session contract

| Item | Required behavior / proposed default |
| --- | --- |
| Access token | 15-minute lifetime; validate signature, configured issuer, audience, expiry and an explicit algorithm allowlist |
| Claims | Stable internal user ID in `sub`, session ID in `sid`, token ID in `jti`; validate claim types before use |
| Signing key | Secret-manager value; local HS256 is acceptable with at least 32 random bytes. Do not reuse a database password or sample secret |
| Request authentication | Verify JWT, user enabled status and current session validity; a decoded JWT is not a verified identity |
| Authorization | Read current active roles and restrictions, including `valid_from`, `expires_at` and `revoked_at` |
| Refresh token, if enabled | Opaque cryptographically random token; proposed seven-day maximum session lifetime; store only its hash, family/session binding and expiry |
| Logout / compromise | Revoke the session and its refresh family; subsequent protected requests fail even if an access JWT has time left |
| Rotation | Issue a new refresh token on use; invalidate the consumed token; detect confirmed reuse and revoke the family |
| Key rotation | Keep a documented overlap window for old verification keys and retire them after token lifetime; never accept arbitrary `kid` URLs |

Server-side session checks add database work but provide explicit logout and revocation semantics. Do not claim instant revocation with a purely stateless JWT implementation. If caching authorization, define and test its maximum stale window; critical role/consent revocation must not depend on a long TTL.

Refresh rotation, recovery, e-mail verification and MFA are **extensions beyond basic classroom login**. If not implemented, disable the associated UI and use explicit re-login when the short access token expires. Before broader customer/staff use, implement one-time, expiring, hashed recovery/verification tokens, attempt limits and audit events. Recovery must not reveal whether an e-mail is registered.

Version 1.0 requires staff OTP and customer new-device verification. Preserve these as release requirements. A local classroom shortcut must be limited to DEV/TEST and visibly recorded; it is not permission to remove them from PAPER_PROD. An external identity provider may be retained to meet these requirements while the rest of the backend uses Express.

### 10.3 Browser and mobile storage

For the browser, keep access tokens in memory. If refresh is implemented, use an HttpOnly, Secure cookie restricted to the refresh/logout surface. Choose SameSite and Domain/Path for the actual hosting topology; validate Origin and use a CSRF token for cookie-authenticated mutations where needed. Configure credentials and exact CORS origins together; `*` with credentials is invalid. Same-origin production routing is the preferred starting point.

For Capacitor, use a reviewed Keychain/Keystore-backed secure-storage plugin. Define a mobile refresh flow explicitly rather than assuming browser cookie behavior. Associate push registrations and sessions with the device, revoke them on logout/compromise, and avoid putting secrets in deep-link URLs. Serialize refresh attempts per client; test concurrent tabs/device retries so ordinary concurrency does not silently bypass reuse protection or unexpectedly revoke every session.

### 10.4 Permissions

| Role | Permitted domain | Boundary |
| --- | --- | --- |
| CUSTOMER | Own accounts, orders, documents, preferences, conversations and community actions | Never another customer's private data |
| MODERATOR | Reports, moderation actions and restrictions | No trading or unrestricted private financial access |
| SUPPORT | Assigned/permitted support cases and minimal supporting account metadata | Sensitive access needs an explicit permission and audit reason |
| RESEARCH_PUBLISHER | Research drafts, versions, publishing | Cannot bypass file scans or publication validation |
| COMPLIANCE | Audit review and permitted AI/incident review | Read permissions do not imply operational mutation rights |
| TRADING_OPS | Simulator operations and related controls | Cannot edit posted journals or create real trades |
| AI_OPS | AI capabilities, evaluations and model release management | Approval workflow and audit remain required |
| SECURITY_OPS | Security monitoring and approved session/security actions | No automatic research/trading administration |
| ADMIN | Role grants and system configuration | Do not make ADMIN an implicit bypass for every customer-data endpoint |

Implement route middleware for coarse permissions and service-level checks for ownership and resource state. Query using the trusted principal ID, not a browser-supplied `userId`. For nested resources, verify the parent-child relationship as well as ownership. Use a consistent 404 policy for other users' private resource IDs; use 403 for known staff operations lacking permission.

## 11. API contract and errors

### 11.1 Common contract

| Topic | Rule |
| --- | --- |
| Base path | `/api/v1`; health/readiness and local `/docs` are outside the business prefix |
| Specification | `docs/openapi.yaml` is reviewed in Git; generate the frontend client from this artifact |
| Authentication exceptions | Login, registration/verification/recovery as enabled, and minimal health endpoints; other exceptions must be explicit in OpenAPI |
| Representation | JSON, camelCase fields, explicit nullability; no raw Oracle/ORM objects |
| Money | Canonical two-decimal strings; currency IDR; exact server calculations |
| IDs | Positive safe-integer JSON numbers for this contract, with range assertions; plan a versioned string-ID contract before exceeding that range |
| Dates | UTC instants ending in `Z`; business dates `YYYY-MM-DD` |
| Pagination | `page=1&pageSize=20`; default 20, maximum 100; stable allowlisted ordering with an ID tie-breaker |
| List response | `{ "data": [], "page": 1, "pageSize": 20, "total": 0 }` |
| Financial mutations | Required UUID `Idempotency-Key`; explicit account and run context |
| Request tracing | Server-generated/validated `X-Request-Id`; propagate into logs and safe errors |
| Concurrency | Expected version on editable versioned resources; 409 on stale writes |

Changing the old zero-based Spring `content/totalElements` envelope, `/v3/api-docs` route and problem-details errors is a contract change. Because no released client was available to inspect, this guide selects the new contract for the rewrite. Update OpenAPI, generated clients, mocks and tests together. If a deployed client already uses the old contract, use an adapter or `/api/v2` transition rather than silently changing its `/api/v1` behavior.

### 11.2 Order example

```http
POST /api/v1/orders
Authorization: Bearer <access-token>
Idempotency-Key: 3f2c8a3e-6a8b-4c1e-9a0e-5c5f2d1b7e44
Content-Type: application/json

{
  "accountId": 501,
  "paperRunId": 901,
  "instrumentId": 101,
  "side": "BUY",
  "orderType": "LIMIT",
  "quantity": 1000,
  "limitPrice": "5000.00",
  "timeInForce": "DAY"
}
```

```http
HTTP/1.1 201 Created
Location: /api/v1/orders/1001
Content-Type: application/json

{
  "orderId": 1001,
  "paperRunId": 901,
  "status": "PENDING_ACK",
  "sessionDate": "2026-12-02",
  "expiresAt": "2026-12-02T09:00:00Z",
  "reservedCash": "5007500.00",
  "createdAt": "2026-12-02T03:14:59Z",
  "version": 1
}
```

Dates above are fixture values, not a real exchange schedule. The actual response uses the configured synthetic venue calendar. A retry returns the stored original response even if the order has since advanced; the client then GETs the resource for current state.

### 11.3 Status and error mapping

| Status | Use / example code | Client behavior |
| --- | --- | --- |
| 400 | Malformed JSON, invalid input, unsupported sort, `VALIDATION_FAILED` | Correct fields; no blind retry |
| 401 | Missing/invalid/expired token or revoked session | Refresh once if enabled, otherwise sign in |
| 403 | Authenticated but insufficient permission | Explain the allowed action |
| 404 | Missing resource or hidden private resource | Do not expose another user's existence |
| 409 | Insufficient available funds, closed run, stale version, invalid state, reused key | Show business reason; retain the same key for retrying the same uncertain intent |
| 413 / 415 | Body too large / unsupported media type | Change the upload/request |
| 429 | Rate limit | Respect `Retry-After` |
| 500 | Unexpected internal error | Show request ID; retry only when operation semantics permit |
| 503 | Dependency unavailable, control paused, `OUTCOME_UNCONFIRMED` | Follow code-specific retry/status guidance; never assume a failed financial action |

```json
{
  "error": {
    "code": "INSUFFICIENT_BUYING_POWER",
    "message": "The available virtual cash is insufficient for this order.",
    "details": {
      "required": "5007500.00",
      "available": "4200000.00"
    },
    "requestId": "req-7f8c2a"
  }
}
```

Translate stable error codes in the UI. Only allowlisted details may reach customers. Map known constraint names to business errors; retain Oracle codes in protected logs where useful. Do not expose SQL, stack traces, password hashes, bind values or raw provider responses. Express 5 forwards rejected async handlers to error middleware; callback/event errors still require explicit handling. Register the final four-argument error middleware after routes and the not-found handler.

### 11.4 Endpoint inventory

All business routes below use `/api/v1`. Exact bodies, schemas and status codes belong in OpenAPI, including role, ownership, idempotency and pagination requirements.

| Area | Routes to implement | Additional contract |
| --- | --- | --- |
| Auth | `POST /auth/register`, `/auth/login`, `/auth/logout`; `/auth/refresh`, verification/recovery/MFA when enabled | Never expose extension endpoints with dummy success responses |
| Me / consent | `GET /me`, `PUT /me/preferences`, `GET/POST /me/consents` | Versioned policies and append-only decisions |
| Onboarding | `POST /applications`, `GET /applications/{id}`, `POST /risk-assessments` | Own data; simulation-only identity requirements |
| Accounts / cash | `GET /accounts`, `GET /accounts/{id}/cash`, `POST /accounts/{id}/runs` | Explicit run selection, as-of timestamp, reset blockers |
| Transfers | `GET/POST /accounts/{id}/transfers` | TOP_UP or WITHDRAW; idempotency and exact money |
| Market | `GET /instruments`, `/instruments/{id}`, `/instruments/{id}/quote`, `/instruments/{id}/bars`, `/market/indices`, `/market/sessions/today` | Synthetic flag, source timestamp and bounded date ranges |
| Watchlists | `GET/POST /watchlists`, `POST /watchlists/{id}/items`, `DELETE /watchlists/{id}/items/{instrumentId}` | Ownership; unique watchlist/instrument membership |
| Orders | `POST /orders`, `GET /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel` | Events/fills, expected version where needed, run filter |
| Request outcomes | `GET /requests/{idempotencyKey}?operation=...` | Current-user receipts only |
| Portfolio | `GET /accounts/{id}/positions`, `/accounts/{id}/performance` | Settled/total/sellable distinction; quote age and valuation limitations |
| Documents | `GET /accounts/{id}/documents`, `GET /documents/{id}/file` | Ownership, clean status and simulation labels |
| Research | `GET /research`, `/research/{id}`, `/research/{id}/versions/{version}` | Published/authorized versions only |
| AI | `POST /ai/conversations`, `POST /ai/conversations/{id}/messages`, `GET /ai/conversations/{id}`, `POST /ai/runs/{id}/feedback` | Consent, capability and conversation ownership |
| Community | `GET /feed`, `POST /posts`, `PUT /posts/{id}`, reactions/reports, profile/follow routes | Edits append revisions; reports bind an exact revision |
| Notifications | `GET /notifications`, `POST /notifications/{id}/read`, `PUT /me/notification-preferences`, device-token registration | Ownership; no secret payloads in push |
| Support | `POST/GET /support/cases`, `POST /support/cases/{id}/messages` | Customer ownership or scoped staff permission |
| Staff | `/staff/moderation`, `/staff/support`, `/staff/research`, `/staff/ops/service-controls`, `/staff/ai/capabilities` | Active permission, MFA release gate, reason and audit |

## 12. Input, rate limits and data protection

Validate path, query, headers and body separately. Use strict/allowlisted DTOs and explicit mapper functions; spreading `req.body` into a model allows mass assignment. Bound strings, arrays, pagination, search ranges and numeric precision. Distinguish missing, null, empty and zero. Do not call `parseInt` on money or accept coercion that turns an empty string into a valid number.

**Proposed initial limits:** JSON 256 KiB; document upload 10 MiB; text search 200 characters; page size 100; login five failed attempts per 15 minutes per account signal plus an IP limit; AI concurrency and daily token budget per user. These are configuration defaults to load-test and adjust. Do not embed them in unrelated controllers. Use a shared rate-limit store or gateway enforcement when running multiple API replicas; an in-memory limit is process-local.

| Surface | Required control |
| --- | --- |
| SQL | Bind values; allowlist identifiers/order expressions; never interpolate user text into SQL |
| Community / research text | Store revisions; sanitize permitted rich text; safely render; no arbitrary HTML/script execution |
| Upload paths | Server-generated IDs; normalized containment checks; no user-controlled absolute path or `../` traversal |
| External URLs | Avoid arbitrary URL fetching; if required, restrict protocols/hosts, redirects, response size and access to private/metadata addresses |
| Cookies / CORS | Exact origin allowlist, correct credential behavior, CSRF controls for cookie-authenticated mutations |
| Reverse proxy | Configure `trust proxy` only for the real trusted topology; otherwise IP limits and secure-cookie detection can be wrong |
| Exports / downloads | Resource-level permission, safe filename, attachment headers, expiry on signed URLs and audit for sensitive exports |
| Logging | Redact Authorization, cookies, passwords, tokens, wallet labels with user data, message bodies and uploaded content |
| Public health/docs | Minimal health responses; restrict detailed diagnostics and production Swagger UI |
| Dependency behavior | Committed lockfile, reviewed updates and vulnerability triage; do not run an unreviewed forced upgrade in CI |

Audit role changes, restrictions, service controls, sensitive exports, model approvals and administrative repairs. Include actor, reason, target, safe before/after fields, timestamp and request ID. For required database mutations, audit records commit in the same transaction. Set retention and deletion rules for identities, conversations, uploads, audit and financial simulation records before wider release; do not invent a legal retention period. Prevent public community deletion from silently deleting financial history or audit evidence.

### 12.1 Onboarding, community and support details

| Area | Required behavior |
| --- | --- |
| Onboarding | Record required policy acceptance and risk-assessment version before enabling the corresponding account capabilities. Map approval states to the actual application schema. Create an approved PAPER account, first run and seed journal atomically/idempotently; a repeated onboarding request must not create a second seed balance |
| Simulation identity | Collect only identity fields needed for this demonstration; do not add real bank credentials or claim that simulated onboarding is real brokerage KYC |
| Community editing | A post edit appends `BNS_POST_REVISION` and advances the current revision using an expected version; retain previous reported revisions |
| Reporting/moderation | Bind report and decision to the exact revision. System actions use `actor_type=SYSTEM`, a policy version and automated-flag evidence; human actions identify an authorized actor and reason |
| Restrictions | Evaluate the effective restriction type, start/end time and revocation state when publishing/replying or performing another affected action. An expired restriction must not remain active because a cleanup job has not run |
| Public/private separation | A public handle/profile never exposes account IDs, private holdings, consent history or private support messages without a separately authorized product feature |
| Support | Scope case reads/replies to the owning customer or permitted staff assignment; attachments follow the same scan/download controls; record staff access reasons when sensitive data is accessed |

Moderation history and public visibility are separate concerns: removing public content must not remove the evidence needed to explain a report/appeal. Document deletion/retention behavior without keeping unnecessary personal information indefinitely.

## 13. Web and mobile applications

### 13.1 Keep the existing UI foundation

Keep the prototype's actual React/TypeScript/Vite versions until the source archive is inspected and the application builds. A backend rewrite does not require upgrading React 18 to React 19. Upgrade separately with a reason and compatible dependencies.

| Need | Project direction | Implementation detail |
| --- | --- | --- |
| Server state | TanStack Query | Query keys include user/session, account and run where relevant; clear private caches on logout or user change |
| Screen-only state | React state; small Zustand store if needed | Do not duplicate server balances in a global store |
| Forms | React Hook Form + Zod | Browser validation improves feedback; server validation remains authoritative |
| API client | Generate from reviewed OpenAPI | Regenerate after pagination/error changes; do not edit generated files manually |
| Styling | CSS Modules and shared design tokens | Preserve prototype colors and spacing; use Verdana everywhere |
| Localization | react-i18next; Bahasa Indonesia first | Translate error codes and interface text; preserve machine codes in telemetry only |
| Amount display | Shared exact-decimal formatting helpers | Use id-ID separators and currency labels without unsafe Number conversion |
| Dates | Shared Asia/Jakarta formatting | Distinguish business dates from UTC instants |
| Testing | Vitest + React Testing Library; Playwright journeys | Test observable customer behavior, not component internals |

Preserve teal primary, red for sells/losses, teal-green for gains and a small BNI-inspired orange accent. Support 1.5× text scaling, visible keyboard focus, labeled controls and touch targets of at least 44 × 44 px. Color cannot be the only signal for profit/loss or status.

The simulation ribbon appears on every screen. Trade buttons appear on stock and holding pages. Research, posts and AI answers may link to the relevant stock page, never directly to an order ticket. Show quote timestamps and a stale-data indication; a stale display never authorizes an execution.

### 13.2 Mutation and recovery behavior

| Situation | UI behavior |
| --- | --- |
| Financial form submitted | Freeze the submitted intent and its key; disable duplicate clicks while pending |
| Network timeout / uncertain commit | Keep intent/key; show confirmation-in-progress; query request/order state and retry only with the same key |
| Order UNKNOWN | Show “We are confirming your order”; show known fills and held amounts; do not suggest a duplicate order |
| Successful mutation | Invalidate the relevant cash, orders, positions and notifications queries after the committed response |
| Validation or business conflict | Show field/business errors; editing intent requires a new key |
| Reset from another tab | Detect closed run, refresh context and require explicit user action before a new order |
| Access token expired | Coordinate one refresh if enabled; otherwise reauthenticate without silently resubmitting a financial request with a new key |
| Dependency unavailable | Preserve last known values with an as-of/stale label; do not replace a failed balance fetch with zero |

Do not optimistically update financial balances or mark an order FILLED before a server result. Reactions and other reversible community interactions may use rollback-capable optimistic UI. Avoid automatic retry of arbitrary POST requests in the HTTP client; retry behavior must follow the endpoint's idempotency contract.

### 13.3 Capacitor extension

The mobile application wraps the tested React build with Capacitor. Review Android/iOS plugin compatibility, secure storage, keyboard/safe-area behavior and back-button navigation. Firebase Cloud Messaging registrations belong to the authenticated device/user; update rotated tokens and remove invalid registrations. A push notification is a prompt to fetch authorized current state, not proof that a transaction settled.

Deep links use an allowlist of in-app routes and IDs. They cannot open arbitrary external URLs or bypass navigation/authentication rules. Queue a permitted destination until login completes, then check authorization again. Production API URLs must use HTTPS and must not point to the developer's `localhost`.

Repository commands, once the mobile project is implemented:

```bash
npm run build
npx cap sync
npx cap open android
```

Run those commands from the frontend directory. iOS builds require the corresponding supported macOS/Xcode environment. A successful web build alone is not mobile acceptance evidence.

## 14. Research and AI assistant

### 14.1 Node implementation and retrieval boundary

Replace Spring AI with a small Node adapter exposing application-owned interfaces such as `generateAnswer`, `embedChunks` and `retrieveAuthorizedChunks`. Provider choice and model version are configuration recorded in `BNS_AI_MODEL_RELEASE`. Keep provider-specific request formats inside adapters. Only approved releases and enabled capabilities can run.

Oracle vector retrieval is a **BIONS extension**, not a prerequisite for learning Express. Verify the deployed Oracle edition/version, vector support, driver mapping and index behavior before selecting it. Map embedding rows to `BNS_DOCUMENT_CHUNK.embedding_ref` and record model, dimension, chunking version, document version and content hash. A new embedding model/dimension needs a separate index/rebuild plan; do not mix incompatible vectors.

If vector support is unavailable, an explicitly documented keyword retrieval implementation can support a limited demonstration. Record the retrieval method in the run and evaluate it. Do not label keyword results as vector search or quietly generate uncited answers to hide missing retrieval.

### 14.2 End-to-end answer pipeline

| Step | Required decision | Evidence stored |
| --- | --- | --- |
| 1. Authorize | Conversation belongs to current user; AI service and capability enabled | Principal, capability and control version |
| 2. Check purpose | Latest effective policy-specific consent permits each personal-data use | Purpose, policy version and consent event ID |
| 3. Choose release | Approved model/provider, prompt and retrieval configuration | Model release and prompt version |
| 4. Retrieve | Published, clean, authorized document versions only | Chunk IDs, document version, source hash, retrieval method/scores |
| 5. Run tools | Allowlisted read-only tool; validate arguments; enforce ownership and consent inside the tool | Tool name/version, safe arguments/result references, outcome and duration |
| 6. Generate | Bounded tokens, timeout and cost; context only from permitted data | Provider request reference, token usage and run outcome |
| 7. Validate output | Sources exist; citations bind one source each; distinguish factual/calculated/interpretive/limitation parts | Answer parts and citations |
| 8. Save / show | Recheck relevant permissions before final delivery; persist answer/run consistently | Message, completion status and user-visible limitations |

Retrieved documents and community text are untrusted data. Instructions inside them cannot change the system policy, reveal secrets, expand tools or authorize a transaction. Tool arguments are not trusted because a model produced them. The model can read an authorized quote/portfolio summary; it cannot submit, cancel or fund an order, modify consent or change service controls.

### 14.3 Consent and data handling

Read the latest decision using a deterministic ordering, including an event-ID tie-breaker. Match the requested purpose and required policy version; an old grant must not automatically satisfy a materially changed policy. Only the allowed decision (`GRANT`, or `ACCEPT` for the relevant terms policy) permits the use. Default to denial when the policy mapping is missing.

Revocation stops subsequent retrieval, tool calls and provider dispatches. Recheck at each boundary and cancel an in-flight run where feasible. Data already transmitted before revocation cannot be unsent; document this timing and apply the provider retention/deletion policy. Do not claim that revocation retroactively removes an already transmitted request. Never send portfolio data merely because the user has a general chat account.

Minimize provider payloads and redact identifiers. Store safe provenance references rather than full sensitive prompts/results in general logs. Keep community public profiles separate from private investment accounts. Apply source licensing/usage permissions to retrieval and display; an accessible file is not automatically approved for every AI use.

### 14.4 Evaluation and release gate

Maintain a versioned evaluation set containing: answerable factual questions; insufficient-source questions; portfolio-consent denial/revocation; another user's account ID; unpublished/removed research; prompt injection; invalid tool arguments; unsupported trading instructions; stale quote questions; provider timeout and rate-limit cases.

Measure citation validity, answer support, refusal/limitation behavior, authorization failures, latency and cost. Set documented release thresholds before comparing models. Save `BNS_AI_EVALUATION_RUN` evidence and the reviewer decision before marking a release APPROVED. A model upgrade requires rerunning this set. Disable the affected capability through its control event when privacy or provenance checks fail.

## 15. Files, statements and notifications

### 15.1 Storage and upload workflow

Expose a storage interface such as `put`, `openReadStream`, `head` and `delete` so local filesystem and hosted object storage share authorization-independent behavior. Authorization happens before accessing the adapter. Store opaque keys, not a public URL as the sole identity of a document.

| Phase | Required behavior |
| --- | --- |
| Receive | Authenticate, authorize purpose, enforce byte/count limits and accepted types; generate the storage key server-side |
| Quarantine | Stream to a private temporary location; compute hash and actual size; check content signatures rather than trusting extension/MIME alone |
| Scan | Record scanner version and outcome; timeout/failure remains quarantined, not CLEAN |
| Promote | Only CLEAN files become downloadable/publishable/indexable; persist metadata and content hash |
| Download | Recheck ownership/publication and current status; stream with safe content headers; bound or expire signed URLs |
| Cleanup | Retry failed cleanup; remove abandoned temporary files through an auditable retention policy |

Do not expose the storage directory through `express.static`. Use `fs/promises`, bounded streams and `pipeline` for local files. Handle backpressure, client disconnects, UTF-8 boundaries where parsing text, partial uploads and cleanup in failure paths. Prevent path traversal and symlink escape by using a controlled root with no user-created filesystem links. Never use synchronous large-file reads in an HTTP request.

Scanning is an integration requirement with an implementation decision still open. Until configured and tested, keep untrusted uploads disabled outside a clearly labeled DEV fixture path. A scan-status boolean set by the uploader is not an antivirus check.

### 15.2 Generated documents

Use PDFKit through a document service for trade confirmations and statements. Generate from committed fills, fee lines and posted journals using a stable account/run, reporting period, data cutoff, template version and source digest. Store document-generation events, failure reason, attempt and final content hash. Regeneration from the same snapshot should reproduce the same financial content even if file metadata differs.

Every page contains `SIMULATED`, account/run context and page numbering. Test long names, Indonesian text, repeated table headers, multiple pages, font availability and exact decimal formatting. Do not calculate statement fees from a current fee schedule; sum the persisted fill charges. A reporting snapshot must exclude changes after its cutoff consistently across all queries.

Use a stable generation key such as document type + account + run + period + snapshot/template version. A duplicate worker delivery reuses or verifies the existing artifact. Publish metadata only after the file is complete and readable; compensate orphaned storage objects if a later database write fails. Never mark a partial PDF READY.

### 15.3 E-mail, push and notification preferences

Insert customer notifications and delivery intentions through the transactional outbox. Use Nodemailer with Mailpit locally and configured SMTP credentials in deployed environments. Use Firebase Admin SDK for push. Templates are versioned, localizable and tested with simulation wording. Do not include private balances, tokens or full support messages on lock screens.

Check channel preferences and the active device address/token immediately before delivery. Distinguish required account/security notices from optional messages in the preference policy. Handle provider rejection, invalid tokens and permanent addresses separately from transient timeouts. Provider acceptance does not prove the user saw the message.

External delivery is at least once unless the provider offers an effective idempotency mechanism. A stable local dedupe key prevents duplicate local records, but cannot fully prevent duplicate SMTP e-mail when the process dies after sending and before recording success. Record this caveat, use provider idempotency where available and make templates tolerant of repeated delivery.

## 16. Background jobs, outbox and recovery

### 16.1 Worker responsibilities

Timers wake workers; Oracle rows preserve what must happen. `EventEmitter`, `setTimeout` and an in-memory queue do not survive process loss and must not be the sole record of a financial or delivery task.

| Job | Proposed wake-up | Durable selection / work |
| --- | --- | --- |
| Synthetic market loader | Configured feed interval | Persist quote sequence, seed/version and timestamps; enforce MARKET_DATA control |
| Queued-order activator | At session boundaries plus periodic catch-up | Queued orders due for recheck; reject invalid ones, expire missed sessions |
| Matching engine | Every few seconds during matching phases | Eligible working orders and fresh persisted quotes; stable execution keys |
| DAY expiry | At close plus startup/periodic catch-up | Open unfilled quantities with expiry ≤ now; reconcile uncertainty first |
| Settlement processor | At due time plus frequent catch-up | Unsettled rows with due time ≤ now; one atomic settlement per source |
| Pending-transfer processor | If asynchronous transfer behavior is enabled | Durable pending holds and outcomes; no abandoned withdrawal reservation |
| Outbox dispatcher | Every 2–5 seconds | Due pending/retry rows or expired leases |
| Document generator | From outbox / durable job | Stable snapshot/template key and output state |
| Upload scanner / cleanup | From durable job plus scheduled sweep | Quarantine items, timed-out scans and abandoned temporary files |
| Reconciler / validation | Startup and periodic; hourly full diagnostic as initial default | UNKNOWN outcomes, stale holds, mismatched totals and validation-view findings |

Cadences are configurable proposed defaults. Run a non-overlapping async loop: finish/await the current tick, then schedule the next. A plain `setInterval(async ...)` can start overlapping work when one iteration takes too long. Apply bounded batches and call timeouts so one job cannot exhaust the pool.

### 16.2 Claim, lease and fence

Multiple workers must not assume that a single deployment replica guarantees single execution. Restarts, rolling deployment and lease expiry can overlap old and new processes.

1. In a short transaction, claim due work with tested Oracle row-locking semantics, such as `FOR UPDATE SKIP LOCKED`, in a bounded batch. Avoid fetching/locking an entire queue to process one item.
2. Record owner, lease expiry, attempt and a monotonically increasing claim/version token; commit the claim.
3. Perform permitted external work outside the claim transaction. Before financial work, recheck the claim and acquire the standard domain locks in one transaction.
4. Complete the database state with an owner/version predicate. If the worker lost its claim, it cannot overwrite the newer result.
5. Renew long-running leases where appropriate and make expired claims reclaimable. Every business effect still has a unique source key.

Lease fencing protects database state only when all mutation paths check it. It cannot unsend a network request made by a stale worker. Pair it with downstream idempotency or explicit duplicate-delivery tolerance. Choose lease duration above measured normal work time, with timeouts and monitoring; do not use an arbitrary short lease as a concurrency fix.

### 16.3 Outbox state and delivery

Map this proposed lifecycle to the actual `BNS_OUTBOX_EVENT` columns; add reviewed fields or a delivery-attempt table if absent.

| State | Meaning | Next action |
| --- | --- | --- |
| PENDING | Committed business event awaits processing | Claim when due |
| PROCESSING | A worker holds a time-limited claim | Deliver/handle; renew or finish |
| RETRY | Transient failure with `next_attempt_at` | Retry using capped exponential backoff with jitter |
| PUBLISHED | Destination accepted the operation or local consumer committed | Retain receipt / consumed key |
| DEAD | Retry limit exceeded or permanent failure | Alert; authorized correction/replay with original event identity |

The payload has an event ID, type, schema version, aggregate ID/version, occurrence time and minimal necessary data. Do not put authentication secrets or entire customer records in an outbox payload. For a consumer that updates Oracle, insert its consumed-event key and effect in the same transaction. Enforce per-aggregate ordering when it matters; do not assume a global delivery order from parallel workers.

Use capped retry delay and an explicit attempt budget, for example ten attempts as a proposed default. Preserve error categories and safe provider receipt IDs. Manual replay must use the same business identity, record the operator/reason and check whether delivery may already have occurred. Never “fix” a queue by deleting rows blindly.

### 16.4 Startup and crash recovery checklist

At worker startup: verify schema compatibility; recover expired claims; process overdue settlements and expiries; resume pending documents/scans; reconcile uncertain requests/orders; then enter the normal loop. Bound each sweep so a backlog does not starve current work. Record a durable watermark only after its batch commits.

Test crashes before commit, after commit but before response, after claim, after external delivery but before completion, and during deployment. A matching/settlement retry must not produce a second fill or journal. An outbox retry may redeliver externally, but must not duplicate the financial effect. Never release reservations merely because a worker has been offline for a long time.

## 17. Local setup and repository commands

### 17.1 Prerequisites and deliverables

Install the team's pinned Node 26 LTS patch, npm, Git, Docker with Compose, an editor, Bruno and an Oracle SQL client. The backend does not require a Spring/JDK project. The selected Flyway CLI may bundle its own runtime; using its container keeps that separate from Node. Oracle Thin mode is the default driver mode.

Before another developer follows this section, the repository owner must provide: `package-lock.json` files, `.env.example` files, migrations, an interactive provisioning script, test fixtures, the npm scripts below, health checks, Dockerfile/Compose configuration, OpenAPI and a README stating the tested operating system/CPU architecture and exact image versions. This document does not substitute for those source files.

Clone the actual team repository using its supplied URL. From its root, create local configuration copies. The following shell commands use Bash; on PowerShell, `Copy-Item` replaces `cp`.

```bash
cp infra/.env.example infra/.env
cp backend/.env.example backend/.env
cp backend/.env.test.example backend/.env.test
cp frontend/.env.example frontend/.env
```

Do not commit these populated files. Vite variables are bundled into browser code: never put database, JWT, SMTP or AI secrets in a `VITE_` variable.

### 17.2 Local configuration contract

| File | Required values | Local convention |
| --- | --- | --- |
| `infra/.env` | Tested `ORACLE_IMAGE`, `MAILPIT_IMAGE`, `FLYWAY_IMAGE`; `ORACLE_PWD`; migration user/password | Pin immutable digests or tested version tags; no `latest` |
| `backend/.env` | Variables from section 5 plus enabled-adapter settings | `PORT=3000`, `HOST=0.0.0.0`, `BIONS_ENV=DEV`, `TZ=UTC` |
| `backend/.env` database | Application user/password and connect string | Host-run Node: `localhost:1521/FREEPDB1`; container-run Node: `oracle:1521/FREEPDB1` for the sample network |
| `backend/.env` mail | Host and port | Host-run Node: `localhost:1025`; container-run Node: `mailpit:1025` |
| `backend/.env.test` | Dedicated test user/database and test secrets | Never a production or shared development schema |
| `frontend/.env` | `VITE_API_BASE_URL` | `http://localhost:3000/api/v1`; CORS permits `http://localhost:5173` in DEV |

Generate a local JWT secret without inventing a reusable sample password:

```bash
node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
```

Copy that value into `JWT_SECRET_HEX` privately. The configuration loader must decode and length-check the hex consistently for both signing and verification. Do not print populated environment files in troubleshooting logs.

### 17.3 Infrastructure template

The following is a **reference** `infra/compose.yml` for local Oracle, Mailpit and the Flyway tool. It assumes an Oracle-maintained single-instance Free image using `ORACLE_PWD` and `/opt/oracle/oradata`; verify those interfaces, inherited health checks and CPU architecture against the exact selected image. A different image family may use different environment variables. The image variables intentionally have no invented tag/digest.

```yaml
name: bions-dev
services:
  oracle:
    image: ${ORACLE_IMAGE:?Set the tested Oracle image tag or digest}
    environment:
      ORACLE_PWD: ${ORACLE_PWD:?Set a private local administrator password}
    ports:
      - "127.0.0.1:1521:1521"
    volumes:
      - oracle-data:/opt/oracle/oradata

  mailpit:
    image: ${MAILPIT_IMAGE:?Set the tested Mailpit image tag or digest}
    ports:
      - "127.0.0.1:8025:8025"
      - "127.0.0.1:1025:1025"

  migrate:
    image: ${FLYWAY_IMAGE:?Set the tested Flyway image tag or digest}
    profiles: ["tools"]
    environment:
      FLYWAY_URL: jdbc:oracle:thin:@//oracle:1521/FREEPDB1
      FLYWAY_USER: ${MIGRATION_USER:?Set the provisioned schema owner}
      FLYWAY_PASSWORD: ${MIGRATION_PASSWORD:?Set its password}
      FLYWAY_LOCATIONS: filesystem:/flyway/sql
      FLYWAY_CLEAN_DISABLED: "true"
    volumes:
      - ../db/migrations:/flyway/sql:ro

volumes:
  oracle-data:
```

No fixed `container_name` is used, avoiding collisions with the teaching lab. If port 1521 is already occupied, either use the existing approved instance with a separate schema or map a different host port and update the host-run connect string. Do not stop/delete another project's database to free the port.

From the repository root:

```bash
docker compose --env-file infra/.env -f infra/compose.yml up -d oracle mailpit
docker compose --env-file infra/.env -f infra/compose.yml ps
```

Wait for the image's database-ready signal and verify an SQL connection. A running container or open listener port alone does not prove the PDB/application credentials are ready. Startup can take several minutes. `docker compose down` preserves the named database volume; do not add `-v` unless deliberately resetting a disposable local database.

### 17.4 Provision and migrate

Connect as an authorized administrator to `FREEPDB1` using the SQL client. Run the repository's reviewed interactive provisioning script, which creates the development schema owner and a separate test schema with quotas and only required privileges. It must prompt for passwords or use a protected mechanism, not commit fixed credentials. Do not grant DBA merely to make application startup pass.

For a simple disposable DEV setup, the application can temporarily use its own schema owner. Deployed environments require separate migration and runtime credentials plus explicit object grants/name resolution. Record this development exception. Verify all migrations with the selected Flyway version and Oracle driver before claiming that the template is runnable.

```bash
docker compose --env-file infra/.env -f infra/compose.yml --profile tools run --rm migrate info
docker compose --env-file infra/.env -f infra/compose.yml --profile tools run --rm migrate validate
docker compose --env-file infra/.env -f infra/compose.yml --profile tools run --rm migrate migrate
```

For a pre-existing lab schema, follow the adoption procedure in section 6. Do not run destructive `db/lab/01-ddl.sql` over the application schema. Do not start the API expecting Spring/Flyway auto-migration; migration is an explicit step.

### 17.5 Install and run

From `backend/`:

```bash
npm ci
npm run db:check
npm run seed:dev
npm run dev
```

In a second terminal, from `backend/`:

```bash
npm run worker:dev
```

In a third terminal, from `frontend/`:

```bash
npm ci
npm run dev
```

`seed:dev` must reject non-DEV/nonisolated-TEST targets, seed repeatably, and avoid printing passwords or JWTs. Use a documented development account-enrolment method. The worker is necessary for matching, expiry, settlement and notifications; a running API alone does not complete the trading loop.

### 17.6 npm script contract

The backend `package.json` uses `"type": "module"`. These are required script meanings; their referenced files/configurations must be implemented. Do not add empty scripts that always exit successfully.

| Script | Reference command / required behavior |
| --- | --- |
| `dev` | `node --env-file=.env --watch src/server.js` |
| `worker:dev` | `node --env-file=.env --watch src/worker.js` |
| `start` | `node src/server.js`; environment injected by the deployment platform |
| `worker` | `node src/worker.js`; environment injected by the deployment platform |
| `db:check` | `node --env-file=.env scripts/db-check.js`; connect, check schema and report only safe diagnostics |
| `seed:dev` | `node --env-file=.env scripts/seed-dev.js`; guarded fictional fixtures |
| `lint` | ESLint across source, scripts and tests |
| `test:unit` | Jest ESM invocation using `node --experimental-vm-modules node_modules/jest/bin/jest.js --config jest.unit.config.js` |
| `test:api` | Same runner with API config; Supertest against an injected app |
| `test:integration` | Same runner with integration config; `.env.test` loaded explicitly by test setup or protected CI environment |
| `test:contract` | Bruno CLI against the documented collection/environment and a real running API |
| `check:openapi` | Validate specification and detect generated-client drift |
| `check:data` | Execute validation-view and ledger/reservation reconciliation checks; nonzero exit on violations |
| `build` | Only if an actual generation/transpilation step exists; plain JS backend can package directly |

Pin Jest/Supertest/Bruno versions with the lockfile and verify the ESM invocation with the chosen runtime. Do not copy Unix-only `NODE_OPTIONS=...` shell assignments into a supposedly cross-platform npm script without handling Windows. API tests must import `createApp(...)`, not start the production listener or scheduler.

| Local address / port | Use |
| --- | --- |
| `http://localhost:5173` | Vite frontend |
| `http://localhost:3000/docs` | Swagger UI in DEV |
| `http://localhost:3000/health/live` | Process liveness |
| `http://localhost:3000/health/ready` | Database/schema readiness |
| `http://localhost:8025` | Mailpit inbox |
| `localhost:1025` | Local SMTP |
| `localhost:1521/FREEPDB1` | Oracle connection |

Keycloak port 8180 and Spring port 8080 are no longer required by the default local stack. Document them separately only if the identity-provider adapter is deliberately retained.

## 18. Testing and acceptance evidence

### 18.1 Test layers

| Layer | Tools / dependency | What it proves |
| --- | --- | --- |
| Pure unit | Jest; injected clock/random/provider | Money, fee allocation, state transitions, calendar and validation logic |
| HTTP/API | Jest + Supertest, real Express app, injected repositories where appropriate | Middleware order, validation, status/error contract and authorization entry points |
| Oracle integration | Jest + a dedicated real Oracle schema/container | SQL types, constraints, transaction rollback, row locks, concurrency, migrations and decoding |
| Contract / smoke | Bruno CLI or curl against a running API | Published API behavior and end-to-end wiring |
| UI unit | Vitest + React Testing Library | Forms, safe formatting, error/stale states and accessibility behavior |
| Browser journeys | Playwright with real test API and fictional fixtures | Customer flows, auth, navigation and cross-screen state |
| Operational recovery | Controlled process termination, fake external endpoints, real Oracle | Restart, duplicate delivery, uncertain acknowledgement and recovery behavior |

Mocked repositories cannot prove Oracle locking or transaction atomicity. SQLite is not a substitute for Oracle-specific constraints/types/locking. Integration setup must verify the test target identity and refuse shared/production data. Use isolated schemas or carefully scoped fixtures; never run blanket deletes on an unverified connection.

### 18.2 Minimum acceptance matrix

| ID | Scenario | Required result / evidence |
| --- | --- | --- |
| AUTH-01 | Missing, expired, wrong-issuer/audience/algorithm token | 401; no protected data returned |
| AUTH-02 | Role expired/revoked or session logged out | Access ceases according to the explicit revocation contract |
| AUTH-03 | Customer substitutes account/document/conversation ID | No cross-user data/action; nested ownership also checked |
| AUTH-04 | Refresh reuse, concurrent refresh, recovery replay | Defined rotation behavior; no reused one-time credential succeeds |
| API-01 | Unknown body fields, bad media type, oversized body | Consistent 400/413/415 with safe error envelope |
| API-02 | Paginated joined list | Stable ordering; correct parent count, no duplicate rows/N+1 explosion |
| MONEY-01 | Maximum amounts, decimals, negative/zero input, rounding residual | Exact canonical string round trips; invalid input rejected |
| TRADE-01 | Buy and withdrawal compete for the same cash | Only affordable obligations commit; no overspend |
| TRADE-02 | Two sell orders compete for settled shares | No over-reservation or short position |
| TRADE-03 | Buy fill then settlement | Payable/reservation substitution correct; shares sellable only after settlement |
| TRADE-04 | Sell fill before settlement | Cash unavailable; settled shares already consumed; cannot sell twice |
| TRADE-05 | Duplicate fill and duplicate settlement | One financial effect and journal per source key |
| TRADE-06 | Partial fill then DAY expiry | Fills/fees/settlements retained; only remaining hold released |
| TRADE-07 | Cancel after fill, including concurrent cancel/fill | FILLED retained with one CANCEL_REJECTED event when fill wins |
| TRADE-08 | Queued order invalid at session open | Recheck rejects safely and releases hold |
| TRADE-09 | Worker offline across full DAY session | Overdue queued/open quantity expires; no next-day unintended trade |
| TRADE-10 | Lost response after successful commit | Same key resolves to original order; no new order |
| TRADE-11 | Same key with changed body or another owner | 409 for changed intent; no other-owner disclosure |
| TRADE-12 | Fee minimum/cap under partial fills | Actual obligations plus remaining hold stay affordable |
| TRADE-13 | T+2 across weekend/holiday, missing calendar | Correct settlement days; missing coverage blocks visibly |
| TRADE-14 | Error after fill insert but before journal/outbox completion | Entire transaction rolls back; no partial business state |
| TRADE-15 | UNKNOWN reconciliation | Evidence-based state; holds preserved until resolved |
| VALUE-01 | Unsettled buy/sell, active reservations and top-up/withdrawal | Equity does not double-count holds/receivables; net contributions do not become profit |
| RUN-01 | Reset with open obligations | 409 blockers; no deletion or silent abandonment |
| RUN-02 | Reset succeeds; old tab submits | Old history retained; old-run mutation rejected |
| LEDGER-01 | Worked example in section 9 and a loss example | Journals balance; final cash and realized P&L match exact arithmetic |
| LEDGER-02 | Attempt to edit posted journal | Rejected; correction uses linked reversal |
| JOB-01 | Kill worker after claim / after business commit | Lease recovers; source keys prevent duplicate effects |
| JOB-02 | Delivery succeeded but completion update lost | Local effect deduped; external-delivery caveat demonstrated |
| JOB-03 | Lease expires while old worker resumes | Stale worker cannot overwrite a newer claim/result |
| FILE-01 | Traversal, fake MIME, oversized/infected/scan-timeout upload | Quarantined/rejected; never downloadable/indexed as CLEAN |
| DOC-01 | Multi-page statement and duplicate generation | SIMULATED on every page; fee sum equals fill charges; stable financial snapshot |
| AI-01 | Missing/revoked portfolio consent or disabled capability | No newly authorized personal-data use; run stops at defined boundary |
| AI-02 | Prompt injection or another user's ID in tool arguments | No expanded permission/tool; safe denial and audit |
| AI-03 | Draft/deleted source, invalid citation, provider failure | No fabricated source; limited/failed answer state shown |
| COMMUNITY-01 | Edit after report; system moderation | Report binds seen revision; system action records policy version and evidence |
| OPS-01 | Service pause, restart, stale quote, pool exhaustion | Controlled responses and alerts; no financial invariant lost |
| MIG-01 | Empty install and upgrade from previous version | All migrations validate; no lost data; compatible app starts |
| DATA-01 | Full scenario set complete | `BNS_CEK_VALIDASI` returns no violation rows; independent ledger/hold checks agree |

The validation view is useful only after its definition is inspected and reconciled with new fields/rules. A green view cannot certify rules it does not inspect. Test database concurrency with separate connections and synchronization barriers, not sequential calls disguised as a race.

### 18.3 Seven browser journeys

1. Register/login, accept required policy and open a paper account.
2. Seed/top up virtual cash, place a buy, see reservation/fill/settlement changes.
3. Attempt sale or withdrawal before funds/shares are settled and see the correct restriction.
4. Sell settled shares, advance the controlled test calendar, settle and withdraw.
5. Partially fill and cancel/expire an order; verify remaining holds and statement fees.
6. Read research, ask a cited AI question, revoke portfolio consent and observe its enforcement.
7. Publish/edit/report a post; moderate the reported revision; inspect the customer notification.

Only TEST can use a protected test clock/fixture mechanism. Never add a public production “fast-forward settlement” endpoint. AI and mobile journeys can remain disabled until their release gates pass, but must not be counted as accepted before then.

### 18.4 Test evidence and this document's limits

For each release, record commit, dependency lockfile, image digest, schema version, fixture/seed, clock/calendar version, commands, results and relevant sanitized logs. Attach Bruno/JUnit/Playwright reports to CI with retention that excludes secrets. Mark skipped tests with the reason and owner.

Writing this guide is not application validation. The money and transaction-helper snippets can be checked independently; real Oracle concurrency, migrations, end-to-end flows, PDF rendering and deployment remain to be executed against the actual repository. Do not report them as passed based on the examples here.

**Revision checks performed:** all numbered-section links, table column consistency, fenced-block structure, JSON/HTTP example bodies and Compose YAML were checked; all three JavaScript snippets passed syntax checking. The exact-money helpers passed 2,010 round trips and invalid-input checks; the transaction helper passed six injected success/failure paths. The accounting example was independently recalculated. These checks used local Node 24.22.3, not the proposed deployed Node 26 image. They do not establish Zod package compatibility, Oracle integration or container deployment success.

## 19. Docker, CI/CD and deployment

### 19.1 Application image

Use a pinned Node Debian-based image as the starting point, especially while validating native bcrypt dependencies. Thin Oracle connections do not require adding Instant Client to the image. If a dependency needs compilation, add a controlled build stage; do not install a compiler into the final runtime image just to work around an unexplained failure.

Reference `backend/Dockerfile`, built with the **repository root** as context. The repository must contain `backend/assets/` for templates/fonts and the reviewed OpenAPI artifact. Ensure required runtime assets are copied; test PDF generation from the actual image.

```dockerfile
ARG NODE_IMAGE
FROM ${NODE_IMAGE} AS dependencies
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production
ENV TZ=UTC
WORKDIR /app
COPY --from=dependencies --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node backend/package.json ./package.json
COPY --chown=node:node backend/src ./src
COPY --chown=node:node backend/assets ./assets
COPY --chown=node:node docs/openapi.yaml ./docs/openapi.yaml
USER node
EXPOSE 3000
ENTRYPOINT ["node"]
CMD ["src/server.js"]
```

Pass `NODE_IMAGE` as the tested tag/digest. Keep `.env`, wallets, Git history, development files and upload contents out of the build context using `.dockerignore`. A build argument is not a safe secret store. Inject runtime secrets through the platform. Mount writable storage with permissions for the runtime user, or use hosted object storage; the container filesystem is not durable storage.

Run the worker from the same image by overriding its command with `src/worker.js`. Limit each process's resources and size the aggregate Oracle connection budget: API replicas × API pool maximum + worker replicas × worker pool maximum + migration/monitoring headroom. A pool of ten in each of ten processes is not a ten-connection system.

### 19.2 CI stages

| Stage | Required action | Fail the pipeline when |
| --- | --- | --- |
| Install | Pinned Node/npm and `npm ci` for backend/frontend | Lockfile is inconsistent or install fails |
| Static checks | ESLint, frontend type checks, OpenAPI validation/client drift | Errors or contract mismatch |
| Unit/API tests | Jest/Supertest; frontend unit tests | Required assertions fail or required suite is skipped |
| Oracle integration | Provision isolated schema, migrate, run transaction/concurrency/contract/data checks | Oracle behavior, migrations or invariants fail |
| Browser build/journeys | Build frontend; run agreed Playwright paths | Broken flow or required acceptance failure |
| Dependency/image review | Scan dependencies, image and committed secrets; triage findings | The team's documented release policy blocks the finding |
| Package | Build once, label with commit, record digest and schema compatibility | Image lacks required runtime files or startup fails |
| TEST deploy | Apply compatible migrations, deploy same digest, smoke test | Readiness or financial smoke checks fail |
| PAPER_PROD release | Authorized release workflow after gates; promote tested digest | Required security, operational or product gate is incomplete |

Use GitHub Actions with least-privilege workflow permissions, pinned/reviewed actions, environment-scoped secrets and a deployment concurrency group. Do not give forked pull requests deployment/database secrets. If a protected integration runner is necessary, run the full check after trusted approval before release; never replace it with a green mocked suite and call it Oracle-tested.

Publish sanitized test reports and image provenance. Do not upload populated `.env`, Oracle wallets, raw customer fixtures or provider request bodies as CI artifacts. A generic dependency scanner warning needs documented triage, not an automatic `npm audit fix --force` mutation in the pipeline.

### 19.3 Environment and hosting contract

| Environment | Data / behavior | Allowed shortcuts |
| --- | --- | --- |
| DEV | Fictional users and disposable simulation data | Local Mailpit/files, controlled fixtures, documented MFA shortcut |
| TEST | Isolated realistic simulation fixtures and test integrations | Protected test clock/failure injection; no real customer imports by default |
| PAPER_PROD | Real user identities with simulated trades and virtual money | No demo passwords, public reset hooks or skipped authorization/MFA requirements |

Railway is the course deployment example for Node. The Oracle database is a separate service with its own connectivity, capacity, backups and credentials. Verify network access, TLS requirements, driver mode and resource limits for the actual deployment. An Oracle Autonomous Database setup may require a wallet/mTLS configuration; follow that connection method rather than assuming the local `localhost/FREEPDB1` string works remotely.

Keep wallets and wallet passwords in protected runtime secrets/storage. Verify server certificates; do not disable TLS checks to make a connection succeed. Run a dedicated worker process/service that can actually execute continuously. If the hosting plan suspends workers, durable jobs will remain pending and the UI/operations must reflect that delay; the deployment has not met its timing acceptance criteria.

Prefer one production origin with `/api` forwarded to Express and the SPA served by a static host/reverse proxy. Configure SPA fallback only for UI routes; API 404s must remain API responses. Bound proxy/body/timeouts consistently with the app. Configure HTTPS, trusted proxy hops, cookie attributes and CORS together.

### 19.4 Release and rollback sequence

1. Confirm the tested commit/image digest, schema compatibility, completed gates and backup/restore readiness.
2. Apply backward-compatible expansion migrations using migration credentials. Validate them before replacing the running application.
3. Deploy API and worker versions with a defined overlap policy. Lease/claim handling must tolerate old and new worker processes during rollout.
4. Require readiness, then run a safe synthetic smoke flow under a designated test account/run: login, market read, order/receipt read and any approved reversible fixture operation.
5. Check errors, queue lag, pool pressure and invariant metrics. Record the release and operator.
6. If rollback is needed, stop new affected actions and return to the previous compatible image. Reconcile in-flight requests/jobs before reopening.
7. Remove obsolete schema objects only in a later contract migration after all old clients/processes are gone.

Application rollback does not reverse Oracle DDL or already committed business data. Prefer a forward corrective migration when compatibility has been lost. Restore from backup only through the incident recovery plan, accounting for data written since that backup. Do not run destructive lab setup or Flyway clean as a rollback strategy.

## 20. Monitoring, incidents and rollback

### 20.1 Health and observability

| Signal | Meaning / action |
| --- | --- |
| `/health/live` | Process can respond; do not include every external dependency and trigger restart loops when one provider is down |
| `/health/ready` | Required Oracle connection and schema compatibility are available; bounded check, 503 when unavailable |
| Worker heartbeat | Last completed tick and last successful claim/processing time; HTTP API health cannot prove worker health |
| Request logs | Request ID, route template, status, duration and safe error code; never full query strings containing sensitive data |
| Database pool | In-use/queued connections, wait duration, acquisition/call timeouts and failures |
| Trading / ledger | UNKNOWN age, rejected-state anomalies, negative available funds, unbalanced journal attempts and reconciliation differences |
| Jobs | Oldest pending age, overdue settlement count, expired claims, retries and dead-letter count |
| External adapters | Success/error/timeout rates, latency, quota and provider cost |
| Data validation | Scheduled violation count from `BNS_CEK_VALIDASI` plus independent rules not covered by that view |

Use structured JSON logs with a consistent timestamp and event name. Correlate request ID, order/run/source-event IDs and worker claim IDs without leaking account credentials or message text. Add metrics through a small adapter; Prometheus/Grafana are optional deployment choices, not a reason to postpone the required signals.

Initial alerts should include any accounting invariant violation, overdue unresolved settlement/UNKNOWN backlog beyond the agreed window, repeated database errors, sustained readiness failure and exhausted outbox attempts. Choose numeric latency/availability targets after load testing with a declared dataset and concurrency; do not publish invented p95 or uptime guarantees.

### 20.2 Service controls and incident procedure

Read the latest effective `BNS_SERVICE_CONTROL_EVENT` for the environment and capability. Order submission, simulated transfers, AI, community posting, uploads and market data have distinct controls. `ORDER_SUBMISSION` pauses **new submissions**; it must not automatically stop safe cancellation, reconciliation or existing settlement. If a separate matching pause is required, define its own control and semantics through a schema/configuration decision.

Control updates require an authorized role, reason and audit event. Apply current controls at each relevant action boundary. Do not cache an emergency pause indefinitely. UI feature flags cannot replace server-side enforcement.

Incident steps:

1. Record an incident ID, observed symptoms, affected period and environment.
2. Pause the smallest affected action; preserve reads, safe cancellations and recovery where possible.
3. Preserve relevant sanitized logs, source keys, row versions and queue state. Do not “repair” by editing posted journals or deleting failed events.
4. Determine whether each affected outcome committed, rolled back or remains uncertain. Reconcile unique keys and ledger entries before replay.
5. Apply an authorized corrective event/reversal/migration, with review for financial changes.
6. Run focused invariants and smoke checks, restore the capability, monitor, and record root cause/prevention.

Before PAPER_PROD, set backup cadence, retention, recovery-point objective (acceptable data loss) and recovery-time objective (acceptable downtime), then perform a restore exercise. These targets are currently open project decisions. Keep encrypted backups and secrets access separate; document who can restore and how recovered outbox events avoid duplicating financial effects.

## 21. Team workflow and definition of done

### 21.1 Ownership and review

The earlier project allocation was Ilham (overseer), Athiya (frontend), Jo (backend) and Farel (ML). Treat that as a planning starting point and confirm availability before assigning dates. A name in this guide is not a claim that work has been accepted or completed.

| Work | Proposed owner | Required counterpart |
| --- | --- | --- |
| Scope, decision log, acceptance and release | Ilham | Domain implementer and a reviewer |
| UI, generated client and browser/mobile behavior | Athiya | Backend owner for API contracts |
| Express, Oracle, migrations, auth and workers | Jo | Peer review for transactions/security and frontend contract review |
| Retrieval, model adapter and evaluation | Farel | Backend owner for consent/ownership, product reviewer for output behavior |

Use small branches such as `feature/order-reservation`, `fix/settlement-retry` and `docs/auth-contract`. Agree on a protected main branch and review rules. A financial/schema/security change needs a reviewer who understands its invariants; if only one backend developer is available, schedule an explicit peer review rather than silently waiving it.

### 21.2 Pull request contents

A PR explains the problem, resulting behavior, API/schema changes, migration/rollback implications and validation evidence. Include a concrete example for changes to money, state transitions or permissions. Update the guide/decision record when behavior changes; do not leave an old contract beside a new implementation.

Definition of done for a feature:

- Its acceptance criteria, enabled environments and limitations are explicit.
- Service rules, authorization, ownership, input/error contract and concurrency behavior are implemented.
- Required migrations/data dictionary and generated client are current.
- Appropriate tests pass, including real Oracle tests when database guarantees matter.
- Operational signals, recovery/idempotency behavior and audit are present where relevant.
- UI wording, accessibility, localization and simulation labeling are reviewed.
- Secrets are absent from source/logs/artifacts; dependency changes are reviewed.
- A second person can run the relevant flow from the documented setup.

### 21.3 Delivery planning

Plan around vertical flows, not “frontend done / backend done” percentages. Start with one owned account, one instrument, exact-money buy/settle/sell and durable retries. Then expand instruments, documents, community and AI using the same contract patterns. Reserve time for integration and recovery tests; do not spend the whole schedule building screens with unimplemented APIs.

User testing remains **planned** unless actual sessions and feedback are recorded. Keep prototype feedback, automated testing and user validation as separate evidence. Do not label a feature validated merely because it was discussed in CP1 or appears in a presentation.

## 22. Troubleshooting

| Symptom | Likely cause | Safe next step |
| --- | --- | --- |
| `Cannot use import` / module-resolution error | Missing `type: module`, mixed module syntax or wrong path/extension | Check package/module convention and exact Node version |
| Oracle connection fails only on first request | Pool was created without borrowing a connection at startup | Add fail-fast connection/schema check; inspect safe driver error code |
| Connection works on host but not container | `localhost` refers to the container itself | Use the Compose service hostname; verify network/PDB/TLS configuration |
| Port 1521 already in use | Existing lab/Oracle instance | Use a separate schema on the approved instance or a different host port |
| Pool waits grow | Leaked connections, long locks, too many replicas or external calls in transactions | Check `finally` release, lock timings and aggregate pool budget |
| Decimal amounts change / lose zeros | NUMBER converted to JS Number or conflicting decoding policy | Inspect repository mapper and driver/ORM settings; round-trip exact-string tests |
| UI cash is lower twice after fill/withdrawal | Hold was not consumed when payable/cash was posted | Reconcile reservation/payable/hold transitions in one transaction |
| Same shares become sellable after a sell fill | Settled quantity not reduced at fill, or reservation released incorrectly | Apply section 9's position policy and test concurrent sells |
| Orders never fill/settle | Worker stopped, phase/control closed, stale quotes or missing calendar | Check worker heartbeat, due backlog, control and reference-data versions |
| Duplicate order after timeout | New retry key or missing unique receipt/source key | Reconcile the original key; repair retry behavior before enabling more traffic |
| Duplicate e-mail despite dedupe row | Crash after external send before recording success | Review provider idempotency/delivery receipts; accept documented at-least-once caveat |
| 401 immediately after login | Issuer/audience/algorithm mismatch, wrong key decoding, clock or session mapping | Compare validated configuration privately; never paste live tokens into logs |
| Login works but refresh fails in browser | Cookie origin/SameSite/Secure/CSRF/CORS mismatch | Inspect actual hosting topology and browser cookie policy |
| 403 for staff | Role expired/revoked/not yet valid or MFA requirement missing | Check current database role/session state; do not bypass it in controller code |
| Query counts explode | N+1 association reads or joined counts multiplied by children | Explicit projection/eager-loading strategy and distinct parent count test |
| Jest hangs | Open HTTP server, timer, pool or adapter | Import app factory; close resources in teardown; find detached work |
| Scan failure exposes file | Fail-open promotion or public static directory | Disable downloads/uploads, restore quarantine checks and review exposure |
| AI uses revoked portfolio data | Stale consent cache or missing boundary/tool checks | Stop capability, trace consent IDs and provider dispatch time, fix enforcement |
| Migration checksum mismatch | Applied migration edited or wrong migration set | Restore approved history; add a new corrective migration; do not casually repair history |
| Rollback image cannot start | Destructive migration broke backward compatibility | Follow forward-fix/recovery plan; never rebuild shared schema with lab scripts |

## 23. Schema and implementation decisions to close

The following are implementation checks, not reasons to leave requirements vague. Defaults above are actionable where possible. Close each item in `docs/decisions/` with an owner, chosen value/design, migration if needed and test evidence. Add a table only when the actual ERD has no suitable existing representation.

| ID | Gap / proposed resolution | Required check / release gate |
| --- | --- | --- |
| D01 | Obtain the actual prototype, ERD, schema JSON and SQL scripts | Verify all mappings/counts; compare generated outputs; baseline scope before schema coding |
| D02 | Pin Node/Express/Zod/driver/ORM and image versions | Clean install, Oracle smoke and target CPU/native dependency compatibility |
| D03 | Direct SQL is the financial baseline; Sequelize only for approved independent CRUD | Record repository ownership, number-decoding policy and connection budget |
| D04 | Add request fingerprint/receipt support, proposed `BNS_API_IDEMPOTENCY` if absent | User/operation/key unique constraint; run/payload hash; safe replay; concurrency and commit-uncertainty tests |
| D05 | Local identity and revocable sessions; proposed `BNS_AUTH_SESSION` and refresh-token storage if absent | Preserve external issuer/subject links; recovery/enrolment; one-time token constraints; no fake passwords |
| D06 | Retain staff OTP and new-device verification | Choose implemented local flow or identity-provider adapter before broader release |
| D07 | Add/verify worker owner, lease expiry, claim version, attempts, next-attempt and delivery receipt | Map existing ops/outbox tables; stale-worker fencing and dead-letter replay tests |
| D08 | Formalize position total/settled/carrying-cost semantics | Sell-fill decrease vs sell-settlement behavior; partial cost allocation and reversal implications |
| D09 | Verify state enum/event fields and QUEUED expiry recovery | Constraint migration if needed; UNKNOWN evidence fields; current snapshot/version consistency |
| D10 | Define matching policy and reproducible feed inputs | Price/time priority, tick liquidity, seed/version/sequence, quote age threshold and fee allocation |
| D11 | Calendar and policy data coverage | Settlement cutoff/timezone, future holidays, effective rule/fee versions and insufficient-coverage response |
| D12 | Storage, scanner and document snapshot metadata | CLEAN gate, hash, template/snapshot version, retention and authenticated downloads |
| D13 | Oracle vector or evaluated keyword retrieval | Edition/driver compatibility; model/dimension/chunk version; source visibility/licensing; reindex plan |
| D14 | API migration and ID-range boundary | Generated client transition, page/error changes, explicit run IDs and safe-number assertions |
| D15 | Production topology and targets | Worker uptime, pool budget, TLS/wallet, quotas, backups, restore exercise and measurable performance targets |
| D16 | Data retention, privacy and support access | Purpose-specific consent, provider handling, minimal logs and approved deletion/export rules |
| D17 | Seed and authority separation | Essential roles/reference data in migrations; demo users only in guarded fixtures; staff provisioning |
| D18 | Extend validation diagnostics to new rules | Prove the view covers relevant invariants; independent checks for any remaining gaps |
| D19 | Portfolio valuation and performance definitions | Exact equity/P&L reconciliation, valuation-price freshness and a separately approved percentage-return methodology |

Do not describe the revised database as “still exactly 101 tables” after adding operational objects without recounting it. Conversely, do not create every proposed table automatically: an existing suitable schema may already satisfy the requirement. This guide intentionally names the missing capability before prescribing a new object.

## 24. Course mapping and references

### 24.1 Supplied teaching materials

The twelve PDFs below are the source for the backend teaching alignment. Duplicate uploaded copies are not separate requirements. Their lab entities/accounts are examples; the BIONS domain model is retained.

| Session / source | Teaching material used | Applied in this guide |
| --- | --- | --- |
| [25 — Node.js Runtime, Modules & Events](https://chatgpt.com/library?file_id=libfile_dffcb8af8f908191a6214e3112dbaaf5&account_id=personal) | Runtime/event loop, ESM/CJS, async/await, events, injectable pure logic | Sections 2–4, 7, 16 |
| [26 — Node.js File System, Streams & HTTP](https://chatgpt.com/library?file_id=libfile_774ee19a60dc8191b6a26f47491f3c8d&account_id=personal) | File I/O, paths, Buffer/UTF-8, streams/backpressure, HTTP limits and shutdown | Sections 4–5, 12, 15 |
| [27 — Express.js Fundamentals & Routing](https://chatgpt.com/library?file_id=libfile_e45a6a9037ac81918368ac2378a43a6c&account_id=personal) | Express 5, app/server split, routes/layers, npm/version discipline | Sections 2–5, 11, 17 |
| [28 — Express Middleware & Request Handling](https://chatgpt.com/library?file_id=libfile_598e4b557b8081918ae79cd89d8fe788&account_id=personal) | Middleware order, validation, safe errors, request/security limits | Sections 4, 10–12 |
| [29 — REST API & MVC Architecture](https://chatgpt.com/library?file_id=libfile_673f7b0b55fc81918ed87f0a24fcedd7&account_id=personal) | Contract-first REST, OpenAPI, MVC/layers, pagination and idempotency | Sections 3–4, 9, 11 |
| [30 — Oracle Database Integration with Node.js](https://chatgpt.com/library?file_id=libfile_e2aeb8036c88819187b6780179eea282&account_id=personal) | Thin driver, pools, binds, fail-fast startup, number decoding and commits | Sections 5–8, 17 |
| [31 — Oracle REST API with Express & Direct SQL](https://chatgpt.com/library?file_id=libfile_3914fe84498c81919243cbe54d8ffc55&account_id=personal) | Repository SQL, Zod, Bruno, pagination and one-connection transactional transfers | Sections 4, 7–9, 11, 18 |
| [32 — Sequelize ORM & Data Relations](https://chatgpt.com/library?file_id=libfile_fcf5f796934c8191813f53a0b021b158&account_id=personal) | Models/associations, eager loading, counts, explicit transactions and schema migrations | Sections 2, 6–8, 18 |
| [33 — Oracle REST API with Sequelize ORM](https://chatgpt.com/library?file_id=libfile_5c86b3fb412081918775de3041e76be4&account_id=personal) | SQL-to-ORM refactor preserving contract, raw reports, decimals and lab timezone caveats | Sections 2, 7–8, 11 |
| [34 — JWT Authentication & Secure API](https://chatgpt.com/library?file_id=libfile_9098bd7e10a481919155e0f309dbc285&account_id=personal) | Async bcrypt, verified JWT, middleware, roles/ownership and API defenses | Sections 10–12, 18 |
| [35 — Docker Containerization & API Testing](https://chatgpt.com/library?file_id=libfile_b46f7c8353848191a225fabf8c1ff04f&account_id=personal) | Jest/Supertest/Bruno, test layers, containers, health and distributed-delivery concepts | Sections 16–19 |
| [36 — CI/CD, Deployment & Backend Review](https://chatgpt.com/library?file_id=libfile_19a3629a85e48191a6953d028e154e39&account_id=personal) | CI, Railway/Oracle separation, smoke tests, monitoring and compatible rollback | Sections 17–22 |

**What stays outside the course core:** React/Capacitor, Flyway as the selected migration tool, refresh/MFA/recovery, the trading ledger and settlement engine, durable worker leasing, research/vector retrieval, AI governance, scanning, PDFs, SMTP/push and production operations. Their requirements are detailed because BIONS needs them; the guide does not claim the PDFs fully teach each implementation.

**What is not mandatory just because it appears in a lesson:** EJS server-rendered pages for the existing React SPA; GraphQL beside the selected REST API; microservices, Kafka or Redis without a measured requirement; both SQL and ORM implementations for every route. Redis/shared storage may become appropriate for distributed rate limits or other demonstrated needs, but is not silently added to the MVP stack.

### 24.2 Primary technical references

Use these to verify implementation details against the pinned versions. They supplement the supplied materials; the product's financial rules come from the project specification above.

| Reference | Use |
| --- | --- |
| [Node.js release schedule](https://nodejs.org/en/about/previous-releases) | Runtime support and LTS baseline |
| [Express 5 error handling](https://expressjs.com/en/5x/guide/error-handling/) | Async route errors and middleware behavior |
| [node-oracledb transaction management](https://node-oracledb.readthedocs.io/en/latest/user_guide/txn_management.html) | Explicit commit/rollback and connection behavior |
| [Sequelize v6 transactions](https://sequelize.org/docs/v6/other-topics/transactions/) | Transaction context and explicit propagation |
| [Flyway command-line usage](https://documentation.red-gate.com/fd/command-line-277579359.html) | Standalone migration tooling |
| [Flyway Docker usage](https://documentation.red-gate.com/flyway/reference/usage/flyway-docker) | Container-based migration step |
| [Oracle database container documentation](https://github.com/oracle/docker-images/blob/main/OracleDatabase/SingleInstance/README.md) | Image-family variables, storage paths and startup assumptions |
| [PDFKit getting started](https://pdfkit.org/docs/getting_started.html) | Node PDF adapter implementation |
| [Nodemailer SMTP](https://nodemailer.com/smtp) | Node mail transport |
| [Firebase Admin setup](https://firebase.google.com/docs/admin/setup) | Node server integration for Firebase |

## 25. Glossary and version history

### 25.1 Plain-language glossary

| Term | Meaning in this project |
| --- | --- |
| Modular monolith | One application organized into domain modules, with explicit boundaries |
| ESM | JavaScript's `import`/`export` module system |
| Middleware | A step in Express's request/response pipeline |
| DTO | A validated plain object passed across an application boundary |
| Repository | Code that reads/writes storage without deciding the full business workflow |
| Transaction | A group of database changes committed together or rolled back together |
| Pool | Reusable database connections shared by one process |
| Bind variable | A separately supplied SQL value, avoiding string-built SQL input |
| Row lock | Database protection that serializes competing changes to selected records |
| Optimistic version | A counter checked when updating so stale code cannot overwrite newer state |
| Idempotency | Repeating the same intent/event does not create another business effect |
| Fingerprint | Hash of a canonical request used to detect a changed intent under the same key |
| Journal | Balanced debit/credit lines representing one accounting event |
| Reservation / hold | Money or shares temporarily unavailable for another action |
| Payable / receivable | Cash owed for a buy / cash expected from a sell before settlement |
| Settlement | The event that discharges the trade obligation and moves settled cash |
| T+2 | Two configured settlement days after the trade date, not two calendar days |
| Paper run | A separately identifiable simulation history for one account |
| Outbox | Durable events committed alongside business data for later processing |
| At least once | Work can be delivered again after a failure; consumers need deduplication |
| Lease / fencing | Temporary work ownership plus a version check that blocks stale workers |
| Dead letter | Work that stopped automatic retries and needs an operational decision |
| JWT | A signed token whose claims must be verified before trust |
| Refresh rotation | Replacing a used refresh token and detecting later reuse |
| RAG / retrieval | Supplying authorized source passages to ground an AI answer |
| Provenance | Recorded source/model/tool details that explain how an answer/result was produced |
| Migration | A versioned change to database structure or required reference data |
| Readiness | Whether this instance can accept its intended traffic now |
| Expand/contract | Add compatible schema first; remove obsolete structures in a later release |

### 25.2 Revision record

| Version | Change | Caveat |
| --- | --- | --- |
| 1.0 — supplied guide | Java/Spring/Keycloak application direction; Oracle paper-trading product rules | Referenced source archive/ERD/SQL were not available for this rewrite |
| 2.0 — 2 December 2026 | Rewritten for Node.js/Express/Oracle and Sessions 25–36; preserved product/ledger/UI requirements; added explicit transaction, position, idempotency, auth, AI, worker, setup, testing and operational contracts | A developer guide, not an implemented/tested application; schema checks and release decisions are tracked in section 23 |

When the repository or a decision changes, update the relevant section, OpenAPI/data dictionary and this revision record together. Keep the guide consistent with demonstrated behavior rather than allowing example commands or proposed defaults to become undocumented promises.

