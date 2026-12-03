/**
 * The SQL script splitter and the upgrade plan (MIG-01), checked against the real generated files
 * in database_template/db, so a change in the generator that the upgrade cannot handle fails here.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { splitSqlScript } from '../../src/db/sqlScript.js';
import { planUpgrade } from '../../src/db/upgrade.js';

const SQL_DIR = fileURLToPath(new URL('../../../database_template/db', import.meta.url));

describe('splitSqlScript', () => {
  test('plain SQL ends at ";", PL/SQL at "/", comments between statements are skipped', () => {
    const text = [
      '-- header comment',
      'CREATE OR REPLACE VIEW v1 AS',
      "SELECT 'a;b' AS x FROM dual;",
      '',
      'CREATE OR REPLACE TRIGGER t1',
      'BEFORE UPDATE ON x FOR EACH ROW',
      'BEGIN',
      '  NULL;',
      'END;',
      '/',
      'SELECT 1 FROM dual;',
    ].join('\r\n');
    const statements = splitSqlScript(text);
    expect(statements.map((s) => [s.line, s.plsql])).toEqual([[2, false], [5, true], [11, false]]);
    expect(statements[0].sql).toBe("CREATE OR REPLACE VIEW v1 AS\nSELECT 'a;b' AS x FROM dual");
    expect(statements[1].sql.endsWith('END;')).toBe(true); // the block keeps its own ";"
  });

  test('refuses SQL*Plus commands and an unfinished statement', () => {
    expect(() => splitSqlScript('SET SERVEROUTPUT ON\n')).toThrow('SQL*Plus command "SET"');
    expect(() => splitSqlScript('@@01-ddl.sql\n')).toThrow('SQL*Plus command');
    expect(() => splitSqlScript('CREATE OR REPLACE VIEW v AS SELECT 1 FROM dual\n')).toThrow('no end');
  });
});

describe('planUpgrade (MIG-01)', () => {
  test('the real 05-laporan.sql and 08-trigger.sql give 4 views and 2 triggers', async () => {
    const plan = await planUpgrade(SQL_DIR);
    expect(plan.map((step) => `${step.type} ${step.name}`)).toEqual([
      'VIEW BNS_LAP_RINGKASAN',
      'VIEW BNS_LAP_TANPA_PASANGAN',
      'VIEW BNS_CEK_VALIDASI',
      'VIEW BNS_QUERY_UTAMA',
      'TRIGGER BNS_TRG_LEDGER_JOURNAL_LOCK',
      'TRIGGER BNS_TRG_LEDGER_ENTRY_LOCK',
    ]);
  });

  test('a file that would change data is refused before anything runs', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'bns-upgrade-'));
    try {
      await writeFile(join(dir, 'a.sql'), 'CREATE OR REPLACE VIEW v AS SELECT 1 AS x FROM dual;\nDELETE FROM bns_trade_order;\n');
      await expect(planUpgrade(dir, ['a.sql'])).rejects.toThrow('a.sql line 2: only CREATE OR REPLACE VIEW/TRIGGER');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
