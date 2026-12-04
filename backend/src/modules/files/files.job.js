/**
 * Worker jobs for uploads.
 *
 * `file_scan`       scans due PENDING files with ClamAV, a few per tick. Registered only when a
 *                   scanner is configured: without one, uploads simply stay quarantined.
 * `upload_cleanup`  deletes files never attached within UPLOAD_RETENTION_HOURS, and temporary files
 *                   left by a crash. Runs every few minutes, not on every tick.
 */
const SCANS_PER_TICK = 3;
const CLEANUP_EVERY_MS = 10 * 60 * 1000;

/** @param {{ service: ReturnType<import('./files.service.js').createFilesService>, perTick?: number }} deps */
export function createFileScanJob({ service, perTick = SCANS_PER_TICK }) {
  return {
    name: 'file_scan',
    async run() {
      const counts = { CLEAN: 0, BLOCKED: 0, PENDING: 0, FAILED: 0 };
      for (let i = 0; i < perTick; i += 1) {
        const result = await service.scanNext();
        if (!result) break;
        counts[result.status] += 1;
      }
      return { filesClean: counts.CLEAN, filesBlocked: counts.BLOCKED, filesRetry: counts.PENDING, filesFailed: counts.FAILED };
    },
  };
}

/** @param {{ service: ReturnType<import('./files.service.js').createFilesService>, clock: { now: () => Date } }} deps */
export function createUploadCleanupJob({ service, clock, everyMs = CLEANUP_EVERY_MS }) {
  let lastRunAt = 0;
  return {
    name: 'upload_cleanup',
    async run() {
      const nowMs = clock.now().getTime();
      if (nowMs - lastRunAt < everyMs) return { skipped: true };
      lastRunAt = nowMs;
      const result = await service.cleanup();
      return { filesPurged: result.purged.length, tempRemoved: result.tempRemoved };
    },
  };
}
