/**
 * Time helpers.
 *
 * Rules (from the developer guide):
 * - The database stores instants as TIMESTAMP in UTC.
 * - The API sends instants as ISO-8601 strings ending in "Z", for example "2026-12-02T03:00:00.000Z".
 * - Business dates (a trading day) are "YYYY-MM-DD" in the venue time zone (Asia/Jakarta).
 *
 * To avoid any time-zone guessing by the database driver, SQL reads timestamps with TO_CHAR and
 * writes them with TO_TIMESTAMP, always in the same UTC text format.
 */

/** Oracle format that matches JavaScript `Date.toISOString()`. */
export const DB_TIMESTAMP_FORMAT = 'YYYY-MM-DD"T"HH24:MI:SS.FF3"Z"';

/** SQL that reads a TIMESTAMP column as UTC ISO text. Example: sqlTimestampText('s.expires_at'). */
export const sqlTimestampText = (column) => `TO_CHAR(${column}, '${DB_TIMESTAMP_FORMAT}')`;

/** SQL that turns a bind variable holding UTC ISO text into a TIMESTAMP. Example: sqlTimestampParam('now'). */
export const sqlTimestampParam = (bindName) => `TO_TIMESTAMP(:${bindName}, '${DB_TIMESTAMP_FORMAT}')`;

/** Converts a Date into the text the SQL helpers above expect. */
export const toDbTimestamp = (date) => date.toISOString();

/** Adds seconds to a Date and returns a new Date. */
export const addSeconds = (date, seconds) => new Date(date.getTime() + seconds * 1000);

const jakartaDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * The calendar date in Jakarta for an instant, as "YYYY-MM-DD".
 * Example: 2026-12-02T18:30:00Z is already 2026-12-03 in Jakarta (UTC+7).
 */
export const jakartaDate = (date) => jakartaDateFormat.format(date);

/**
 * Start and end (UTC instants) of the Jakarta calendar day that contains `date`.
 * Example: for 2026-12-02 in Jakarta -> 2026-12-01T17:00:00Z until 2026-12-02T17:00:00Z.
 */
export function jakartaDayRange(date) {
  const start = new Date(`${jakartaDate(date)}T00:00:00+07:00`);
  return { start, end: addSeconds(start, 24 * 60 * 60) };
}
