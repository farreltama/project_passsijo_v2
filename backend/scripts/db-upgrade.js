/**
 * `npm run db:upgrade` (DEV) and `npm run db:upgrade:test` — upgrade a schema WITHOUT losing data.
 *
 * Use it after pulling changes that touch only the views (05-laporan.sql) or the ledger triggers
 * (08-trigger.sql). It re-runs those two files and then proves nothing else changed:
 *   - the row count of every BNS_ table is the same before and after;
 *   - every view and trigger from the files exists and is VALID (triggers ENABLED);
 *   - the columns this code needs exist (if not, the schema is too old: rebuild it with db:build);
 *   - the data checks (the same as `npm run check:data`) find no problems.
 * See src/db/upgrade.js for the details. New tables or columns still need a full rebuild.
 *
 * Before you run it: stop the API and the worker (npm run dev / npm run worker:dev), otherwise
 * their writes show up as changed row counts and the upgrade reports a failure.
 *
 * Safety: only BIONS_ENV=DEV or TEST with a non-production NODE_ENV. Runs only
 * CREATE OR REPLACE VIEW/TRIGGER statements; any other statement in the files stops it before it
 * starts. No passwords are printed.
 */
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.js';
import { runDataChecks } from '../src/db/dataChecks.js';
import { createDatabase } from '../src/db/oracle.js';
import { upgradeDatabase } from '../src/db/upgrade.js';
import { createSilentLogger } from '../src/shared/logger.js';

const SQL_DIR = fileURLToPath(new URL('../../database_template/db', import.meta.url));

async function main() {
  const config = loadConfig(process.env);
  if (!['DEV', 'TEST'].includes(config.bionsEnv) || config.isProduction) {
    throw new Error('db:upgrade only runs with BIONS_ENV=DEV or TEST and a non-production NODE_ENV.');
  }
  console.log(`Upgrading ${config.db.user} in place (views and triggers only; data is kept) ...`);
  const db = await createDatabase(config.db, createSilentLogger());
  let report;
  let checks;
  try {
    report = await upgradeDatabase(db, { sqlDir: SQL_DIR });
    checks = await db.withConnection(runDataChecks);
  } finally {
    await db.close(0);
  }

  console.log(`Replaced: ${report.replaced.join(', ')}.`);
  console.log(`${report.changedTables.length === 0 ? 'ok  ' : 'FAIL'} row counts unchanged (${report.tables} tables, ${report.rows.toLocaleString('en-US')} rows)`);
  for (const t of report.changedTables) console.log(`       ${t.table}: ${t.before} -> ${t.after} (is the API or the worker still running?)`);
  console.log(`${report.objectProblems.length === 0 ? 'ok  ' : 'FAIL'} views and triggers valid`);
  for (const problem of report.objectProblems) console.log(`       ${problem}`);
  console.log(`${report.schemaMissing.length === 0 ? 'ok  ' : 'FAIL'} columns the code needs`);
  if (report.schemaMissing.length) console.log(`       missing ${report.schemaMissing.join(', ')}: this schema is older than the code; rebuild it (npm run db:build).`);
  console.log(`${checks.problems === 0 ? 'ok  ' : 'FAIL'} data checks${checks.problems ? ` (${checks.problems} problem rows; run npm run check:data for details)` : ''}`);

  const ok = report.ok && checks.problems === 0;
  console.log(ok ? 'Upgrade finished: no data changed and every check passed.' : 'Upgrade FAILED a check (see above).');
  if (!ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`db:upgrade failed: ${error.code ?? ''} ${error.message}`.trim());
  process.exitCode = 1;
});
