/**
 * Business data checks, used by `npm run check:data` and `npm run db:upgrade`. Read-only.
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
 */

/** Each check: a name and a query that returns one row per problem (columns KUNCI and DETAIL). */
export const JS_CHECKS = [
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

/**
 * Runs every check in one READ ONLY transaction.
 * @returns {Promise<{ view: object[], checks: { name: string, rows: object[] }[], problems: number }>}
 *   `view` holds the bns_cek_validasi rows (ATURAN, TABEL, KUNCI, DETAIL).
 */
export async function runDataChecks(connection) {
  await connection.execute('SET TRANSACTION READ ONLY');
  try {
    const view = (await connection.execute('SELECT aturan, tabel, kunci, detail FROM bns_cek_validasi ORDER BY aturan, tabel, kunci')).rows;
    const checks = [];
    for (const check of JS_CHECKS) {
      checks.push({ name: check.name, rows: (await connection.execute(check.sql)).rows });
    }
    return { view, checks, problems: view.length + checks.reduce((sum, check) => sum + check.rows.length, 0) };
  } finally {
    await connection.rollback(); // ends the read-only transaction
  }
}
