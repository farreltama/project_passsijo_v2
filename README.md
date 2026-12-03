# BIONS paper trading: start here

BIONS is a paper-trading app (all money and trades are simulated) built on **Oracle** and **Node.js / Express**.

| Folder | What is inside | Read more |
| --- | --- | --- |
| `database_template/` | The database: 116 `BNS_` tables, sample data, reports, tests (SQL), and the generator that writes them | [`database_template/README.md`](database_template/README.md) (Indonesian) |
| `backend/` | The API and the background worker (prices, matching, settlement) | [`backend/README.md`](backend/README.md) |
| `log*.md` | What was built in each backend slice, commit by commit | `log.md`, `log-b1.md`, `log-b2.md` |

This page takes you from an empty computer to a running app in about 30 minutes; most of that is the first Oracle download. Steps 3–7 were tested from zero in a brand-new schema on Windows 11 with PowerShell 7 (3 December 2026). The `docker run` command in step 2 uses the same image and settings as the tested container.

---

## 1. Install the tools

| Tool | Version | Why |
| --- | --- | --- |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | any recent | Runs the Oracle database |
| [Node.js](https://nodejs.org/) | 24 or newer | Runs the backend |
| Git | any | Gets the code |
| VS Code + an Oracle SQL extension | optional | Only if you prefer running SQL with F5 (step 4, option B) |

## 2. Start Oracle in Docker (once)

Pick an admin password for the database (letters and numbers, at least 8 characters). Then:

```powershell
docker run -d --name oracle-alp -p 1521:1521 -e ORACLE_PWD=<ADMIN_PASSWORD> -v oracle-alp-data:/opt/oracle/oradata container-registry.oracle.com/database/free:23.26.4.0-lite
```

- The first start downloads about 2.7 GB and sets up the database. Wait until `docker ps` shows `(healthy)` (a few minutes).
- The volume `oracle-alp-data` keeps your data when the container stops.
- **After a restart of your computer:** start Docker Desktop, then `docker start oracle-alp`.

## 3. Create the database user (once)

The backend uses the schema `PASSSIJO_DEV`. Pick a password for it, then run (PowerShell):

```powershell
@'
ALTER SESSION SET CONTAINER = FREEPDB1;
CREATE USER passsijo_dev IDENTIFIED BY "<DEV_PASSWORD>"
  DEFAULT TABLESPACE users
  TEMPORARY TABLESPACE temp
  QUOTA UNLIMITED ON users;
GRANT CONNECT, RESOURCE TO passsijo_dev;
EXIT;
'@ | docker exec -i oracle-alp sqlplus -s / as sysdba
```

Expected output: `Session altered.`, `User created.`, `Grant succeeded.`. `CONNECT, RESOURCE` is enough: in Oracle 23ai, `RESOURCE` includes creating tables, views and sequences.

## 4. Build the database

This creates all 116 tables, the sample data and the reports. It is safe to run again at any time: it drops and rebuilds everything in the schema (your own test data is lost).

**Option A: command line** (no extra tools). From the project folder:

```powershell
docker exec -u root oracle-alp rm -rf /tmp/bns_db
```

```powershell
docker cp database_template/db oracle-alp:/tmp/bns_db
```

```powershell
"EXIT" | docker exec -i -w /tmp/bns_db -e NLS_LANG=AMERICAN_AMERICA.AL32UTF8 oracle-alp sqlplus -s "passsijo_dev/<DEV_PASSWORD>@localhost:1521/FREEPDB1" "@00-run-all.sql"
```

- The first command removes an older copy; without it, `docker cp` would put the new files in a subfolder and you would run the old ones.
- **Keep `NLS_LANG=AMERICAN_AMERICA.AL32UTF8`.** Without it the script still runs without errors, but text such as `—` is silently stored as `���`.
- It takes a few seconds and ends with a table of row counts: **116 tables, 57,848 rows** in total. Search the output for `ORA-` or `SP2-`: there should be none.

**Option B: VS Code.** Open `database_template/db/00-run-all.sql`, connect as `PASSSIJO_DEV @ localhost:1521/FREEPDB1`, press **F5**.

**Optional checks** (they belong to the database course, see `database_template/README.md`): run `03-test-invalid.sql` (all 13 statements must be rejected) and `06-transaksi.sql` (scenario A commits, scenario B is rejected and rolled back) the same way as `00-run-all.sql`.

## 5. Set up the backend

```powershell
cd backend
```

```powershell
npm ci
```

```powershell
Copy-Item .env.example .env
```

Open `backend/.env` and fill in the three required values:

| Setting | Value |
| --- | --- |
| `DB_PASSWORD` | the `<DEV_PASSWORD>` from step 3 |
| `JWT_SECRET_HEX` | a new random secret: `node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"` |
| `DEV_DEMO_PASSWORD` | a password of at least 15 characters for the demo users |

Then check the connection and give the demo users their password:

```powershell
npm run db:check
```

```powershell
npm run seed:dev
```

`db:check` must say `BNS_ tables found: 116` and `Schema check passed.` `seed:dev` sets the password of `sim.budi`, `sim.sari`, `sim.admin` and the other demo users (and unlocks them). Run it again after every database rebuild.

## 6. Run the app

Open two terminals in `backend`:

```powershell
npm run dev
```

```powershell
npm run worker:dev
```

- The API runs on http://localhost:3000. Try it in the browser at **http://localhost:3000/docs** (Swagger).
- The worker writes prices and fills orders during IDX trading hours (Mon–Thu 09:00–12:00 and 13:30–15:50 WIB; Friday 09:00–11:30 and 14:00–15:50). Outside those hours new orders wait as `QUEUED`.
- To try a buy in Swagger: register, log in, click **Authorize** and paste the `accessToken`, then `POST /api/v1/accounts` and `POST /api/v1/orders`. Opening an account, transfers, orders, cancel and reset need a new `Idempotency-Key` each time (create one with `[guid]::NewGuid()`). The endpoints and the worker are explained in `backend/README.md`.

## 7. Run the tests

```powershell
npm run lint
```

```powershell
npm test
```

`npm test` needs no database. For the Oracle tests, copy `.env.test.example` to `.env.test`, fill it in like `.env`, and set `INTEGRATION_DB_CONFIRM` to the same value as `DB_USER` (a safety switch). Then:

```powershell
npm run test:integration
```

Expected: 91 unit, 51 API and 34 integration tests pass. The integration tests add test users (`it.*`) and orders to the schema; rebuild it (step 4) whenever you want clean data.

---

## Problems and fixes

| Problem | Fix |
| --- | --- |
| `NJS-503 ... could not be established` | Oracle is not running: start Docker Desktop, then `docker start oracle-alp`, and wait for `(healthy)` |
| `npm error ... Could not read package.json` | You are in the project folder; run `cd backend` first |
| Port 3000 is already used by another app | `$env:PORT=3100; npm run dev`, then open http://localhost:3100/docs |
| Login gives 401 for a demo user | Wrong password, or the user is locked after 5 failed tries: run `npm run seed:dev` |
| Register gives 400 `TOO_SHORT` | Passwords need at least 15 characters |
| Text such as `—` shows as `���` | The database was built without `NLS_LANG`: rebuild with the command in step 4 |
| `db:check` finds fewer than 116 tables | Build the database (step 4) |

## Keep secrets out of git

- `backend/.env` and `backend/.env.test` hold passwords and are in `.gitignore`. Never commit them.
- Use placeholders such as `<DEV_PASSWORD>` in anything you commit, including notes and command files.
