/**
 * `npm run check:data` (or `npm run check:data:test`) — looks for broken business data. Read-only.
 *
 * Two kinds of checks:
 * 1. The database's own view `bns_cek_validasi` (22 rules written in SQL; healthy data = 0 rows).
 * 2. A few checks written here in JavaScript, on purpose a second, independent way, so a mistake
 *    in the view cannot hide a problem:
 *    - every POSTED journal has at least 2 lines and debit = credit;
 *    - no DRAFT journal written by the app is left behind (the app posts a journal in the same
 *      transaction it writes it; the seed's demo DRAFT journal is not counted);
 *    - a journal is reversed at most once, and only a POSTED, non-reversal journal is reversed;
 *    - every open order has an ACTIVE hold, and every ACTIVE hold belongs to an open order
 *      (UNKNOWN orders keep their hold until they are reconciled, see TRADE-15).
 *
 * Prints at most 20 problems per check. Exit code 0 = no problems, 1 = problems or an error.
 * Never changes data: the whole run is one READ ONLY transaction.
 */
import { loadConfig } from '../src/config.js';
import { createDatabase } from '../src/db/oracle.js';
import { createSilentLogger } from '../src/shared/logger.js';

const SHOW_AT_MOST = 20;

/** Each check: a name and a query that returns one row per problem (columns KUNCI and DETAIL). */
const JS_CHECKS = [
  {
    name: 'POSTED journal does not balance or has fewer than 2 lines',
    sql: `SELECT CAST(j.journal_id AS VARCHAR2(60)) AS kunci,
                 COUNT(e.ledger_entry_id) || ' line(s), debit ' ||
                 NVL(SUM(CASE WHEN e.side = 'DEBIT' THEN e.amount END), 0) || ' vs credit ' ||
                 NVL(SUM(CASE WHEN e.side = 'CREDIT' THEN e.amount END), 0) AS detail
            FROM bns_ledger_journal j
            LEFT JOIN bns_ledger_entry e ON e.journal_id = j.journal_id
           WHERE j.status = 'POSTED'
           GROUP BY j.journal_id
          HAVING COUNT(e.ledger_entry_id) < 2
              OR NVL(SUM(CASE WHEN e.side = 'DEBIT' THEN e.amount END), 0)
              <> NVL(SUM(CASE WHEN e.side = 'CREDIT' THEN e.amount END), 0)`,
  },
  {
    name: 'DRAFT journal left behind',
    sql: `SELECT CAST(journal_id AS VARCHAR2(60)) AS kunci, event_key || ' created ' || TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS detail
            FROM bns_ledger_journal
           WHERE status = 'DRAFT'
             AND journal_id >= 1001 -- seed rows (ids below 1000) include one DRAFT example on purpose`,
  },
  {
    name: 'Bad reversal',
    sql: `SELECT CAST(r.journal_id AS VARCHAR2(60)) AS kunci,
                 'reverses ' || r.reversal_of_id || ' (' || o.status || ', ' || o.event_type || ')' AS detail
            FROM bns_ledger_journal r
            JOIN bns_ledger_journal o ON o.journal_id = r.reversal_of_id
           WHERE r.event_type <> 'REVERSAL' OR o.status <> 'POSTED' OR o.event_type = 'REVERSAL'
          UNION ALL
          SELECT CAST(reversal_of_id AS VARCHAR2(60)), 'reversed ' || COUNT(*) || ' times'
            FROM bns_ledger_journal
           WHERE reversal_of_id IS NOT NULL
           GROUP BY reversal_of_id
          HAVING COUNT(*) > 1`,
  },
  {
    name: 'Open order without an ACTIVE hold, or an ACTIVE hold on a closed order',
    sql: `SELECT CAST(o.order_id AS VARCHAR2(60)) AS kunci, o.status || ' order, hold ' || NVL(r.status, 'missing') AS detail
            FROM bns_trade_order o
            LEFT JOIN bns_order_reservation r ON r.order_id = o.order_id
           WHERE (o.status IN ('QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'UNKNOWN') AND NVL(r.status, 'NONE') <> 'ACTIVE')
              OR (o.status NOT IN ('QUEUED', 'PENDING_ACK', 'WORKING', 'PARTIALLY_FILLED', 'UNKNOWN') AND r.status = 'ACTIVE')`,
  },
];

function printProblems(title, rows) {
  console.log(`${rows.length === 0 ? 'ok  ' : 'FAIL'} ${title}${rows.length ? ` (${rows.length})` : ''}`);
  for (const row of rows.slice(0, SHOW_AT_MOST)) console.log(`       ${row.KUNCI}: ${row.DETAIL}`);
  if (rows.length > SHOW_AT_MOST) console.log(`       ... and ${rows.length - SHOW_AT_MOST} more`);
}

async function main() {
  const config = loadConfig(process.env);
  console.log(`Checking data as ${config.db.user} (BIONS_ENV=${config.bionsEnv}) ...`);
  const db = await createDatabase(config.db, createSilentLogger());
  let problems = 0;
  try {
    await db.withConnection(async (connection) => {
      await connection.execute('SET TRANSACTION READ ONLY');
      try {
        const view = await connection.execute(
          'SELECT aturan, tabel, kunci, detail FROM bns_cek_validasi ORDER BY aturan, tabel, kunci',
        );
        const byRule = Map.groupBy(view.rows, (row) => `${row.ATURAN} (${row.TABEL})`);
        printProblems('bns_cek_validasi view', view.rows);
        for (const [rule, rows] of byRule) printProblems(`  rule ${rule}`, rows);
        problems += view.rows.length;

        for (const check of JS_CHECKS) {
          const { rows } = await connection.execute(check.sql);
          printProblems(check.name, rows);
          problems += rows.length;
        }
      } finally {
        await connection.rollback(); // ends the read-only transaction
      }
    });
  } finally {
    await db.close(0);
  }
  console.log(problems === 0 ? 'Data check passed: no problems found.' : `Data check FAILED: ${problems} problem row(s).`);
  if (problems > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(`Data check failed: ${error.code ?? ''} ${error.message}`.trim());
  process.exitCode = 1;
});
