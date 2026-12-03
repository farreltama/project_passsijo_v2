/**
 * `npm run check:data` (or `npm run check:data:test`) — looks for broken business data. Read-only.
 *
 * Runs the checks in src/db/dataChecks.js: the database view `bns_cek_validasi` (22 rules in SQL)
 * plus a few independent checks written in JavaScript (journals balance, no DRAFT journal left,
 * reversals are valid, every open order has an ACTIVE hold).
 *
 * Prints at most 20 problems per check. Exit code 0 = no problems, 1 = problems or an error.
 * Never changes data: the whole run is one READ ONLY transaction.
 */
import { loadConfig } from '../src/config.js';
import { runDataChecks } from '../src/db/dataChecks.js';
import { createDatabase } from '../src/db/oracle.js';
import { createSilentLogger } from '../src/shared/logger.js';

const SHOW_AT_MOST = 20;

function printProblems(title, rows) {
  console.log(`${rows.length === 0 ? 'ok  ' : 'FAIL'} ${title}${rows.length ? ` (${rows.length})` : ''}`);
  for (const row of rows.slice(0, SHOW_AT_MOST)) console.log(`       ${row.KUNCI}: ${row.DETAIL}`);
  if (rows.length > SHOW_AT_MOST) console.log(`       ... and ${rows.length - SHOW_AT_MOST} more`);
}

async function main() {
  const config = loadConfig(process.env);
  console.log(`Checking data as ${config.db.user} (BIONS_ENV=${config.bionsEnv}) ...`);
  const db = await createDatabase(config.db, createSilentLogger());
  let result;
  try {
    result = await db.withConnection(runDataChecks);
  } finally {
    await db.close(0);
  }
  printProblems('bns_cek_validasi view', result.view);
  for (const [rule, rows] of Map.groupBy(result.view, (row) => `${row.ATURAN} (${row.TABEL})`)) printProblems(`  rule ${rule}`, rows);
  for (const check of result.checks) printProblems(check.name, check.rows);
  console.log(result.problems === 0 ? 'Data check passed: no problems found.' : `Data check FAILED: ${result.problems} problem row(s).`);
  if (result.problems > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Data check failed: ${error.code ?? ''} ${error.message}`.trim());
  process.exitCode = 1;
});
