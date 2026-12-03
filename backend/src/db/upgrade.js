/**
 * In-place upgrade of an existing schema (developer guide MIG-01, the part we can do safely).
 *
 * The schema has no migration tool: the Python generator in database_template/ is the source of
 * truth and a full build (00-run-all.sql) DELETES all data. Most later changes, however, only touch
 * objects that hold no data and can be replaced at any time:
 *   05-laporan.sql  the report and validation views (CREATE OR REPLACE VIEW)
 *   08-trigger.sql  the ledger lock triggers (CREATE OR REPLACE TRIGGER)
 * This module re-runs exactly those files on a live schema and proves nothing else changed:
 *   1. read both files and refuse any statement other than CREATE OR REPLACE VIEW/TRIGGER
 *      (their trailing SELECTs only display results, so they are skipped) — before running anything;
 *   2. count the rows of every BNS_ table;
 *   3. run the statements;
 *   4. count again: every count must be the same;
 *   5. every view and trigger from the files must exist, be VALID, and triggers ENABLED;
 *   6. the columns the code needs must exist (schemaCheck). If not, the schema is older than this
 *      code and needs a full rebuild: new tables or columns are NOT added here.
 * Stop the API and the worker first, or their writes show up as changed row counts.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { checkSchema } from './schemaCheck.js';
import { splitSqlScript } from './sqlScript.js';

export const REPEATABLE_FILES = ['05-laporan.sql', '08-trigger.sql'];

const ALLOWED = /^CREATE\s+OR\s+REPLACE\s+(VIEW|TRIGGER)\s+(\w+)/i;

/** Reads the files and returns the statements to run, or throws before anything runs. */
export async function planUpgrade(sqlDir, files = REPEATABLE_FILES) {
  const plan = [];
  for (const file of files) {
    for (const statement of splitSqlScript(await readFile(join(sqlDir, file), 'utf8'))) {
      if (/^SELECT\b/i.test(statement.sql)) continue; // display only
      const match = statement.sql.match(ALLOWED);
      if (!match) throw new Error(`${file} line ${statement.line}: only CREATE OR REPLACE VIEW/TRIGGER may run in an upgrade.`);
      plan.push({ file, line: statement.line, type: match[1].toUpperCase(), name: match[2].toUpperCase(), sql: statement.sql });
    }
  }
  return plan;
}

/** Row count of every BNS_ table, as { TABLE: count }. */
export async function countRows(connection) {
  const tables = await connection.execute(`SELECT table_name FROM user_tables WHERE table_name LIKE 'BNS\\_%' ESCAPE '\\' ORDER BY table_name`);
  const counts = {};
  for (const { TABLE_NAME: table } of tables.rows) {
    if (!/^BNS_\w+$/.test(table)) continue; // names come from the dictionary; this only guards the SQL text
    counts[table] = Number((await connection.execute(`SELECT COUNT(*) AS n FROM ${table}`)).rows[0].N);
  }
  return counts;
}

/**
 * @param {{ withConnection: Function }} db
 * @param {{ sqlDir: string, files?: string[] }} options
 * @returns {Promise<object>} a report; `ok` is true only when every check passed
 */
export async function upgradeDatabase(db, { sqlDir, files = REPEATABLE_FILES }) {
  const plan = await planUpgrade(sqlDir, files);
  return db.withConnection(async (connection) => {
    const before = await countRows(connection);
    for (const step of plan) {
      try {
        await connection.execute(step.sql); // DDL commits by itself
      } catch (error) {
        error.message = `${step.file} line ${step.line} (${step.type} ${step.name}): ${error.message}`;
        throw error;
      }
    }
    const after = await countRows(connection);
    const changedTables = Object.keys({ ...before, ...after }).filter((table) => before[table] !== after[table])
      .map((table) => ({ table, before: before[table] ?? null, after: after[table] ?? null }));

    const names = plan.map((step) => step.name);
    const objects = await connection.execute(
      `SELECT o.object_name, o.object_type, o.status, t.status AS trigger_status
         FROM user_objects o
         LEFT JOIN user_triggers t ON t.trigger_name = o.object_name
        WHERE o.object_type IN ('VIEW', 'TRIGGER')
          AND o.object_name IN (${names.map((_, i) => `:n${i}`).join(', ')})`,
      Object.fromEntries(names.map((name, i) => [`n${i}`, name])),
    );
    const found = new Map(objects.rows.map((row) => [row.OBJECT_NAME, row]));
    const objectProblems = plan.flatMap((step) => {
      const row = found.get(step.name);
      if (!row) return [`${step.type} ${step.name} is missing`];
      if (row.STATUS !== 'VALID') return [`${step.type} ${step.name} is ${row.STATUS}`];
      if (step.type === 'TRIGGER' && row.TRIGGER_STATUS !== 'ENABLED') return [`TRIGGER ${step.name} is ${row.TRIGGER_STATUS}`];
      return [];
    });
    const schema = await checkSchema(connection);
    return {
      ok: changedTables.length === 0 && objectProblems.length === 0 && schema.ok,
      files,
      replaced: plan.map((step) => `${step.type} ${step.name}`),
      tables: Object.keys(after).length,
      rows: Object.values(after).reduce((sum, n) => sum + n, 0),
      changedTables,
      objectProblems,
      schemaMissing: schema.missing,
    };
  });
}
