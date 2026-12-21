/**
 * scripts/secret-scan.js (CI's first step): what it must flag, and the frontend files it must not.
 * Each case writes a throw-away folder and runs the scanner on it with --dir.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCANNER = join(dirname(fileURLToPath(import.meta.url)), '../../scripts/secret-scan.js');
const folders = [];

/** Writes the files into a new folder and returns the scanner's problem lines. */
function scan(files) {
  const dir = mkdtempSync(join(tmpdir(), 'secret-scan-'));
  folders.push(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  try {
    execFileSync(process.execPath, [SCANNER, '--dir', dir], { encoding: 'utf8' });
    return [];
  } catch (error) {
    return error.stdout.split('\n').filter((line) => line.startsWith('SECRET?'));
  }
}

afterAll(() => folders.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// Made-up values that only look like secrets. secret-scan: allow
const LONG = 'abcdefghijklmnop';

describe('secret scan', () => {
  test('flags .env files, secret assignments and password literals in code', () => {
    expect(scan({ '.env': `DB_PASSWORD=${LONG}\n`, 'src/a.js': `const password = '${LONG}';\n` })).toEqual([
      'SECRET? .env: a .env file',
      'SECRET? .env:1: a secret assignment',
      'SECRET? src/a.js:1: a literal secret',
    ]);
  });

  test('a Vite mode file with only public VITE_* variables is allowed, anything else is not', () => {
    expect(scan({ 'frontend/.env.demo': '# public\nVITE_API_MODE=mock\nVITE_API_BASE_URL=/api/v1\n' })).toEqual([]);
    expect(scan({ 'frontend/.env.staging': `VITE_API_MODE=mock\nDB_PASSWORD=${LONG}\n` })).toEqual([
      'SECRET? frontend/.env.staging: a .env file',
      'SECRET? frontend/.env.staging:2: a secret assignment',
    ]);
    // Public by name, but a token value still fails the line rule.
    expect(scan({ 'frontend/.env.production': `VITE_API_TOKEN=${LONG}\n` })).toEqual(['SECRET? frontend/.env.production:1: a secret assignment']);
  });

  test('test files (backend test/ and frontend *.test.js) and run-time templates are not literals', () => {
    expect(
      scan({
        'test/unit/a.js': `const password = '${LONG}';\n`,
        'src/mocks/a.test.js': `const password = '${LONG}';\n`,
        'src/mocks/b.spec.jsx': `const password = '${LONG}';\n`,
        'src/mocks/state.js': 'const token = `mock-access.${sessionId}.${counter}`;\n',
      }),
    ).toEqual([]);
  });
});
