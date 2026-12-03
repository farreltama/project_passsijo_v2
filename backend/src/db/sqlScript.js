/**
 * Splits a SQL*Plus-style script (like database_template/db/05-laporan.sql) into statements that
 * node-oracledb can run one at a time.
 *
 * Supported, on purpose only what our generated repeatable files use:
 * - plain SQL ends with ";" at the end of a line (CREATE OR REPLACE VIEW ..., SELECT ...);
 * - PL/SQL (CREATE [OR REPLACE] TRIGGER/PROCEDURE/FUNCTION/PACKAGE/TYPE, BEGIN, DECLARE) ends
 *   with a line holding only "/", because the block itself contains ";";
 * - "--" comment lines between statements are skipped;
 * - SQL*Plus commands (SET, PROMPT, SPOOL, @, @@, EXIT, WHENEVER) are refused, so a file that
 *   needs SQL*Plus is never half run.
 */
const PLSQL_START = /^(CREATE\s+(OR\s+REPLACE\s+)?(EDITIONABLE\s+|NONEDITIONABLE\s+)?(TRIGGER|PROCEDURE|FUNCTION|PACKAGE|TYPE)\b|BEGIN\b|DECLARE\b)/i;
const SQLPLUS_COMMAND = /^(SET|PROMPT|SPOOL|EXIT|WHENEVER|@)/i;

/**
 * @param {string} text  the whole file
 * @returns {{ sql: string, plsql: boolean, line: number }[]} statements without the final ";" or "/"
 */
export function splitSqlScript(text) {
  const statements = [];
  let current = null; // { lines, plsql, line }
  const lines = text.replace(/\r\n/g, '\n').split('\n');

  lines.forEach((raw, index) => {
    const line = raw.trimEnd();
    if (!current) {
      const start = line.trim();
      if (start === '' || start.startsWith('--')) return;
      if (SQLPLUS_COMMAND.test(start)) throw new Error(`Line ${index + 1}: SQL*Plus command "${start.split(/\s+/)[0]}" is not supported here.`);
      current = { lines: [], plsql: PLSQL_START.test(start), line: index + 1 };
    }
    if (current.plsql) {
      if (line.trim() === '/') {
        statements.push({ sql: current.lines.join('\n').trim(), plsql: true, line: current.line });
        current = null;
      } else {
        current.lines.push(line);
      }
      return;
    }
    if (line.endsWith(';')) {
      current.lines.push(line.slice(0, -1));
      statements.push({ sql: current.lines.join('\n').trim(), plsql: false, line: current.line });
      current = null;
    } else {
      current.lines.push(line);
    }
  });
  if (current) throw new Error(`Line ${current.line}: the last statement has no end (";" or "/").`);
  return statements;
}
