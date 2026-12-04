/**
 * DEV only (`npm run seed:dev` with BIONS_ENV=DEV): gives the seeded research versions a real PDF.
 *
 * The database scripts create research versions with made-up storage keys and hashes, because
 * shared SQL files carry no files. Without a file every download would answer 409
 * FILE_NOT_AVAILABLE. This step renders a small PDF for each such version, stores it and records it
 * as a PENDING upload of sim.analis, exactly like a real upload. The worker then scans it with
 * ClamAV, and only after a CLEAN result can it be downloaded.
 *
 * Safe to run again: versions that already have a file are left alone.
 */
import { createHash } from 'node:crypto';
import PDFDocument from 'pdfkit';
import { toId } from '../../shared/ids.js';
import { toDbTimestamp } from '../../shared/time.js';
import { filesRepository } from '../files/files.repository.js';

const SEED_UPLOADER = 'sim.analis';

/** A one-page PDF for one seeded version. The same input always gives the same bytes. */
export function renderSeedResearchPdf({ title, publisher, versionNo, reportingPeriod, createdAt }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56, info: { Title: title, Author: publisher, CreationDate: new Date(createdAt) } });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.font('Helvetica-Bold').fontSize(9).text('SIMULASI - BUKAN RISET EFEK RESMI. Contoh data untuk lingkungan DEV.');
    doc.moveDown(2).fontSize(18).text(title);
    doc.moveDown(0.5).font('Helvetica').fontSize(11).text(`${publisher} - versi ${versionNo}${reportingPeriod ? ` - ${reportingPeriod}` : ''}`);
    doc.moveDown(2).fontSize(11).text('Dokumen ini dibuat otomatis oleh seed:dev agar unduhan riset bisa dicoba. Isinya bukan analisis.');
    doc.end();
  });
}

/**
 * Renders, stores and records a PDF for every research version without a file.
 * @returns {Promise<number>} how many versions got a file
 */
export async function attachSeedResearchPdfs({ db, storage, now = new Date() }) {
  return db.withTransaction(async (connection) => {
    const uploader = await connection.execute('SELECT user_id FROM bns_app_users WHERE username = :name', { name: SEED_UPLOADER });
    if (!uploader.rows[0]) throw new Error(`${SEED_UPLOADER} is missing; rebuild the database first.`);
    const userId = toId(uploader.rows[0].USER_ID);
    const versions = await connection.execute(
      `SELECT v.document_version_id, v.version_no, v.reporting_period, d.title, d.publisher,
              TO_CHAR(v.created_at, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS created_at
         FROM bns_document_version v JOIN bns_research_document d ON d.document_id = v.document_id
        WHERE v.stored_file_id IS NULL
        ORDER BY v.document_version_id
        FOR UPDATE OF v.stored_file_id`,
    );
    const createdAt = toDbTimestamp(now);
    for (const row of versions.rows) {
      const content = await renderSeedResearchPdf({
        title: row.TITLE,
        publisher: row.PUBLISHER,
        versionNo: Number(row.VERSION_NO),
        reportingPeriod: row.REPORTING_PERIOD,
        createdAt: row.CREATED_AT,
      });
      const sha256 = createHash('sha256').update(content).digest('hex');
      const storageKey = storage.newKey('uploads', 'pdf');
      await storage.put(storageKey, content);
      const fileId = await filesRepository.insertFile(connection, {
        purpose: 'RESEARCH_VERSION',
        userId,
        storageKey,
        declaredType: 'application/pdf',
        detectedType: 'application/pdf',
        sizeBytes: content.length,
        sha256,
        createdAt,
      });
      await connection.execute(
        `UPDATE bns_document_version SET storage_key = :storageKey, sha256 = :sha256, stored_file_id = :fileId
          WHERE document_version_id = :versionId`,
        { storageKey, sha256, fileId, versionId: row.DOCUMENT_VERSION_ID },
      );
    }
    return versions.rows.length;
  });
}
