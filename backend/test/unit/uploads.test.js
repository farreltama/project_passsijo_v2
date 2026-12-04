/**
 * Slice D2 uploads without a database: the type and scan rules, streaming into storage, the clamd
 * client (against a small fake clamd on a local port) and the raw-body exception of requireJson.
 * The real ClamAV is used by the Oracle integration test (FILE-01).
 */
import { createHash } from 'node:crypto';
import { mkdtemp, readdir, rm, utimes, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { crc32, inflateSync } from 'node:zlib';
import { requireJson } from '../../src/middleware/requireJson.js';
import { attachSeedUploadFiles, renderSeedPdf, renderSeedPng } from '../../src/modules/files/files.fixtures.js';
import {
  ALLOWED_TYPES,
  detectType,
  fileView,
  maxBytesFor,
  nextScanDelayMs,
  normalizeType,
  SCAN_MAX_ATTEMPTS,
  scanDecision,
} from '../../src/modules/files/files.rules.js';
import { createFileStorage } from '../../src/shared/fileStorage.js';
import { createClamdScanner } from '../../src/shared/virusScanner.js';

const PNG = Buffer.from('89504e470d0a1a0a0000000d', 'hex');
const JPEG = Buffer.from('ffd8ffe000104a464946', 'hex');
const WEBP = Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 ', 'latin1');
const PDF = Buffer.from('%PDF-1.7\n', 'latin1');

describe('upload rules', () => {
  test('the type comes from the first bytes, never from the name or header alone', () => {
    expect(detectType(PDF)).toBe('application/pdf');
    expect(detectType(PNG)).toBe('image/png');
    expect(detectType(JPEG)).toBe('image/jpeg');
    expect(detectType(WEBP)).toBe('image/webp');
    expect(detectType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeNull();
    expect(detectType(Buffer.from('MZ\x90\x00', 'latin1'))).toBeNull(); // a Windows program
    expect(detectType(Buffer.alloc(0))).toBeNull();
    expect(detectType(Buffer.from('%PD'))).toBeNull(); // too short
  });

  test('declared types are normalised; research takes PDFs only', () => {
    expect(normalizeType('Image/PNG; charset=binary')).toBe('image/png');
    expect(normalizeType(undefined)).toBe('');
    expect(ALLOWED_TYPES.RESEARCH_VERSION).toEqual(['application/pdf']);
    expect(ALLOWED_TYPES.POST_ATTACHMENT).not.toContain('image/svg+xml');
    expect(maxBytesFor('application/pdf', { pdf: 10, image: 5 })).toBe(10);
    expect(maxBytesFor('image/webp', { pdf: 10, image: 5 })).toBe(5);
  });

  test('scan results: CLEAN, BLOCKED, missing file, retries with back-off, then FAILED', () => {
    expect(scanDecision({ result: { clean: true }, attemptNo: 1 })).toEqual({ status: 'CLEAN', scanResult: null, retry: false });
    expect(scanDecision({ result: { clean: false, signature: 'Eicar-Test-Signature' }, attemptNo: 1 })).toEqual({
      status: 'BLOCKED',
      scanResult: 'Eicar-Test-Signature',
      retry: false,
    });
    expect(scanDecision({ errorCode: 'ENOENT', attemptNo: 1 })).toMatchObject({ status: 'FAILED', scanResult: 'FILE_MISSING' });
    expect(scanDecision({ errorCode: 'SCANNER_TIMEOUT', attemptNo: 1 })).toEqual({ status: 'PENDING', scanResult: 'SCANNER_TIMEOUT', retry: true });
    // An unexpected error text is never stored as it is.
    expect(scanDecision({ errorCode: 'weird <b>code</b>', attemptNo: 2 }).scanResult).toBe('SCANNER_ERROR');
    expect(scanDecision({ errorCode: 'SCANNER_UNAVAILABLE', attemptNo: SCAN_MAX_ATTEMPTS })).toMatchObject({ status: 'FAILED', retry: false });
    expect([1, 2, 3, 4, 5, 6, 9].map((n) => nextScanDelayMs(n) / 60000)).toEqual([1, 2, 4, 8, 16, 30, 30]);
  });

  test('a file is usable only when CLEAN and still stored', () => {
    const base = { fileId: 1, purpose: 'POST_ATTACHMENT', detectedType: 'image/png', sizeBytes: 3, sha256: 'a', createdAt: 'x', purgedAt: null };
    expect(fileView({ ...base, status: 'CLEAN' }).usable).toBe(true);
    expect(fileView({ ...base, status: 'PENDING' }).usable).toBe(false);
    expect(fileView({ ...base, status: 'CLEAN', purgedAt: '2026-12-04T00:00:00.000Z' }).usable).toBe(false);
  });

  test('DEV seed files are real files of their type, and always the same bytes', async () => {
    const png = renderSeedPng({ width: 40, height: 20 });
    expect(detectType(png)).toBe('image/png');
    expect(renderSeedPng({ width: 40, height: 20 }).equals(png)).toBe(true);
    // Walk the chunks: every CRC is right and the pixels have the size the header promises.
    const chunks = [];
    for (let at = 8; at < png.length; ) {
      const length = png.readUInt32BE(at);
      const typeAndData = png.subarray(at + 4, at + 8 + length);
      expect(png.readUInt32BE(at + 8 + length)).toBe(crc32(typeAndData));
      chunks.push({ type: typeAndData.subarray(0, 4).toString('latin1'), data: typeAndData.subarray(4) });
      at += 12 + length;
    }
    expect(chunks.map((c) => c.type)).toEqual(['IHDR', 'IDAT', 'IEND']);
    expect(inflateSync(chunks[1].data).length).toBe(20 * (1 + 40 * 3));

    const input = { title: 'Lampiran contoh', body: 'Isi.', author: 'BIONS (simulasi)', createdAt: '2026-03-02T04:50:00Z' };
    const pdf = await renderSeedPdf(input);
    expect(detectType(pdf)).toBe('application/pdf');
    expect((await renderSeedPdf(input)).equals(pdf)).toBe(true);
  });
});

describe('streaming into storage', () => {
  let root;
  let storage;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'bions-upload-'));
    storage = createFileStorage({ root });
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  test('DEV seed: files are written once, and rows are fixed to match files kept after a rebuild', async () => {
    const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
    const kept = Buffer.from('%PDF-1.4 file left in storage by an earlier seed', 'latin1');
    const same = renderSeedPng({ width: 8, height: 8 });
    await storage.put('sim/uploads/kept.pdf', kept);
    await storage.put('sim/uploads/same.png', same);
    // Oracle Thin gives NUMBER columns as strings; the seed's made-up hashes are any 64 hex digits.
    const rows = [
      { STORED_FILE_ID: '1', STORAGE_KEY: 'sim/uploads/new.png', DETECTED_TYPE: 'image/png', SIZE_BYTES: '48213', SHA256: 'a'.repeat(64), CREATED_AT: '2026-02-25T03:55:00Z' },
      { STORED_FILE_ID: '3', STORAGE_KEY: 'sim/uploads/kept.pdf', DETECTED_TYPE: 'application/pdf', SIZE_BYTES: '152004', SHA256: 'b'.repeat(64), CREATED_AT: '2026-03-02T04:50:00Z' },
      { STORED_FILE_ID: '4', STORAGE_KEY: 'sim/uploads/same.png', DETECTED_TYPE: 'image/png', SIZE_BYTES: String(same.length), SHA256: sha(same).toUpperCase(), CREATED_AT: '2026-03-02T04:50:00Z' },
      { STORED_FILE_ID: '5', STORAGE_KEY: 'sim/uploads/note.txt', DETECTED_TYPE: 'text/plain', SIZE_BYTES: '10', SHA256: 'c'.repeat(64), CREATED_AT: '2026-03-02T04:50:00Z' },
    ];
    const updates = [];
    const connection = {
      async execute(sql, binds) {
        if (sql.trim().startsWith('SELECT')) return { rows };
        updates.push({ table: sql.match(/UPDATE ([a-z_]+)/)[1], ...binds });
        return { rowsAffected: 1 };
      },
    };
    const db = { withTransaction: (work) => work(connection) };

    expect(await attachSeedUploadFiles({ db, storage })).toBe(2);
    // 1: no file yet, so a generated PNG is written and recorded.
    const written = await storage.read('sim/uploads/new.png');
    expect(detectType(written)).toBe('image/png');
    // 3: the kept file is not replaced; the row gets its true size and hash and is scanned again.
    expect((await storage.read('sim/uploads/kept.pdf')).equals(kept)).toBe(true);
    expect(updates).toEqual([
      { table: 'bns_stored_file', sizeBytes: written.length, sha256: sha(written), fileId: '1' },
      { table: 'bns_post_attachment', sha256: sha(written), fileId: '1' },
      { table: 'bns_stored_file', sizeBytes: kept.length, sha256: sha(kept), fileId: '3' },
      { table: 'bns_post_attachment', sha256: sha(kept), fileId: '3' },
    ]);
    // 4 already matches its file (the hash case does not matter) and keeps its scan result;
    // 5 has a type the seed does not generate.
    expect(await storage.head('sim/uploads/note.txt')).toBeNull();
  });

  test('counts, hashes and keeps the first bytes while storing', async () => {
    const content = Buffer.concat([PDF, Buffer.alloc(200_000, 7)]);
    const key = storage.newKey('uploads', 'pdf');
    const stored = await storage.putStream(key, Readable.from([content.subarray(0, 3), content.subarray(3)]), { maxBytes: 1_000_000 });
    expect(stored.size).toBe(content.length);
    expect(stored.sha256).toBe(createHash('sha256').update(content).digest('hex'));
    expect(detectType(stored.head)).toBe('application/pdf');
    expect(Buffer.compare(await storage.read(key), content)).toBe(0);
  });

  test('stops at the size limit and leaves nothing behind', async () => {
    const key = storage.newKey('uploads', 'pdf');
    const big = Readable.from([Buffer.alloc(600), Buffer.alloc(600)]);
    await expect(storage.putStream(key, big, { maxBytes: 1000 })).rejects.toMatchObject({ code: 'FILE_TOO_LARGE' });
    await expect(storage.read(key)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await readdir(join(root, '.tmp')).catch(() => [])).toEqual([]);
  });

  test('a broken client stream stores nothing', async () => {
    const key = storage.newKey('uploads', 'png');
    const broken = new Readable({
      read() {
        this.push(PNG);
        this.destroy(Object.assign(new Error('client went away'), { code: 'ECONNRESET' }));
      },
    });
    await expect(storage.putStream(key, broken, { maxBytes: 1000 })).rejects.toMatchObject({ code: 'ECONNRESET' });
    await expect(storage.read(key)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  test('old temporary files from a crash are removed, new ones kept', async () => {
    const temp = join(root, '.tmp');
    await mkdir(temp, { recursive: true });
    await writeFile(join(temp, 'old.part'), 'x');
    await writeFile(join(temp, 'new.part'), 'x');
    const twoHoursAgo = new Date(Date.now() - 2 * 3600 * 1000);
    await utimes(join(temp, 'old.part'), twoHoursAgo, twoHoursAgo);
    expect(await storage.removeOldTemp(3600 * 1000)).toBe(1);
    expect(await readdir(temp)).toEqual(['new.part']);
  });
});

describe('clamd client (fake clamd)', () => {
  let server;
  let port;
  let behaviour; // (request: Buffer, socket) => void

  beforeAll(async () => {
    server = createServer((socket) => {
      const parts = [];
      socket.on('data', (data) => {
        parts.push(data);
        const all = Buffer.concat(parts);
        // A request is complete after zVERSION\0, or after the zero length that ends INSTREAM.
        const done = all.toString('latin1') === 'zVERSION\0' || (all.length >= 14 && all.subarray(-4).equals(Buffer.alloc(4)));
        if (done) behaviour(all, socket);
      });
      socket.on('error', () => {});
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    port = server.address().port;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const scanner = (timeoutMs = 2000) => createClamdScanner({ host: '127.0.0.1', port, timeoutMs });

  test('version, clean and infected answers; the content is streamed in chunks', async () => {
    let received = null;
    behaviour = (request, socket) => {
      if (request.toString('latin1') === 'zVERSION\0') return socket.end('ClamAV 1.5.5/28196/Thu Dec  3 09:25:02 2026\0');
      // Strip "zINSTREAM\0" and the length prefixes to get the content back.
      let offset = 10;
      const chunks = [];
      for (;;) {
        const size = request.readUInt32BE(offset);
        offset += 4;
        if (size === 0) break;
        chunks.push(request.subarray(offset, offset + size));
        offset += size;
      }
      received = Buffer.concat(chunks);
      return socket.end(received.includes('BAD') ? 'stream: Test-Signature FOUND\0' : 'stream: OK\0');
    };
    expect(await scanner().version()).toBe('ClamAV 1.5.5/28196');
    const content = Buffer.alloc(150_000, 1);
    expect(await scanner().scan(Readable.from([content]))).toEqual({ clean: true });
    expect(Buffer.compare(received, content)).toBe(0);
    expect(await scanner().scan(Readable.from([Buffer.from('BAD')]))).toEqual({ clean: false, signature: 'Test-Signature' });
  });

  test('errors are never "clean": clamd error, timeout, nothing listening, unreadable file', async () => {
    behaviour = (_request, socket) => socket.end('INSTREAM size limit exceeded. ERROR\0');
    await expect(scanner().scan(Readable.from([PDF]))).rejects.toMatchObject({ code: 'SCANNER_ERROR' });

    behaviour = () => {}; // never answers
    await expect(scanner(200).scan(Readable.from([PDF]))).rejects.toMatchObject({ code: 'SCANNER_TIMEOUT' });

    const nobody = createClamdScanner({ host: '127.0.0.1', port: 1, timeoutMs: 2000 });
    await expect(nobody.scan(Readable.from([PDF]))).rejects.toMatchObject({ code: 'SCANNER_UNAVAILABLE' });

    behaviour = (_request, socket) => socket.end('stream: OK\0');
    const missing = new Readable({
      read() {
        this.destroy(Object.assign(new Error('gone'), { code: 'ENOENT' }));
      },
    });
    await expect(scanner().scan(missing)).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

describe('requireJson and raw uploads', () => {
  const run = (middleware, req) =>
    new Promise((resolve) => {
      middleware({ headers: {}, is: () => false, ...req }, {}, (error) => resolve(error ?? null));
    });

  test('only a POST to an upload path may carry a non-JSON body', async () => {
    const middleware = requireJson({ rawBodyPaths: ['/api/v1/uploads'] });
    const body = { headers: { 'content-length': '10', 'content-type': 'image/png' } };
    expect(await run(middleware, { method: 'POST', path: '/api/v1/uploads', ...body })).toBeNull();
    expect((await run(middleware, { method: 'PUT', path: '/api/v1/uploads', ...body })).code).toBe('UNSUPPORTED_MEDIA_TYPE');
    expect((await run(middleware, { method: 'POST', path: '/api/v1/posts', ...body })).code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });
});
