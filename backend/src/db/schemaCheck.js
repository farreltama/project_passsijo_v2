/**
 * Checks that the database schema is the version this code expects.
 *
 * The schema is built by the Python generator in `database_template/` (see its README). The API
 * does not change the schema itself. Instead, at startup it checks that some columns added in
 * recent schema changes exist. If one is missing, the database was built from older scripts and
 * the API refuses to start, instead of failing later on a real request.
 *
 * When a new feature needs a new table or column, add it to REQUIRED_COLUMNS.
 */

export const REQUIRED_COLUMNS = [
  ['BNS_APP_USERS', 'PASSWORD_HASH'],
  ['BNS_APP_USERS', 'FAILED_LOGIN_COUNT'],
  ['BNS_APP_USERS', 'LOCKED_UNTIL'],
  ['BNS_AUTH_SESSION', 'AUTH_SESSION_ID'],
  ['BNS_REFRESH_TOKEN', 'TOKEN_HASH'],
  ['BNS_API_IDEMPOTENCY', 'REQUEST_HASH'],
  ['BNS_OUTBOX_EVENT', 'CLAIM_VERSION'],
  ['BNS_SIMULATION_POLICY', 'SETTLEMENT_LOCAL_MINUTE'],
  ['BNS_PAPER_RUN', 'SIMULATION_POLICY_ID'],
  ['BNS_TRADE_SETTLEMENT', 'DUE_AT'],
  ['BNS_SESSION_PHASE', 'ALLOWS_MATCHING'],
  ['BNS_STORED_FILE', 'STORAGE_KEY'],
  ['BNS_DEVICE', 'REVOKED_AT'],
  ['BNS_DEVICE_VERIFICATION', 'CODE_HASH'],
  ['BNS_PUSH_REGISTRATION', 'TOKEN_HASH'],
];

/**
 * @param {import('oracledb').Connection} connection
 * @returns {Promise<{ ok: boolean, missing: string[] }>} missing items as "TABLE.COLUMN"
 */
export async function checkSchema(connection) {
  const result = await connection.execute(
    `SELECT table_name, column_name
       FROM user_tab_columns
      WHERE table_name IN (${REQUIRED_COLUMNS.map((_, i) => `:t${i}`).join(', ')})`,
    Object.fromEntries(REQUIRED_COLUMNS.map(([table], i) => [`t${i}`, table])),
  );
  const present = new Set(result.rows.map((row) => `${row.TABLE_NAME}.${row.COLUMN_NAME}`));
  const missing = REQUIRED_COLUMNS.map(([table, column]) => `${table}.${column}`).filter((name) => !present.has(name));
  return { ok: missing.length === 0, missing };
}
