/**
 * Worker job `document_generation`: makes due PENDING documents, a few per tick.
 * Each document is one transaction (see documents.service.js `generateNext`), so a crash in the
 * middle leaves the row PENDING and the next tick tries again.
 */
const DOCUMENTS_PER_TICK = 5;

/** @param {{ service: ReturnType<import('./documents.service.js').createDocumentsService>, perTick?: number }} deps */
export function createDocumentJob({ service, perTick = DOCUMENTS_PER_TICK }) {
  return {
    name: 'document_generation',
    async run() {
      let generated = 0;
      let failed = 0;
      for (let i = 0; i < perTick; i += 1) {
        const result = await service.generateNext();
        if (!result) break;
        if (result.generated) generated += 1;
        else failed += 1;
      }
      return { documentsGenerated: generated, documentsFailed: failed };
    },
  };
}
