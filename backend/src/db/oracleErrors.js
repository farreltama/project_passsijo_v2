/**
 * Helpers to recognise Oracle errors without showing raw database messages to clients.
 */

/** ORA error number, for example 1 for ORA-00001 (unique constraint). */
export const oracleErrorNumber = (error) => (typeof error?.errorNum === 'number' ? error.errorNum : null);

/**
 * Name of the violated constraint, upper case, without the schema.
 * Example: "ORA-00001: unique constraint (PASSSIJO_DEV.UQ_BNS_APP_USERS_USERNAME) violated" -> "UQ_BNS_APP_USERS_USERNAME".
 */
export function violatedConstraint(error) {
  const match = /\((?:[A-Z0-9_$#]+\.)?([A-Z0-9_$#]+)\)/.exec(String(error?.message ?? ''));
  return match ? match[1] : null;
}

export const isUniqueViolation = (error) => oracleErrorNumber(error) === 1;

/**
 * True when the error means "the database is not reachable right now" (pool timeout, network,
 * database down). These become HTTP 503 instead of 500.
 */
export function isDatabaseUnavailable(error) {
  const code = String(error?.code ?? '');
  const unavailableCodes = ['NJS-040', 'NJS-500', 'NJS-501', 'NJS-503', 'NJS-511', 'NJS-521', 'ORA-12514', 'ORA-12541', 'ORA-01033', 'ORA-03113', 'ORA-03114', 'ORA-03135'];
  if (unavailableCodes.includes(code)) return true;
  // NJS-123 = call timeout reached (DB_CALL_TIMEOUT_MS)
  return code === 'NJS-123' || code === 'DPI-1067';
}
