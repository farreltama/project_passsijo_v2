# BIONS Developer Guide

**Version 1.0 · 2 December 2026 · For the BIONS MVP (paper trading)**

This guide is for every developer who works on BIONS: front end, back end, database, mobile and DevOps. It explains what we are building, which technologies we use and why, how to set up your computer, how the code is organised, and the rules you must follow so the app stays correct and safe.

The English is kept simple on purpose. If a word is new to you, check the [Glossary](#20-glossary) at the end.

---

## Table of contents

1. [What we are building](#1-what-we-are-building)
2. [The big picture](#2-the-big-picture)
3. [Tech stack at a glance](#3-tech-stack-at-a-glance)
4. [Front end](#4-front-end)
5. [Mobile app](#5-mobile-app)
6. [Back end](#6-back-end)
7. [Database](#7-database)
8. [Login and permissions](#8-login-and-permissions)
9. [AI assistant](#9-ai-assistant)
10. [Files, documents, e-mail and push](#10-files-documents-e-mail-and-push)
11. [Background jobs and events](#11-background-jobs-and-events)
12. [Set up your computer](#12-set-up-your-computer)
13. [Project folder structure](#13-project-folder-structure)
14. [Business rules you must never break](#14-business-rules-you-must-never-break)
15. [API guide](#15-api-guide)
16. [Coding rules](#16-coding-rules)
17. [Testing](#17-testing)
18. [Git, reviews and "done"](#18-git-reviews-and-done)
19. [Environments, CI/CD and monitoring](#19-environments-cicd-and-monitoring)
20. [Glossary](#20-glossary)
21. [Troubleshooting](#21-troubleshooting)
22. [Versions and updates](#22-versions-and-updates)

---

## 1. What we are building

**BIONS** is a stock investing app with three parts:

| Part | What the customer can do |
| --- | --- |
| **Invest** | Practise trading Indonesian-style stocks with **virtual money** (paper trading): top up virtual cash, place buy/sell orders, see holdings, get trade confirmations and monthly statements. |
| **Learn** | Read research reports and ask an **AI assistant** questions. Every AI answer shows its sources. |
| **Connect** | Join a **community**: post ideas, reply, follow people and topics. Content is moderated. |

### The most important fact: everything is simulated

The MVP is **paper trading only**.

- No real money moves. No real shares are bought. No order goes to a real broker.
- All stocks are **fictional** (BNSA, PNGN, TLNK …). All prices come from a **synthetic** (generated) data feed.
- "wondr by BNI" appears only as a simulated wallet label ("wondr demo wallet").
- Every screen shows a ribbon saying the app is a simulation. Every generated document says **SIMULATED**.

The database enforces this. For example, `BNS_INVESTMENT_ACCOUNT.account_mode` only accepts `PAPER`. Real broker and bank connections are **FUTURE** work and need separate approval.

### What already exists

| Item | Where | Use it for |
| --- | --- | --- |
| Clickable prototype (React 18 + TypeScript + Vite) | `bions-prototype-source.zip` | Screens, flows, colours, copy. Many components can be reused. |
| Database design (ERD v1.1, MVP edition, 101 tables) | `docs/erd-mvp/BIONS_ERD_and_Data_Dictionary_v1.1_MVP.pdf` | What every table and column means. **Read the domain pages before you code a feature.** |
| Oracle SQL scripts | `db/00-run-all.sql` … `db/07-index.sql` | Creating the lab database with sample data. |
| Short presentation version (41 tables) | `presentasi-core/` | Explaining the design to others. |

---

## 2. The big picture

```
 ┌──────────────────────────┐        ┌──────────────────────────┐
 │  Browser (web app)       │        │  Phone (Android / iOS)   │
 │  React + TypeScript      │        │  Same React app inside   │
 │                          │        │  Capacitor               │
 └────────────┬─────────────┘        └────────────┬─────────────┘
              │  HTTPS + JSON (REST)               │
              └──────────────┬─────────────────────┘
                             ▼
                  ┌─────────────────────┐        ┌───────────────────┐
                  │  Nginx              │        │  Keycloak         │
                  │  (HTTPS, routing)   │◄──────►│  (login, tokens)  │
                  └──────────┬──────────┘        └───────────────────┘
                             ▼
     ┌────────────────────────────────────────────────────────────┐
     │  BIONS back end — Java 25 + Spring Boot 4                  │
     │                                                            │
     │  identity · consent · market · trading · ledger ·          │
     │  portfolio · documents · community · moderation ·          │
     │  research · ai · notification · support · ops              │
     │                                                            │
     │  Scheduled jobs: queued orders · simulated fills ·         │
     │  order expiry · T+2 settlement · outbox publisher          │
     └───────┬───────────────┬────────────────┬───────────────────┘
             ▼               ▼                ▼
   ┌──────────────────┐  ┌──────────────┐  ┌────────────────────────┐
   │ Oracle AI        │  │ File storage │  │ External services      │
   │ Database 26ai    │  │ (local disk  │  │ AI model · e-mail ·    │
   │ 101 BNS_ tables  │  │  / S3)       │  │ push (Firebase)        │
   │ + vector search  │  └──────────────┘  └────────────────────────┘
   └──────────────────┘
```

**In words:** the customer uses one React app (in a browser or inside the phone app). It talks to one Spring Boot back end through a REST API. Keycloak handles login. The back end stores everything in Oracle. Scheduled jobs inside the back end run the trading simulation (fills, expiry, settlement).

**Why one back end and not many microservices?** We are a small team building an MVP. One well-organised application (a "modular monolith") is faster to build, easier to test, and keeps money operations inside one database transaction. Each module has clear boundaries, so it can be split out later if needed.

### Example: what happens when a customer buys a stock

1. The customer fills in the order ticket: **BUY 10 lots BNSA at Rp5,000**. The screen checks the lot size and price step before sending.
2. The app sends `POST /api/v1/orders` with an `Idempotency-Key` header, so a double tap cannot create two orders.
3. The back end checks:
   - order submission is switched on;
   - the account is PAPER and ACTIVE;
   - BNSA is ACTIVE and not suspended;
   - the price is on a valid price step and inside today's auto-reject limits;
   - the quantity is a multiple of the lot size (1,000 shares = 10 lots).
4. **In one database transaction**, the back end:
   - locks the run's cash account row;
   - calculates buying power from the ledger;
   - saves the order (`BNS_TRADE_ORDER`);
   - saves its first event (`BNS_ORDER_EVENT`, SUBMITTED);
   - reserves Rp5,007,500, which is the cost plus estimated fees (`BNS_ORDER_RESERVATION`);
   - writes an outbox event.

   If any step fails, nothing is saved.
5. If the market is closed, the order becomes **QUEUED** and waits for the next session. Otherwise it becomes **WORKING**.
6. The simulator job sees that the price matches. In one transaction it:
   - saves a fill (`BNS_EXECUTION_FILL`) and its fees (`BNS_FILL_CHARGE`);
   - books a ledger journal;
   - updates the position;
   - reduces the reservation;
   - creates a settlement due in two trading days (`BNS_TRADE_SETTLEMENT`).
7. On T+2, the settlement job books the settlement journal. The shares become "settled".
8. The outbox publisher sends the "Order filled" notification.

---

## 3. Tech stack at a glance

| Layer | Technology | Version (Dec 2026) | What it does in BIONS |
| --- | --- | --- | --- |
| Language (UI) | **TypeScript** | 5.x | Type-safe JavaScript for all screens |
| UI library | **React** | 19.x | Builds the screens (prototype uses 18 — upgrade when you port code) |
| Build tool | **Vite** | latest | Fast dev server and production build |
| Routing | **React Router** | latest | Page navigation |
| Server data | **TanStack Query** | v5 | Loads, caches and refreshes data from the API |
| Forms | **React Hook Form + Zod** | latest | Forms and validation |
| Languages | **react-i18next** | latest | Bahasa Indonesia first, English second |
| Charts | **Lightweight Charts** (TradingView) | latest | Price and portfolio charts |
| API client | **openapi-typescript + openapi-fetch** | latest | Typed API calls generated from the back end's OpenAPI file |
| Mobile | **Capacitor** | latest | Wraps the React app as an Android/iOS app |
| Push | **Firebase Cloud Messaging** | — | Phone push notifications |
| Language (server) | **Java** | **25 LTS** | Back-end language |
| Framework | **Spring Boot** | **4.2.x** | REST API, security, jobs, database access |
| DB access | **Spring Data JPA (Hibernate) + JdbcTemplate** | via Boot | Simple CRUD with JPA; ledger and order logic with exact SQL |
| DB migrations | **Flyway** | via Boot | Versioned database changes |
| Security | **Spring Security (OAuth2 Resource Server)** | via Boot | Checks login tokens and permissions |
| Login server | **Keycloak** | latest | Users, passwords, OTP, tokens |
| API docs | **springdoc-openapi** | v3 (for Boot 4) | Swagger UI and the OpenAPI file |
| AI | **Spring AI** | 2.x (matching Boot 4) | Talks to the AI model; retrieval and tool calls |
| Database | **Oracle AI Database 26ai** (formerly 23ai) | Free container 23.26.x | All data; AI Vector Search for research |
| PDFs | **JasperReports** (or OpenPDF) | latest | Trade confirmations and statements |
| E-mail | **Spring Mail** + **Mailpit** (local) | — | Sending e-mail; Mailpit catches it in development |
| Containers | **Docker + Docker Compose** | latest | Runs Oracle, Keycloak, Mailpit locally |
| Web server | **Nginx** | latest | HTTPS and routing in front of the app |
| CI/CD | **GitHub + GitHub Actions** | — | Code hosting, automatic build and test |
| Tests (server) | **JUnit 5, Mockito, Testcontainers** | via Boot | Unit and integration tests |
| Tests (UI) | **Vitest, React Testing Library, Playwright** | latest | Unit and end-to-end tests |
| Monitoring | **Spring Boot Actuator, Micrometer, Prometheus, Grafana** | latest | Health checks, metrics, dashboards |
| Optional later | Redis, Kafka | — | Caching / high-volume events, only if needed |

> **About the versions.**
> - Spring Boot 3.5 stopped getting free updates on 30 June 2026, so we start on **Spring Boot 4.2**, released 19 November 2026 and supported until December 2027.
> - Java 25 is the current long-term support (LTS) release.
> - Oracle renamed Database 23ai to **Oracle AI Database 26ai**. The free container you already use (`23.26.x`) is this version, so nothing changes for you.

### Why these choices?

- **Java + Spring Boot for the server.** Money logic needs strict all-or-nothing transactions and careful locking. Spring has done this reliably with Oracle for many years. Java is also widely used in Indonesian banking, so a bank team can easily take over the code.
- **React + TypeScript for the screens.** The prototype is already built with them. TypeScript catches many mistakes before the code runs.
- **Oracle.** It is the database used in our lab (`ALP_DEV @ FREEPDB1`). It also has built-in vector search, so the AI's research search needs no extra database.
- **Keycloak.** Login is hard to build safely. Keycloak gives us passwords, OTP, sessions and tokens out of the box. It is free and runs in Docker.
- **One back end (modular monolith).** It is simpler for a small team and keeps money operations in one transaction.

---

## 4. Front end

### 4.1 What it is

A **single-page app (SPA)**. The browser downloads the app once. After that, only data (JSON) travels between the app and the server.

### 4.2 Libraries and their jobs

| Need | Use | Do not use |
| --- | --- | --- |
| Data from the server | TanStack Query (`useQuery`, `useMutation`) | `useEffect` + `fetch` by hand |
| Data that only the screen needs (open tab, modal) | React state (`useState`) or a small Zustand store | Putting server data into a global store |
| Forms | React Hook Form + Zod schema | Manual `onChange` for every field |
| Calling the API | Generated client from `openapi.json` | Hand-written URLs and types |
| Text on screen | `t('order.submit')` from react-i18next | Hard-coded Indonesian/English strings |
| Numbers and money | `Intl.NumberFormat('id-ID', …)` helpers in `shared/format.ts` | String concatenation like `"Rp" + x` |
| Dates and times | Show in Asia/Jakarta (WIB); the server sends UTC | Showing raw UTC to customers |

### 4.3 Look and feel (from the prototype)

- **Colours:** teal primary; red for sells and losses; teal-green for gains; BNI-inspired orange only as a small accent.
- **Font:** Verdana everywhere. Text must still work at 1.5× size (users can set `text_scale` up to 1.5).
- **Language:** Bahasa Indonesia first. Numbers use the id-ID format (Rp5.007.500).
- **Simulation ribbon** on every screen.
- **Navigation rule:**
  - Trade buttons appear only on stock pages and holding pages.
  - Posts, research and AI answers link to the stock page, never straight to an order ticket.
- **Styling:** CSS Modules with shared design tokens (`shared/ui/tokens.css`). Copy the tokens from the prototype.

### 4.4 Rules for the front end

1. **Never calculate balances in the browser.** Buying power, withdrawable cash and portfolio value always come from the API. The screen only displays them, with their "as of" time.
2. **Validate twice.** The form checks lot size, price step and limits so the user gets fast feedback. The server checks again, and the server is the one that decides.
3. **Every order and transfer request sends an `Idempotency-Key`.** Create a UUID when the ticket opens and reuse it on retry.
4. **Show uncertain states honestly.** If an order is `UNKNOWN`, show "We are confirming your order" and do not let the user resubmit.
5. **Accessibility.**
   - Every button has a label.
   - Colour is never the only signal; use + / − signs and words too.
   - Keyboard focus is visible.
   - Touch targets are at least 44×44 px.

---

## 5. Mobile app

- **Capacitor** puts the same React build inside a native Android/iOS shell. There is one code base, so the mobile app is not built separately.
- **Push notifications** use Firebase Cloud Messaging. The phone sends its token to the back end, which stores it with the device (`BNS_DEVICE`).
- **Tokens on the phone** are kept in secure storage (Keychain/Keystore through a Capacitor secure-storage plugin), never in plain local storage.
- **Deep links** (for example from a notification) open approved in-app routes only, matching `BNS_NOTIFICATION.deep_link`.
- **Build commands:** `npm run build && npx cap sync`. Then open Android Studio or Xcode to run on a device.

---

## 6. Back end

### 6.1 Main parts

| Part | Spring module | Notes |
| --- | --- | --- |
| REST API | `spring-boot-starter-web` (Spring MVC) | Controllers return JSON |
| Validation | `spring-boot-starter-validation` | `@Valid`, `@NotNull`, `@Positive` on request objects |
| Database | `spring-boot-starter-data-jpa` + `JdbcTemplate` | See 6.4 |
| Migrations | `spring-boot-starter-flyway` + `flyway-database-oracle` | See 7.3 |
| Security | `spring-boot-starter-oauth2-resource-server` | Validates Keycloak tokens |
| Jobs | `@Scheduled` (Spring Scheduling) | See section 11; use ShedLock if you run more than one server |
| API docs | `springdoc-openapi-starter-webmvc-ui` | Swagger UI at `/swagger-ui.html` |
| Health and metrics | `spring-boot-starter-actuator` + Micrometer Prometheus | `/actuator/health`, `/actuator/prometheus` |
| AI | Spring AI starters | See section 9 |
| Mail | `spring-boot-starter-mail` | See section 10 |

### 6.2 Modules = ERD domains

Each back-end module owns the tables of one or more ERD domains. A module may **read** another module's data only through that module's service. It must never write to another module's tables directly.

| Module (Java package) | ERD domain(s) | Main tables |
| --- | --- | --- |
| `identity` | Identity & access | `BNS_APP_USERS`, `BNS_AUTH_IDENTITY`, `BNS_ROLE`, `BNS_USER_ROLE`, `BNS_DEVICE`, `BNS_USER_PREFERENCE` |
| `consent` | Consent & onboarding | `BNS_CONSENT_POLICY`, `BNS_CONSENT_EVENT`, `BNS_ACCOUNT_APPLICATION`, `BNS_RISK_ASSESSMENT` |
| `market` | Market reference, Market data, Fundamentals | `BNS_VENUE`, `BNS_TRADING_SESSION`, `BNS_INSTRUMENT`, `BNS_INSTRUMENT_RULE`, `BNS_MARKET_QUOTE`, `BNS_MARKET_DAILY_BAR`, `BNS_WATCHLIST` … |
| `ledger` | Accounts & ledger | `BNS_INVESTMENT_ACCOUNT`, `BNS_PAPER_RUN`, `BNS_PAPER_CASH_ACCOUNT`, `BNS_LEDGER_*`, `BNS_PAPER_TRANSFER` |
| `portfolio` | Portfolio | `BNS_POSITION` |
| `trading` | Orders & execution | `BNS_FEE_SCHEDULE`, `BNS_TRADE_ORDER`, `BNS_ORDER_EVENT`, `BNS_EXECUTION_FILL`, `BNS_FILL_CHARGE`, `BNS_ORDER_RESERVATION`, `BNS_TRADE_SETTLEMENT` |
| `documents` | Generated documents | `BNS_GENERATED_DOCUMENT`, `BNS_DOCUMENT_GENERATION_EVENT` |
| `community` | Community | `BNS_PUBLIC_PROFILE`, `BNS_COMMUNITY_POST`, `BNS_POST_REVISION`, reactions, follows, topics |
| `moderation` | Moderation | `BNS_CONTENT_REPORT`, `BNS_AUTOMATED_CONTENT_FLAG`, `BNS_MODERATION_ACTION`, `BNS_USER_RESTRICTION_EVENT` |
| `research` | Research | `BNS_RESEARCH_DOCUMENT`, `BNS_DOCUMENT_VERSION`, `BNS_DOCUMENT_CHUNK`, authors, trading ideas |
| `ai` | AI conversation & provenance, AI governance | `BNS_AI_CONVERSATION`, `BNS_AI_MESSAGE`, `BNS_AI_RUN`, `BNS_AI_TOOL_CALL`, `BNS_AI_CITATION`, `BNS_AI_CAPABILITY` … |
| `notification` | Notifications | `BNS_NOTIFICATION_TYPE`, `BNS_NOTIFICATION_PREFERENCE`, `BNS_NOTIFICATION` |
| `support` | Support | `BNS_SUPPORT_CASE`, `BNS_SUPPORT_MESSAGE` |
| `ops` | Operations & audit | `BNS_AUDIT_EVENT`, `BNS_OUTBOX_EVENT`, `BNS_SERVICE_CONTROL_EVENT`, `BNS_INCIDENT*`, `BNS_ANALYTICS_BUCKET` |
| `shared` | — | Money, time, errors, security helpers, idempotency |

*(Optional)* **Spring Modulith** can check these boundaries automatically in a test. It is worth adding once the modules exist.

### 6.3 Layers inside a module

```
trading/
  api/          ← controllers + request/response records (what the outside world sees)
  app/          ← services: the business logic and @Transactional boundaries
  domain/       ← entities, enums (OrderStatus, OrderSide), domain rules
  infra/        ← repositories, JdbcTemplate queries, simulator adapter
```

- **Controllers are thin.** They validate input, call one service method and map the result to a response.
- **Services own transactions.** Put `@Transactional` on service methods, never on controllers.
- **Entities never leave the module.** Controllers return response records (DTOs), not JPA entities.

### 6.4 JPA or JdbcTemplate?

| Use JPA (Spring Data repositories) for | Use JdbcTemplate (plain SQL) for |
| --- | --- |
| Simple create/read/update screens: profiles, watchlists, topics, support cases | Ledger journals and entries, buying-power calculation, reservations, settlement, reports |
| Tables with optimistic locking (`version` column → `@Version`) | Anything with `SELECT … FOR UPDATE`, bulk updates or complex joins |

Always use bind parameters (`?` or `:name`). **Never build SQL by joining strings.**

### 6.5 Mapping Oracle types to Java

| Oracle | Java | Notes |
| --- | --- | --- |
| `NUMBER` (IDs, identity) | `Long` | IDs start at 1001; seed rows use IDs below 1000 |
| `NUMBER(15,2)` (money) | `BigDecimal` | **Never `double` or `float` for money** |
| `NUMBER(19)` (quantities, counters) | `long` / `Long` | Shares are whole numbers |
| `NUMBER(1)` with CHECK (0,1) | `boolean` | Use a converter, or map 1 = true |
| `VARCHAR2` with CHECK list | Java `enum` stored as `@Enumerated(EnumType.STRING)` | Enum names must match the CHECK values exactly |
| `TIMESTAMP` (UTC) | `Instant` | All timestamps are UTC |
| `DATE` (business date) | `LocalDate` | Trading dates in the venue time zone (Asia/Jakarta) |
| JSON in `VARCHAR2`/`CLOB` with `IS JSON` | `String` or a record mapped with Jackson | The database rejects invalid JSON |

---

## 7. Database

### 7.1 Facts you need

- **Oracle AI Database 26ai** (the free container `container-registry.oracle.com/database/free`, version 23.26.x).
- **Local connection:** user `ALP_DEV`, service `FREEPDB1`, port **1521**.
  JDBC URL: `jdbc:oracle:thin:@//localhost:1521/FREEPDB1`
- **MVP schema:** 101 tables, all named `BNS_…`, with 183 foreign keys. The meaning of every table and column is in the MVP PDF.

### 7.2 Naming and design conventions (already used by the ERD)

| Rule | Example |
| --- | --- |
| Table prefix `BNS_`, singular names | `BNS_TRADE_ORDER` |
| Primary key `<table>_id`, identity column | `order_id NUMBER GENERATED … AS IDENTITY` |
| Every table has `created_at` (UTC, default now) | `created_at TIMESTAMP DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP)` |
| Named constraints | `pk_bns_trade_order`, `fk_bns_trade_order_instrument`, `uq_…`, `ck_…` |
| Allowed values with CHECK | `ck_bns_trade_order_status` |
| Money as `NUMBER(15,2)` in rupiah | `limit_price` |
| History tables are append-only | `BNS_ORDER_EVENT`, `BNS_CONSENT_EVENT`, `BNS_LEDGER_ENTRY` |
| A status column is a projection of history | `trade_order.status` follows its order events |

### 7.3 Database changes with Flyway

The lab scripts in `db/` build the lab database from scratch. `01-ddl.sql` first **drops every BNS_ table**. That is fine for the lab, but never run it against shared data. The application uses **Flyway** instead.

**One-time setup:**
1. Copy `db/01-ddl.sql` to `backend/src/main/resources/db/migration/V1__baseline_schema.sql` and **remove the DROP block** at the top.
2. Copy the sample data from `db/02-seed.sql` to `backend/src/main/resources/db/dev/V2__dev_seed.sql`. It only runs in the `dev` profile (see `spring.flyway.locations` in 12.6).
3. Views from `db/05-laporan.sql` go into a repeatable migration: `R__report_views.sql`.

**Every change after that:**
1. Create a new file `V<number>__<what_changed>.sql`, for example `V7__add_price_alert_table.sql`.
2. **Never edit a migration that has already run** on any shared database. Write a new one instead.
3. In the same pull request, update the ERD and data dictionary. They are generated from `tools/schema_v11.json`, so change the definition there and run the generators (see the repo README).
4. Use named constraints and follow the conventions in 7.2.
5. Run `cek-lab.sql` locally to make sure the lab checks still pass.

### 7.4 Things the database does for you (and things it cannot)

The database **does** enforce:
- primary keys, foreign keys and unique keys;
- CHECK lists (statuses, sides, modes);
- "exactly one of" rules, for example a reservation holds cash **or** shares;
- `account_mode = 'PAPER'`;
- valid JSON.

The database **cannot** enforce rules that span many rows or tables. Your **service code** must enforce these:
- a journal's debits equal its credits;
- all fills of an order add up to no more than the order quantity;
- available cash and shares (see section 14);
- order status transitions (see 14.4).

The view **`BNS_CEK_VALIDASI`** checks many of these rules on existing data. Every row it shows is a bug. Run it in tests and in monitoring.

---

## 8. Login and permissions

### 8.1 How it works

```
App ──(1) login page──► Keycloak ──(2) access token (JWT)──► App
App ──(3) API call + "Authorization: Bearer <token>"──► Back end
Back end ──(4) checks token signature, then looks up the user and roles in Oracle
```

- **Keycloak** proves **who** the user is (authentication). It is the "issuer" in `BNS_AUTH_IDENTITY`. The token's `sub` value is stored as `subject`.
- **The back end decides what the user may do** (authorization), using `BNS_USER_ROLE`. A role is active only when it is not revoked and **now** is between `valid_from` and `expires_at`. Keycloak roles alone are not enough, because our roles expire.
- On a user's first login, the back end creates the `BNS_APP_USERS` row and the `BNS_AUTH_IDENTITY` link. `password_hash` stays empty because Keycloak keeps the password.

### 8.2 Keycloak setup

| Item | Value |
| --- | --- |
| Realm | `bions` |
| Client for the web/mobile app | `bions-app`: public client, Authorization Code flow with PKCE |
| Audience for the API | `bions-api` |
| OTP | Turn on OTP for staff accounts; for customers, OTP for new devices (see `BNS_DEVICE_VERIFICATION`) |
| Test users | `rina` (customer), `budi` (customer), `dimas` (moderator), `admin` (admin) |

Export the realm to `infra/keycloak/bions-realm.json` so every developer gets the same setup.

### 8.3 Roles

These match `BNS_ROLE.code`:

| Role | Can do |
| --- | --- |
| `CUSTOMER` | Use the customer app |
| `MODERATOR` | Review reports, hide/remove content, restrict users |
| `SUPPORT` | Handle support cases |
| `RESEARCH_PUBLISHER` | Write and publish research |
| `COMPLIANCE` | Read audit trails, review AI feedback |
| `TRADING_OPS` | Operate the simulator, switch order submission on/off |
| `AI_OPS` | Switch AI capabilities on/off, manage model releases |
| `SECURITY_OPS` | Security monitoring |
| `ADMIN` | Grant roles, configure the system |

In code, check permissions in the service layer, for example `@PreAuthorize("@roles.has('MODERATOR')")`. Customers may only see **their own** data: always filter by the logged-in user's ID, never by an ID sent from the browser.

---

## 9. AI assistant

### 9.1 What it does

The customer asks a question. The AI answers using **only approved sources**: published research passages, verified tool results (for example a P/E calculation) and, when labelled as such, community posts. Every claim gets a citation.

### 9.2 How it is built

| Step | What happens | Tables |
| --- | --- | --- |
| 1. Check switches | Is the capability (for example `DOCUMENT_SUMMARY`) switched on in this environment? | `BNS_AI_CAPABILITY`, `BNS_AI_CAPABILITY_EVENT` |
| 2. Check consent | Portfolio questions need the latest `PORTFOLIO_AI` decision to be `GRANT` | `BNS_CONSENT_EVENT` |
| 3. Retrieve | Find the most relevant research passages with Oracle AI Vector Search | `BNS_DOCUMENT_CHUNK` (+ Spring AI's Oracle vector store table) |
| 4. Tools | The model may call approved, **read-only** tools (quotes, ratios). Each call is logged. | `BNS_AI_TOOL_CALL` |
| 5. Generate | Spring AI `ChatClient` sends the prompt, passages and tool results to the approved model release | `BNS_AI_RUN`, `BNS_AI_MODEL_RELEASE` |
| 6. Cite | Each citation points to **exactly one** source | `BNS_AI_CITATION` |
| 7. Save and show | Save the answer parts (fact / calculation / interpretation / limitation) and show sources in the UI | `BNS_AI_MESSAGE`, `BNS_AI_ANSWER_PART` |

### 9.3 Rules

- **The AI never places orders, moves money or changes data.** Tools are read-only.
- **No buy/sell advice for the user's own portfolio.** Answers explain; they do not recommend.
- **Model choice is configuration.** The model provider (a hosted API or a local model) is set in `application.yml` and recorded in `BNS_AI_MODEL_RELEASE`. Only `APPROVED` releases may be used.
- **New model releases** must pass an evaluation run (`BNS_AI_EVALUATION_RUN`) before they are marked APPROVED.
- **Personal data** is removed before anything is logged (`*_redacted` columns).
- **Embeddings:** Spring AI's Oracle vector store keeps the vectors in its own table. Store that row's ID in `BNS_DOCUMENT_CHUNK.embedding_ref` and the model name in `embedding_model`.

---

## 10. Files, documents, e-mail and push

| Need | Development | Production | Code |
| --- | --- | --- | --- |
| File storage (research files, attachments, statements) | A local folder `./data/files` | An S3-compatible bucket | Write only through one `FileStorage` interface; the database stores the `storage_key` and `sha256` |
| PDF trade confirmations and statements | JasperReports templates in `backend/src/main/resources/reports/` | Same | Every page shows **SIMULATED**; save `template_version` |
| E-mail | **Mailpit** container catches all mail at http://localhost:8025 | SMTP provider | `spring-boot-starter-mail` |
| Push | Firebase test project | Firebase production project | Firebase Admin SDK for Java |

Uploaded files are untrusted:
- check the real file type;
- limit the size;
- scan them (`scan_status` must be `CLEAN` before the file is shown);
- never serve them from the same domain as the app.

---

## 11. Background jobs and events

### 11.1 Scheduled jobs

| Job | When | What it does |
| --- | --- | --- |
| `QueuedOrderDispatcher` | When a session phase starts accepting orders | Re-checks QUEUED orders. Valid ones become WORKING; invalid ones are REJECTED and their reservation is released. |
| `PaperMatchingEngine` | Every few seconds during matching phases | Compares WORKING orders with the latest synthetic quote: a BUY fills when ask ≤ limit, a SELL fills when bid ≥ limit. It may fill partially, using `paper_run.seed` so results can be repeated. |
| `OrderExpiryJob` | At market close | DAY orders that are not fully filled become EXPIRED. Fills they already have are kept. |
| `SettlementJob` | Start of each settlement day | Settles PENDING settlements that are due today: books the journal and increases `settled_quantity`. |
| `OutboxPublisher` | Every 2–5 seconds | Sends unsent `BNS_OUTBOX_EVENT` rows (notifications, document generation) |
| `StatementJob` | 1st day of each month | Generates monthly statements |
| `MarketDataLoader` | Continuously in dev/test | Feeds the synthetic price generator into `BNS_MARKET_QUOTE` |

Every job must be **safe to run twice**. Processing the same settlement again must change nothing; use the unique keys, such as `ledger_journal.event_key`. If you run more than one back-end instance, add **ShedLock** so only one instance runs each job.

### 11.2 The outbox pattern (why and how)

**Problem:** suppose we save an order and then send a notification. If the app crashes between the two, the notification is lost. If we send first and the save fails, we notified about something that never happened.

**Solution:** in the **same transaction** as the business change, insert a row into `BNS_OUTBOX_EVENT`. The `OutboxPublisher` job sends it afterwards and sets `published_at`. The `dedupe_key` makes sure the event is handled only once.

---

## 12. Set up your computer

### 12.1 Install these

| Tool | Version | Check with |
| --- | --- | --- |
| Git | latest | `git --version` |
| Docker Desktop (or Docker Engine + Compose) | latest | `docker compose version` |
| Java JDK | **25** (Eclipse Temurin is fine) | `java -version` |
| Node.js | **24 LTS** | `node -v` |
| IntelliJ IDEA (Community is fine) | latest | — |
| VS Code + **SQL Developer** extension | latest | — |
| Postman or Bruno | latest | — |
| *(Mobile only)* Android Studio, Xcode (Mac) | latest | — |

### 12.2 Get the code

```bash
git clone <repo-url> bions
cd bions
```

### 12.3 Start the services (Oracle, Keycloak, Mailpit)

`infra/docker-compose.yml`:

```yaml
services:
  oracle:
    image: container-registry.oracle.com/database/free:latest
    container_name: oracle-alp
    ports: ["1521:1521"]
    environment:
      ORACLE_PWD: ${ORACLE_PWD}          # set in infra/.env (never commit .env)
    volumes:
      - oracle-data:/opt/oracle/oradata
    healthcheck:
      test: ["CMD", "healthcheck.sh"]
      interval: 30s
      retries: 10

  keycloak:
    image: quay.io/keycloak/keycloak:latest
    command: start-dev --import-realm
    ports: ["8180:8080"]
    environment:
      KC_BOOTSTRAP_ADMIN_USERNAME: admin
      KC_BOOTSTRAP_ADMIN_PASSWORD: ${KEYCLOAK_ADMIN_PASSWORD}
    volumes:
      - ./keycloak:/opt/keycloak/data/import

  mailpit:
    image: axllent/mailpit:latest
    ports: ["8025:8025", "1025:1025"]

volumes:
  oracle-data:
```

```bash
cd infra
cp .env.example .env        # then fill in the passwords
docker compose up -d
docker ps                   # wait until oracle-alp shows (healthy) — first start takes a few minutes
```

### 12.4 Create the database user (first time only)

Connect as `SYSTEM` to `FREEPDB1` (in SQL Developer or `sqlplus`) and run the user script from the lab template. It creates `ALP_DEV` with its quota and privileges. Then either:
- **Option A (lab database with sample data):** in VS Code, open `db/00-run-all.sql`, choose the connection `ALP_DEV @ FREEPDB1` and press **F5**; or
- **Option B (application):** just start the back end. Flyway creates the schema.

Use one option per schema, not both. If you want both, use two users, for example `ALP_DEV` for the lab and `BIONS_APP` for the app.

### 12.5 Ports used locally

| Port | Service |
| --- | --- |
| 1521 | Oracle |
| 8080 | Back end (Spring Boot) |
| 5173 | Front end (Vite dev server) |
| 8180 | Keycloak |
| 8025 / 1025 | Mailpit web / SMTP |

### 12.6 Run the back end

`backend/src/main/resources/application-dev.yml` (simplified):

```yaml
spring:
  datasource:
    url: jdbc:oracle:thin:@//localhost:1521/FREEPDB1
    username: ALP_DEV
    password: ${DB_PASSWORD}
  jpa:
    open-in-view: false
    hibernate.ddl-auto: validate       # Flyway creates tables; Hibernate only checks them
  flyway:
    locations: classpath:db/migration,classpath:db/dev
  security.oauth2.resourceserver.jwt.issuer-uri: http://localhost:8180/realms/bions
  mail: { host: localhost, port: 1025 }
bions:
  environment: DEV                      # DEV | TEST | PAPER_PROD (same codes as the database)
  files.root: ./data/files
```

```bash
cd backend
export DB_PASSWORD=...                 # Windows PowerShell: $env:DB_PASSWORD="..."
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

Then open http://localhost:8080/swagger-ui.html and http://localhost:8080/actuator/health.

### 12.7 Run the front end

```bash
cd frontend
npm install
npm run gen:api        # generates src/shared/api/schema.d.ts from http://localhost:8080/v3/api-docs
npm run dev            # opens http://localhost:5173
```

Log in as `rina` (password from the realm file). You should see the home screen with the simulation ribbon.

---

## 13. Project folder structure

```
bions/
├── frontend/                     React + TypeScript app
│   ├── src/
│   │   ├── app/                  App shell, routes, providers (Query, i18n, auth)
│   │   ├── features/             One folder per business area
│   │   │   ├── trading/          Order ticket, order list, order detail
│   │   │   ├── portfolio/        Holdings, performance
│   │   │   ├── funding/          Top-up, withdraw (virtual)
│   │   │   ├── market/           Stock page, watchlist, charts
│   │   │   ├── research/         Research list and reader
│   │   │   ├── ai/               AI chat with sources
│   │   │   ├── community/        Feed, post, profile
│   │   │   ├── support/          Help and cases
│   │   │   └── staff/            Staff console (moderation, ops) — separate route, role-protected
│   │   ├── shared/               ui/ (buttons, tokens), api/ (generated client), format.ts, i18n/
│   │   └── main.tsx
│   ├── capacitor.config.ts
│   └── tests/e2e/                Playwright tests
│
├── backend/                      Java 25 + Spring Boot 4
│   ├── src/main/java/id/bions/
│   │   ├── identity/ consent/ market/ ledger/ portfolio/ trading/
│   │   ├── documents/ community/ moderation/ research/ ai/
│   │   ├── notification/ support/ ops/
│   │   └── shared/               money, time, errors, idempotency, security
│   ├── src/main/resources/
│   │   ├── db/migration/         Flyway V1__…, V2__…, R__…
│   │   ├── db/dev/               Dev-only seed data
│   │   ├── reports/              JasperReports templates
│   │   └── application*.yml
│   └── src/test/java/…           Unit and integration tests
│
├── db/                           Lab scripts 00–07 (generated; do not edit by hand)
├── docs/                         ERD PDFs, data dictionary, this guide
├── tools/                        Schema definition and generators (ERD, SQL, PDF)
├── infra/                        docker-compose.yml, keycloak/, nginx/
└── .github/workflows/            CI pipelines
```

---

## 14. Business rules you must never break

These rules protect the money logic. Every pull request that touches trading, ledger or portfolio code is reviewed against this section.

### 14.1 Simulation only

- Accounts are `PAPER` only. Do not add code paths for real money.
- Bank and wallet labels are fictional (`simulated_bank_label`). Never store real account numbers.
- Documents show SIMULATED (`is_simulated = 1`).

### 14.2 The ledger is the single source of truth for cash

- **Never store a balance column and update it.** Cash is always **calculated** from `BNS_LEDGER_ENTRY` lines.
- Every money event is one **journal** with two or more lines. **Total debits = total credits.**
- A `POSTED` journal is **never changed or deleted**. To fix a mistake, post a `REVERSAL` journal that points to the original (`reversal_of_id`).
- Each journal has a unique `event_key` (for example `fill-77`), so the same event can never be booked twice.

Standard journals:

| Event | Debit | Credit |
| --- | --- | --- |
| Starting virtual cash (SEED) | SETTLED_CASH | SEED_OFFSET |
| Top-up (TRANSFER) | SETTLED_CASH | SEED_OFFSET |
| Withdrawal (TRANSFER) | SEED_OFFSET | SETTLED_CASH |
| Buy fill (TRADE) | INVESTMENT_COST (price × qty + fees) | PAYABLE |
| Buy settlement (SETTLEMENT, T+2) | PAYABLE | SETTLED_CASH |
| Sell fill (TRADE) | RECEIVABLE (proceeds − fees) | INVESTMENT_COST (average cost of shares sold), and the difference to/from REALIZED_PNL |
| Sell settlement (SETTLEMENT, T+2) | SETTLED_CASH | RECEIVABLE |

### 14.3 Cash and shares you can use

The run's cash policy is **SETTLED_ONLY**.

```
buying power = withdrawable cash
             = settled cash
             − active buy reservations
             − buy payables not yet settled
             − withdrawals in process
```

- Money from a sale is **not** usable until it settles. Show it as "Hasil jual belum settle" with the date it becomes usable.
- **Sellable shares** = `settled_quantity` − shares reserved by open sell orders.
- **Reserve at submit, not later.** Cash (for a buy) or shares (for a sell) are reserved in the same transaction that creates the order. A withdrawal is checked and held in the same transaction that creates it.
- **Prevent double spending.** At the start of that transaction, lock the run's cash account row (`SELECT … FROM BNS_PAPER_CASH_ACCOUNT WHERE … FOR UPDATE`) or position row. Two requests competing for the same money then run one after the other, never at the same time.
- Use the `version` columns (`@Version`) on `BNS_TRADE_ORDER`, `BNS_POSITION` and `BNS_ORDER_RESERVATION`. Two updates to the same row then fail safely instead of overwriting each other.

### 14.4 Order life cycle

```
            ┌────────── market closed ──────────┐
 submit ──► │ QUEUED ─(session opens, recheck)─►│
            └───────────────────────────────────┘
                 │                         │ recheck fails
                 ▼                         ▼
           PENDING_ACK ──► WORKING ──► PARTIALLY_FILLED ──► FILLED
                 │            │               │
                 │            ├──► CANCELED ◄─┤   (cancel confirmed; fills kept)
                 │            ├──► EXPIRED ◄──┤   (end of DAY; fills kept)
                 └──► REJECTED                │
         any open state ──► UNKNOWN ──(reconciled)──► last real state
```

| From | Allowed next states |
| --- | --- |
| QUEUED | PENDING_ACK, REJECTED, CANCELED |
| PENDING_ACK | WORKING, REJECTED, UNKNOWN |
| WORKING | PARTIALLY_FILLED, FILLED, CANCELED, EXPIRED, UNKNOWN |
| PARTIALLY_FILLED | PARTIALLY_FILLED, FILLED, CANCELED, EXPIRED, UNKNOWN |
| UNKNOWN | the reconciled state (WORKING, PARTIALLY_FILLED, FILLED, CANCELED, REJECTED, EXPIRED) |
| FILLED, CANCELED, REJECTED, EXPIRED | none (final) |

- Every change **adds** a row to `BNS_ORDER_EVENT` (with the next `sequence_no`) **and** updates `trade_order.status` in the same transaction.
- A cancel that arrives after a full fill is recorded as `CANCEL_REJECTED`, and the order stays FILLED.
- When an order reaches a final state, release its reservation (`status = RELEASED`).
- If the result is unclear (time-out), set `UNKNOWN` with `uncertain_since`, `last_confirmed_status` and `uncertainty_reason_code`. Never guess the result.

### 14.5 Trading rules come from data, not from code

- **Lot size, price steps, price limits and settlement days** come from the `BNS_INSTRUMENT_RULE` version that was valid when the order was placed. The order stores `instrument_rule_id`.
- **Fees** come from the `BNS_FEE_SCHEDULE` version stored on the order. Save each fee line with its calculation (`calculation_detail`).
- **Trading days and settlement days** come from `BNS_TRADING_SESSION` (`is_settlement_day`). **T+2 means two settlement days**, not two calendar days. Weekends and holidays are skipped.
- **Order-accepting phases** come from `BNS_SESSION_PHASE.accepts_orders`.

### 14.6 Idempotency (doing things once)

| Request or event | Unique key |
| --- | --- |
| Place order | `trade_order.client_order_key` (unique per account) ← `Idempotency-Key` header |
| Top-up / withdraw | `paper_transfer.idempotency_key` ← `Idempotency-Key` header |
| Ledger journal | `ledger_journal.event_key` |
| Execution | `execution_fill.execution_key` |
| Order event | `order_event.event_key` |
| Notification | `notification.dedupe_key` |
| Outbox event | `outbox_event.dedupe_key` |

When the same key arrives again, **return the original result**. Do not return an error, and do not create a second record.

### 14.7 Consent, community, AI and operations

- **Consent:** before using personal data for a purpose (`PORTFOLIO_AI`, `WONDR_IDENTITY_SHARE` …), read the **latest** `BNS_CONSENT_EVENT` for that user and purpose. Only `GRANT` (or `ACCEPT` for terms) allows it. Revoking takes effect immediately.
- **Community:**
  - Posts are edited by adding a new `BNS_POST_REVISION`.
  - Reports and moderation decisions always point to the **exact revision** the person saw.
  - Treat `body` as untrusted: sanitise on the server and render safely in the UI.
- **Moderation by the system** (`actor_type = SYSTEM`) needs a `policy_version` and an automated flag as evidence.
- **AI citations** point to exactly one source each (see section 9).
- **Kill switches:**
  - Check `BNS_SERVICE_CONTROL_EVENT` (ORDER_SUBMISSION, SIMULATED_TRANSFERS, AI, COMMUNITY_POSTING, UPLOADS, MARKET_DATA) before each matching action.
  - Check `BNS_AI_CAPABILITY_EVENT` before each AI capability.
  - If a feature is switched off, return a clear message such as "Order submission is paused. Try again later."
- **Audit:** role grants, setting changes, kill switches and data exports write a `BNS_AUDIT_EVENT` row.

---

## 15. API guide

### 15.1 Basic rules

| Topic | Rule |
| --- | --- |
| Base path | `/api/v1/…` (a breaking change means `/api/v2`) |
| Format | JSON, `camelCase` field names |
| Auth | `Authorization: Bearer <access token>` on every call except health |
| Money | Send as a **string** (`"5000.00"`) to avoid rounding errors in JavaScript; the currency is always IDR |
| Time | ISO-8601 UTC: `"2026-03-02T03:15:03Z"`; business dates as `"2026-03-02"` |
| IDs | Numbers, as stored in Oracle |
| Lists | `?page=0&size=20&sort=createdAt,desc`; the response has `content`, `page`, `size`, `totalElements` |
| Create requests that move money or place orders | Must send an `Idempotency-Key` header (UUID) |
| Errors | RFC 9457 "problem details" (Spring `ProblemDetail`), see below |

### 15.2 Example: place an order

```http
POST /api/v1/orders
Authorization: Bearer eyJ…
Idempotency-Key: 3f2c8a3e-6a8b-4c1e-9a0e-5c5f2d1b7e44
Content-Type: application/json

{
  "accountId": 501,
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

{
  "orderId": 1001,
  "status": "WORKING",
  "sessionDate": "2026-03-02",
  "expiresAt": "2026-03-02T09:00:00Z",
  "reservedCash": "5007500.00",
  "createdAt": "2026-03-02T03:14:59Z"
}
```

### 15.3 Example error

```http
HTTP/1.1 422 Unprocessable Content
Content-Type: application/problem+json

{
  "type": "https://bions.example/problems/insufficient-buying-power",
  "title": "Not enough buying power",
  "status": 422,
  "detail": "This order needs Rp5.007.500 but your buying power is Rp4.200.000.",
  "code": "INSUFFICIENT_BUYING_POWER",
  "traceId": "c-77f1…"
}
```

`detail` is safe to show to customers. `code` is for the app's logic. **Never put stack traces or SQL in error responses.**

### 15.4 Main endpoints (MVP)

| Area | Endpoints |
| --- | --- |
| Me | `GET /me`, `PUT /me/preferences`, `GET /me/consents`, `POST /me/consents` |
| Onboarding | `POST /applications`, `GET /applications/{id}`, `POST /risk-assessments` |
| Accounts | `GET /accounts`, `GET /accounts/{id}/cash` (buying power, withdrawable, unsettled), `POST /accounts/{id}/runs` (reset portfolio) |
| Funding | `POST /accounts/{id}/transfers` (TOP_UP / WITHDRAW), `GET /accounts/{id}/transfers` |
| Market | `GET /instruments?query=`, `GET /instruments/{id}`, `GET /instruments/{id}/quote`, `GET /instruments/{id}/bars?from=&to=`, `GET /market/indices`, `GET /market/sessions/today` |
| Watchlists | `GET/POST /watchlists`, `POST/DELETE /watchlists/{id}/items` |
| Orders | `POST /orders`, `GET /orders?accountId=&status=`, `GET /orders/{id}` (with events and fills), `POST /orders/{id}/cancel` |
| Portfolio | `GET /accounts/{id}/positions`, `GET /accounts/{id}/performance` |
| Documents | `GET /accounts/{id}/documents`, `GET /documents/{id}/file` |
| Research | `GET /research`, `GET /research/{id}`, `GET /research/{id}/versions/{v}` |
| AI | `POST /ai/conversations`, `POST /ai/conversations/{id}/messages`, `GET /ai/conversations/{id}`, `POST /ai/runs/{id}/feedback` |
| Community | `GET /feed`, `POST /posts`, `PUT /posts/{id}` (new revision), `POST /posts/{id}/reactions`, `POST /posts/{id}/reports`, `GET/PUT /profiles/{handle}`, `POST /profiles/{handle}/follow` |
| Notifications | `GET /notifications`, `POST /notifications/{id}/read`, `PUT /me/notification-preferences` |
| Support | `POST /support/cases`, `GET /support/cases`, `POST /support/cases/{id}/messages` |
| Staff | `/staff/moderation/…`, `/staff/support/…`, `/staff/research/…`, `/staff/ops/service-controls`, `/staff/ai/capabilities`, all role-protected |

The full contract is always the live OpenAPI file at `/v3/api-docs`.

---

## 16. Coding rules

### 16.1 General

- **Small pull requests** (under about 400 changed lines) with a clear title.
- **Names say what things are:** `calculateBuyingPower()`, not `calc()`.
- **No secrets in code or Git.** Use environment variables or `.env`, which is git-ignored.
- **No personal data in logs.** Log IDs, not names, e-mails or phone numbers.
- **Comments explain why, not what.**

### 16.2 Java

- Formatting: Google Java Format or the IntelliJ default, checked by Spotless in CI.
- Use `record` for request/response objects.
- Use constructor injection (`final` fields), never field injection with `@Autowired`.
- Money: `BigDecimal` only. Compare with `compareTo`, not `equals`. Round only where the fee schedule says, using the rounding mode it specifies.
- Time: inject a `java.time.Clock` bean so tests can control "now". Never call `Instant.now()` directly in business code.
- Exceptions: throw clear business exceptions (`InsufficientBuyingPowerException`). One `@RestControllerAdvice` turns them into `ProblemDetail` responses.
- `spring.jpa.open-in-view=false`. Load what you need inside the service transaction.

### 16.3 TypeScript / React

- `strict: true` in `tsconfig.json`. No `any` unless there is a comment explaining why.
- ESLint + Prettier, checked in CI.
- Components: one component per file, `PascalCase.tsx`. Hooks start with `use`.
- Put API calls in `features/<area>/api.ts` as TanStack Query hooks (`useOrders`, `usePlaceOrder`).
- Every user-visible string goes through `t()`. Add keys to both `id.json` and `en.json`.

### 16.4 SQL

- Uppercase keywords, lowercase names, named constraints.
- Bind variables only.
- No `SELECT *` in application code.
- Do not put `&` in SQL scripts (SQL Developer treats it as a prompt).
- Do not put a comment after `;` on the same line (it breaks SQL*Plus).

---

## 17. Testing

### 17.1 What to test where

| Level | Tool | What | Example |
| --- | --- | --- | --- |
| Unit (back end) | JUnit 5 + Mockito | Pure business rules | Fee calculation; T+2 date over a weekend and holiday; order state transitions; buying-power formula |
| Integration (back end) | Spring Boot Test + **Testcontainers (Oracle Free)** | Real SQL, real constraints, real transactions | Two concurrent buys competing for the same cash: only one succeeds; settlement posted twice books once |
| API contract | Spring MockMvc / RestTestClient | Status codes, JSON shape, errors | Same `Idempotency-Key` returns the same order |
| Unit (front end) | Vitest + React Testing Library | Components and hooks | Order ticket rejects 150 shares (not a lot multiple) |
| End-to-end | **Playwright** | The 7 customer journeys in a real browser | Sell → settle (fast-forward) → withdraw; consent withdrawal stops the portfolio AI |
| Data checks | SQL | `SELECT * FROM BNS_CEK_VALIDASI` returns no rows | Runs after integration tests |

### 17.2 Must-have test cases (from the prototype test suite)

1. Sale proceeds cannot be used to buy or withdraw before settlement.
2. Only settled cash counts as buying power.
3. A buy and a withdrawal competing for the same cash: only one succeeds.
4. Posting the same settlement twice changes nothing.
5. T+2 skips weekends and holidays.
6. A partially filled DAY order expires at close and keeps its fills.
7. A cancel after a full fill becomes CANCEL_REJECTED (both normal and race cases).
8. A queued order is re-checked at the open and rejected if no longer valid.
9. A lost acknowledgement plus a retry does not create a duplicate order.
10. Statement fees equal the sum of the fill charges.

### 17.3 Commands

```bash
# back end
cd backend && ./mvnw verify            # unit + integration tests (needs Docker for Testcontainers)

# front end
cd frontend && npm run lint && npm test
npx playwright test                    # e2e; start back end and front end first
```

**Test data:** use the fictional seed data (Rina, Budi, Sari; BNSA …). Never use real customer data, even in test environments.

---

## 18. Git, reviews and "done"

### 18.1 Branches

- `main` is always deployable. You cannot push directly to it.
- Create a branch per task: `feat/order-cancel`, `fix/t2-holiday`, `chore/upgrade-boot-4.2.1`.
- Write commit messages in the imperative: `Add cancel endpoint for working orders`.

### 18.2 Pull request checklist

- [ ] The feature matches the ERD meaning of the tables it uses (checked in the MVP PDF).
- [ ] Section 14 rules are respected (ledger, reservations, idempotency, state machine).
- [ ] Tests are added or updated, and CI is green.
- [ ] A Flyway migration is added if the schema changed (never edit old ones). ERD and dictionary are regenerated.
- [ ] No secrets, no personal data in logs, no real account numbers.
- [ ] UI strings are translated (id + en), and the screen works at 1.5× text size.
- [ ] The OpenAPI file and front-end client are regenerated if the API changed.
- [ ] One reviewer approved. For ledger/trading/security code, two reviewers.

### 18.3 Definition of done

A task is **done** when:
- it is merged to `main`;
- it is deployed to TEST;
- it passes its tests and the e2e journey it belongs to;
- it is documented (API docs, and this guide if a rule changed);
- the product owner has seen it work.

---

## 19. Environments, CI/CD and monitoring

### 19.1 Environments

These use the same codes as the database (`environment` columns):

| Code | Purpose | Data |
| --- | --- | --- |
| `DEV` | Your computer | Seed data, reset any time |
| `TEST` | Shared testing, demos to the team | Seed + generated test data (50,000 orders) |
| `PAPER_PROD` | The live paper-trading service for customers | Real users, **virtual money only** |

### 19.2 Continuous integration (GitHub Actions)

Every pull request runs:
1. **Back end:** build with Java 25, run Spotless, then `./mvnw verify` (unit + Testcontainers integration tests).
2. **Front end:** `npm ci`, `npm run lint`, `npm test`, `npm run build`.
3. **End-to-end:** start everything with Docker Compose and run Playwright on the key journeys (on `main` and nightly).
4. **Security:** dependency scanning (Dependabot / OWASP Dependency-Check) and secret scanning.

Merging to `main`:
- builds Docker images for the back end and front end (`bions-api`, `bions-web`);
- pushes them to the registry;
- deploys to TEST.

Deploying to `PAPER_PROD` is a manual approval step.

### 19.3 Deployment shape

- **`bions-web`:** Nginx serving the built React files, plus HTTPS, plus routing `/api/*` to the back end.
- **`bions-api`:** the Spring Boot app as a container (built with `./mvnw spring-boot:build-image` or a Dockerfile).
- **Database:** Oracle, managed separately, with backups.
- **Configuration:** set through environment variables. Secrets come from the platform's secret store.

### 19.4 Monitoring

| What | How |
| --- | --- |
| Is it up? | `/actuator/health` (database, disk, Keycloak reachability) |
| Metrics | Micrometer → Prometheus → Grafana dashboards: request rate, errors, response time, orders per minute, fills, outbox backlog |
| Logs | Structured JSON logs with a `traceId`; no personal data |
| Data correctness | A job runs `BNS_CEK_VALIDASI` every hour and alerts if it returns rows |
| Incidents | Record them in `BNS_INCIDENT` / `BNS_INCIDENT_EVENT`; use service kill switches to limit damage |

---

## 20. Glossary

| Word | Meaning |
| --- | --- |
| **API / REST** | The way the app talks to the server: URLs plus JSON |
| **SPA** | Single-page app: the browser loads the app once, then only data moves |
| **DTO / record** | A simple object for sending data in or out of the API |
| **Entity** | A Java class mapped to a database table |
| **Transaction** | A group of database changes that all succeed or all fail together |
| **Optimistic locking** | Each row has a `version`. An update fails if someone else changed the row first. |
| **`SELECT … FOR UPDATE`** | Locks a row until the transaction ends, so others wait |
| **Idempotency** | Doing the same request twice has the same effect as doing it once |
| **Migration (Flyway)** | A numbered SQL file that changes the database in a controlled way |
| **JWT / access token** | A signed proof of login sent with each API call |
| **PKCE** | A safe login flow for apps that cannot keep a secret (browser, phone) |
| **Outbox** | A table of events saved with the business change and sent afterwards |
| **Kill switch** | A setting that turns a feature off quickly during problems |
| **Paper trading** | Practice trading with virtual money |
| **Paper run** | One simulation session with its own cash, orders and holdings |
| **Lot** | 100 shares (the minimum trading unit) |
| **Price step (tick)** | The smallest allowed price change for a price band |
| **Auto-reject limits** | The highest and lowest prices an order may have today |
| **Limit order** | Buy or sell at this price or better |
| **Fill** | An execution of all or part of an order |
| **Reservation** | Cash or shares held while an order is open |
| **T+2 settlement** | Cash and shares are finally exchanged two settlement days after the trade |
| **Double-entry ledger** | Every money movement is written as equal debits and credits |
| **Embedding / vector search** | Turning text into numbers so similar passages can be found quickly |
| **Citation** | A link from an AI claim to its exact source |

The PDF data dictionary has a longer glossary and explains every table and column.

---

## 21. Troubleshooting

| Problem | Likely cause | Fix |
| --- | --- | --- |
| `ORA-12541: Cannot connect. No listener at host localhost port 1522` | Wrong port | The container listens on **1521**. Fix the connection or JDBC URL. Check with `docker ps`. |
| `ORA-12514` (service not known) | Wrong service name | Use `FREEPDB1` (a service name, not a SID): `@//localhost:1521/FREEPDB1` |
| Oracle container is not `(healthy)` | Still starting (the first start takes several minutes) | Wait; check `docker logs oracle-alp` |
| `ORA-02290: check constraint violated` | Data breaks a CHECK rule, e.g. a wrong status value or `account_mode` not PAPER | Read the constraint name in the message and look it up in the data dictionary |
| `ORA-02291: parent key not found` | A foreign key points to a row that does not exist | Insert the parent first, or fix the ID |
| `ORA-00001: unique constraint violated` on `client_order_key` | The same idempotency key was reused | That is expected: return the existing order instead of failing |
| SQL Developer asks for a value when running a script | A `&` in the script | Remove `&` or run `SET DEFINE OFF` first |
| Flyway: "checksum mismatch" | Someone edited an applied migration | Undo the edit and put the change in a new migration (in DEV only, you may run `flyway repair`) |
| Hibernate: "Schema-validation: missing column" | Entity and migration differ | Add a migration or fix the entity mapping |
| 401 Unauthorized from the API | Missing, expired or wrong-issuer token | Log in again; check `issuer-uri` matches Keycloak's URL exactly |
| 403 Forbidden | The user lacks an active role, or the role expired | Check `BNS_USER_ROLE` (`revoked_at`, `valid_from`, `expires_at`) |
| CORS error in the browser | The dev server origin is not allowed | Allow `http://localhost:5173` in the back-end CORS config (DEV only) |
| Testcontainers fails to start | Docker is not running, or too little memory | Start Docker; give it at least 4 GB RAM |

---

## 22. Versions and updates

| Component | Our version | Update rule |
| --- | --- | --- |
| Java | 25 LTS | Stay on LTS releases |
| Spring Boot | 4.2.x | Take patch releases monthly; plan minor upgrades (4.3 …) before the current line's free support ends |
| Spring AI | 2.x, matching the Spring Boot version | Upgrade together with Spring Boot; read the upgrade notes |
| React | 19.x | Patch releases freely; test before minor upgrades |
| Node.js | 24 LTS | Stay on LTS releases |
| Oracle | AI Database 26ai (Free 23.26.x locally) | Follow the lab / DBA team |
| Keycloak, Nginx, Mailpit | Latest stable images, pinned by tag in Compose | Update monthly; pin exact tags before going live |

Dependabot opens update pull requests automatically. Always read the release notes before merging a major or minor upgrade.

---

*Questions or corrections? Open an issue with the label `docs`, or update this guide in a pull request. Keep it simple and keep it true.*
