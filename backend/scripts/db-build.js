/**
 * `npm run db:build -- --yes` and `npm run db:build:test` — rebuild the schema from database_template/db.
 *
 * It runs the same three commands as step 4 of the root README, with the user and password from the
 * env file (.env or .env.test), so you never type the password on the command line:
 *   1. remove the old copy of the SQL files inside the Oracle container
 *   2. copy database_template/db into the container
 *   3. run 00-run-all.sql with SQL*Plus (NLS_LANG set, so text such as "—" is stored correctly)
 *
 * Add `--reference` to run 00-run-reference.sql instead: only the reference data (roles, calendar,
 * instruments, policies), no demo users or orders (developer guide D17). Then create the first
 * operator with `npm run staff:create`.
 *
 * Safety:
 * - Only for BIONS_ENV=DEV or TEST, never production. Rebuilding DELETES all data in the schema.
 * - For DEV you must add `--yes` (your own test orders are lost). The TEST schema is meant to be rebuilt.
 * - Prints the SQL*Plus output (row counts) and fails when it contains ORA- or SP2- errors.
 *   The password is never printed.
 *
 * Needs Docker and the Oracle container (ORACLE_CONTAINER, default "oracle-alp").
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../src/config.js';

const SQL_DIR = fileURLToPath(new URL('../../database_template/db', import.meta.url));
const IN_CONTAINER = '/tmp/bns_db';

/** Runs docker with the given arguments; throws with a short message when it fails. */
function docker(args, { input, step }) {
  const result = spawnSync('docker', args, { input, encoding: 'utf8' });
  if (result.error) throw new Error(`${step}: could not start docker (${result.error.message}). Is Docker Desktop running?`);
  if (result.status !== 0) throw new Error(`${step} failed: ${(result.stderr || result.stdout).trim()}`);
  return result.stdout;
}

function main() {
  const config = loadConfig(process.env);
  if (!['DEV', 'TEST'].includes(config.bionsEnv) || config.isProduction) {
    throw new Error('db:build only runs with BIONS_ENV=DEV or TEST and a non-production NODE_ENV.');
  }
  if (config.bionsEnv === 'DEV' && !process.argv.includes('--yes')) {
    throw new Error(`This deletes all data in ${config.db.user} and rebuilds it. Run again with: npm run db:build -- --yes`);
  }
  const container = process.env.ORACLE_CONTAINER || 'oracle-alp';
  const { user, password, connectString } = config.db;
  const referenceOnly = process.argv.includes('--reference');
  const runFile = referenceOnly ? '00-run-reference.sql' : '00-run-all.sql';

  console.log(`Rebuilding schema ${user} in container ${container} with ${runFile} ...`);
  docker(['exec', '-u', 'root', container, 'rm', '-rf', IN_CONTAINER], { step: 'Remove the old SQL copy' });
  docker(['cp', SQL_DIR, `${container}:${IN_CONTAINER}`], { step: 'Copy the SQL files' });
  // The connect string is passed on stdin (CONNECT), not as an argument, so it never shows in a process list.
  const script = `CONNECT ${user}/"${password}"@${connectString}\n@${runFile}\nEXIT\n`;
  const output = docker(
    ['exec', '-i', '-w', IN_CONTAINER, '-e', 'NLS_LANG=AMERICAN_AMERICA.AL32UTF8', container, 'sqlplus', '-s', '/nolog'],
    { input: script, step: `Run ${runFile}` },
  );
  const lines = output.split('\n');
  const errors = lines.filter((line) => /\b(ORA|SP2)-\d+/.test(line));
  if (errors.length) {
    throw new Error(`The build printed ${errors.length} error line(s), first: ${errors[0].trim()}`);
  }
  // Both run files end with one "BNS_<TABLE>   <rows>" line per table.
  const counts = lines.map((line) => line.match(/^(BNS_\w+)\s+(\d+)\s*$/)).filter(Boolean);
  const rows = counts.reduce((sum, match) => sum + Number(match[2]), 0);
  console.log(`Done: ${user} rebuilt without ORA-/SP2- errors: ${counts.length} tables, ${rows.toLocaleString('en-US')} rows.`);
  if (referenceOnly) {
    const npmScript = config.bionsEnv === 'TEST' ? 'staff:create:test' : 'staff:create';
    console.log(`Reference data only, no users. Next: npm run ${npmScript} -- --username <name> --role ADMIN --reason "<why>"`);
  } else {
    console.log(config.bionsEnv === 'TEST' ? 'Next: npm run seed:test' : 'Next: npm run seed:dev');
  }
}

try {
  main();
} catch (error) {
  console.error(`db:build failed: ${error.message}`);
  process.exitCode = 1;
}
