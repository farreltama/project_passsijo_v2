/**
 * Scheduled data check (developer guide 20.1): runs on the first tick, then once per interval,
 * logs problems and keeps a short summary for /health/worker.
 */
import { createDataCheckJob } from '../../src/modules/ops/dataCheck.job.js';
import { createWorkerHealth } from '../../src/modules/ops/workerHealth.js';

function fakeClock(start = '2026-12-03T01:00:00.000Z') {
  let ms = new Date(start).getTime();
  return { now: () => new Date(ms), advance: (minutes) => (ms += minutes * 60_000) };
}

const fakeDb = { withConnection: (work) => work({ fake: true }) };
const clean = { view: [], checks: [{ name: 'Bad reversal', rows: [] }], problems: 0 };
const broken = {
  view: [{ ATURAN: 'R07', KUNCI: '1234' }],
  checks: [{ name: 'DRAFT journal left behind', rows: [{ KUNCI: '5678' }] }],
  problems: 2,
};

function setup(results) {
  const clock = fakeClock();
  const logs = [];
  const logger = { info: (entry) => logs.push(['info', entry]), error: (entry) => logs.push(['error', entry]) };
  let calls = 0;
  const check = async () => results[Math.min(calls++, results.length - 1)];
  const job = createDataCheckJob({ db: fakeDb, clock, logger, everyMinutes: 60, check });
  return { clock, logs, job, calls: () => calls };
}

test('runs on the first tick, then waits for the interval', async () => {
  const { clock, job, calls } = setup([clean]);
  expect(job.status().lastRunAt).toBeNull();
  expect(await job.run()).toEqual({ dataChecks: 1, dataProblems: 0 });
  clock.advance(59);
  expect(await job.run()).toEqual({});
  clock.advance(1);
  await job.run();
  expect(calls()).toBe(2);
});

test('problems are logged with rule and key, and shown on the health page', async () => {
  const { job, logs } = setup([broken]);
  await job.run();
  expect(logs).toEqual([['error', { event: 'data_check_problems', problems: 2, found: [{ rule: 'R07', key: '1234' }, { rule: 'DRAFT journal left behind', key: '5678' }] }]]);

  const health = createWorkerHealth({ tickMs: 1000, details: () => ({ dataCheck: job.status() }) });
  expect(health.snapshot().dataCheck).toEqual(
    expect.objectContaining({ everyMinutes: 60, lastRunAt: '2026-12-03T01:00:00.000Z', problems: 2, examples: [{ rule: 'R07', key: '1234' }, { rule: 'DRAFT journal left behind', key: '5678' }] }),
  );
});

test('0 minutes turns the check off', async () => {
  const job = createDataCheckJob({ db: fakeDb, clock: fakeClock(), logger: {}, everyMinutes: 0, check: async () => broken });
  expect(await job.run()).toEqual({});
  expect(job.status().lastRunAt).toBeNull();
});
