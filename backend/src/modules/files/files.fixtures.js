/**
 * DEV only (`npm run seed:dev` with BIONS_ENV=DEV): small generated files for the demo data.
 *
 * The database scripts create stored-file rows with made-up storage keys (`sim/uploads/...`),
 * sizes and hashes, because shared SQL files carry no files. On DEV the worker would then mark a
 * seeded PENDING attachment FAILED (FILE_MISSING), and a seeded CLEAN one could not be downloaded.
 *
 * `attachSeedUploadFiles` writes a real file under each such key and records its true size and
 * hash. The row goes back to PENDING, so the worker scans it with ClamAV like any real upload,
 * and the attachment is shown to others only after a CLEAN result.
 *
 * Safe to run again: a key that already has a file keeps that file. When the row does not match
 * it (a database rebuild puts the made-up size and hash back, while the files stay in storage),
 * the row gets the file's true size and hash and goes back to PENDING; a row that already matches
 * is left alone, so its scan result is kept. Files the seed marks as deleted (`purged_at`, for
 * example the BLOCKED demo) are never given content.
 */
import { createHash } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import PDFDocument from 'pdfkit';
import { toId } from '../../shared/ids.js';

/** Seed storage keys start with this folder; real uploads never do (see fileStorage.newKey). */
const SEED_KEY_PREFIX = 'sim/';

/**
 * A one-page PDF marked as a simulation. The same input always gives the same bytes.
 * @param {{ title: string, subtitle?: string, body: string, author: string, createdAt: string }} input
 */
export function renderSeedPdf({ title, subtitle, body, author, createdAt }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56, info: { Title: title, Author: author, CreationDate: new Date(createdAt) } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.font('Helvetica-Bold').fontSize(9).text('SIMULASI - BUKAN RISET EFEK RESMI. Contoh data untuk lingkungan DEV.');
    doc.moveDown(2).fontSize(18).text(title);
    if (subtitle) doc.moveDown(0.5).font('Helvetica').fontSize(11).text(subtitle);
    doc.moveDown(2).font('Helvetica').fontSize(11).text(body);
    doc.end();
  });
}

/** One PNG chunk: length, type, data and the CRC of type + data. */
function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
}

/**
 * A small RGB PNG that looks like a simple bar chart (light background, five blue bars).
 * Made by hand with zlib, so no image library is needed. The same input always gives the same bytes.
 */
export function renderSeedPng({ width = 160, height = 90 } = {}) {
  const bars = [0.35, 0.55, 0.45, 0.75, 0.9]; // bar heights as a share of the image height
  const barWidth = Math.floor(width / (bars.length * 2));
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3); // the first byte of each row is the filter type (0 = none)
    for (let x = 0; x < width; x++) {
      const bar = Math.floor(x / (barWidth * 2));
      const inBar = bar < bars.length && x % (barWidth * 2) >= barWidth / 2 && x % (barWidth * 2) < barWidth * 1.5;
      const filled = inBar && height - y <= bars[bar] * height;
      const [r, g, b] = filled ? [32, 96, 192] : [245, 247, 250];
      row[1 + x * 3] = r;
      row[2 + x * 3] = g;
      row[3 + x * 3] = b;
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bits per channel
  header[9] = 2; // colour type: RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The content for one seeded file, by its type. Other types are not generated. */
async function contentFor(row) {
  if (row.DETECTED_TYPE === 'image/png') return renderSeedPng();
  if (row.DETECTED_TYPE === 'application/pdf') {
    return renderSeedPdf({
      title: 'Lampiran contoh',
      body: `Lampiran postingan komunitas yang dibuat otomatis oleh seed:dev (file ${toId(row.STORED_FILE_ID)}). Isinya bukan analisis.`,
      author: 'BIONS (simulasi)',
      createdAt: row.CREATED_AT,
    });
  }
  return null;
}

/**
 * Gives every seeded post attachment a real file and makes its row match that file: writes a
 * generated file where none exists, and re-records the size and hash where the row differs from
 * the file already stored.
 * @returns {Promise<number>} how many rows were (re)recorded
 */
export async function attachSeedUploadFiles({ db, storage }) {
  return db.withTransaction(async (connection) => {
    const files = await connection.execute(
      `SELECT stored_file_id, storage_key, detected_type, size_bytes, sha256,
              TO_CHAR(created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
         FROM bns_stored_file
        WHERE purpose = 'POST_ATTACHMENT' AND purged_at IS NULL AND storage_key LIKE :prefix
        ORDER BY stored_file_id
        FOR UPDATE`,
      { prefix: `${SEED_KEY_PREFIX}%` },
    );
    let written = 0;
    for (const row of files.rows) {
      const stored = await storage.head(row.STORAGE_KEY);
      const content = stored ? await storage.read(row.STORAGE_KEY) : await contentFor(row);
      if (!content) continue;
      const sha256 = createHash('sha256').update(content).digest('hex');
      if (stored) {
        // Already has a file: only fix the row when it does not describe that file.
        if (Number(row.SIZE_BYTES) === content.length && String(row.SHA256).toLowerCase() === sha256) continue;
      } else {
        await storage.put(row.STORAGE_KEY, content);
      }
      // Back to quarantine with the true size and hash; the worker scans it like a real upload.
      await connection.execute(
        `UPDATE bns_stored_file
            SET size_bytes = :sizeBytes, sha256 = :sha256, status = 'PENDING', scan_attempts = 0,
                next_scan_at = NULL, scanner = NULL, scan_result = NULL, scanned_at = NULL
          WHERE stored_file_id = :fileId`,
        { sizeBytes: content.length, sha256, fileId: row.STORED_FILE_ID },
      );
      await connection.execute(
        `UPDATE bns_post_attachment SET sha256 = :sha256, scan_status = 'PENDING' WHERE stored_file_id = :fileId`,
        { sha256, fileId: row.STORED_FILE_ID },
      );
      written++;
    }
    return written;
  });
}
