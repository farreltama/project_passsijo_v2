/**
 * Worker health (developer guide 20.1): ticks are tracked in memory and served on the worker's
 * own port, because the API's health check cannot prove the worker is alive.
 */
import { createWorkerHealth, startWorkerHealthServer } from '../../src/modules/ops/workerHealth.js';
import { createSilentLogger } from '../../src/shared/logger.js';

function fakeClock(start = '2026-12-02T03:00:00.000Z') {
  let ms = new Date(start).getTime();
  return { now: () => new Date(ms), advance: (seconds) => (ms += seconds * 1000) };
}

describe('worker health state', () => {
  test('not ticking before the first tick; ticking after it; stale after max(3 ticks, 30 s)', () => {
    const clock = fakeClock();
    const health = createWorkerHealth({ tickMs: 1000, now: clock.now });
    expect(health.staleAfterMs).toBe(30_000);
    expect(health.isTicking()).toBe(false);
    health.tickStarted();
    clock.advance(1);
    health.tickFinished({ matching: { fills: 2 } });
    expect(health.isTicking()).toBe(true);
    clock.advance(30);
    expect(health.isTicking()).toBe(true);
    clock.advance(1);
    expect(health.isTicking()).toBe(false);
    expect(createWorkerHealth({ tickMs: 20_000 }).staleAfterMs).toBe(60_000);
  });

  test('a long tick that is still running counts until it is too old', () => {
    const clock = fakeClock();
    const health = createWorkerHealth({ tickMs: 1000, now: clock.now });
    health.tickStarted();
    clock.advance(25);
    expect(health.isTicking()).toBe(true);
    clock.advance(10);
    expect(health.isTicking()).toBe(false); // stuck for 35 s
  });

  test('remembers the last success and the last error of each job', () => {
    const clock = fakeClock();
    const health = createWorkerHealth({ tickMs: 1000, now: clock.now });
    health.tickStarted();
    clock.advance(2);
    health.tickFinished({ settlement: { settled: 0 }, matching: { error: 'NJS-040' } });
    const snap = health.snapshot();
    expect(snap).toMatchObject({ ticks: 1, running: false, lastTickMs: 2000, ticking: true });
    expect(snap.jobs.settlement).toEqual({ lastSuccessAt: '2026-12-02T03:00:02.000Z', lastErrorAt: null, lastError: null });
    expect(snap.jobs.matching).toEqual({ lastSuccessAt: null, lastErrorAt: '2026-12-02T03:00:02.000Z', lastError: 'NJS-040' });
  });
});

describe('worker health server', () => {
  let server;
  let base;
  const clock = fakeClock();
  const health = createWorkerHealth({ tickMs: 1000, now: clock.now });
  const db = { down: false, async ping() { if (this.down) throw new Error('down'); } };

  beforeAll(async () => {
    server = await startWorkerHealthServer({ health, db, port: 0, host: '127.0.0.1', logger: createSilentLogger() });
    base = `http://127.0.0.1:${server.address().port}`;
  });
  afterAll(() => new Promise((resolve) => server.close(resolve)));

  const get = async (path) => {
    const res = await fetch(`${base}${path}`);
    return { status: res.status, body: await res.json() };
  };

  test('live always; ready only with a recent tick and a working database', async () => {
    expect(await get('/health/live')).toEqual({ status: 200, body: { status: 'ok' } });
    expect(await get('/health/ready')).toEqual({ status: 503, body: { status: 'not_ready', reason: 'NO_RECENT_TICK' } });
    health.tickStarted();
    health.tickFinished({ matching: { fills: 0 } });
    expect((await get('/health/ready')).status).toBe(200);
    db.down = true;
    expect(await get('/health/ready')).toEqual({ status: 503, body: { status: 'not_ready', reason: 'DATABASE_UNAVAILABLE' } });
    db.down = false;
    expect((await get('/health/worker')).body).toMatchObject({ ticks: 1, ticking: true, jobs: { matching: { lastError: null } } });
    expect((await get('/nothing')).status).toBe(404);
  });
});
