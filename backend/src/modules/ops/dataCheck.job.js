/**
 * Job: scheduled business data check (developer guide 20.1: "scheduled data check").
 *
 * Runs the same read-only checks as `npm run check:data` (the bns_cek_validasi view plus the
 * independent JavaScript checks in db/dataChecks.js) every DATA_CHECK_EVERY_MINUTES, and on the
 * first tick after the worker starts. Problems are logged as an error with the rule names and keys
 * (never amounts or personal data), and the last result is shown on the worker's /health/worker.
 *
 * The check only reads. Fixing data is always a person's decision (an approved repair).
 */
import { runDataChecks } from '../../db/dataChecks.js';

/** At most this many problem keys are kept for /health/worker; the log has them all. */
const SHOWN_PROBLEMS = 10;

export function createDataCheckJob({ db, clock, logger, everyMinutes, check = runDataChecks }) {
  const everyMs = everyMinutes * 60_000;
  const state = { lastRunAt: null, lastDurationMs: null, problems: null, examples: [] };

  return {
    name: 'data_check',

    async run() {
      if (everyMinutes <= 0) return {};
      const now = clock.now();
      if (state.lastRunAt && now.getTime() - state.lastRunAt.getTime() < everyMs) return {};

      const result = await db.withConnection((connection) => check(connection));
      const found = [
        ...result.view.map((row) => ({ rule: row.ATURAN, key: row.KUNCI })),
        ...result.checks.flatMap((c) => c.rows.map((row) => ({ rule: c.name, key: row.KUNCI }))),
      ];
      Object.assign(state, {
        lastRunAt: now,
        lastDurationMs: clock.now().getTime() - now.getTime(),
        problems: result.problems,
        examples: found.slice(0, SHOWN_PROBLEMS),
      });
      if (result.problems > 0) logger.error({ event: 'data_check_problems', problems: result.problems, found });
      else logger.info({ event: 'data_check_passed' });
      return { dataChecks: 1, dataProblems: result.problems };
    },

    /** For /health/worker. */
    status() {
      return {
        everyMinutes,
        lastRunAt: state.lastRunAt ? state.lastRunAt.toISOString() : null,
        lastDurationMs: state.lastDurationMs,
        problems: state.problems,
        examples: state.examples,
      };
    },
  };
}
