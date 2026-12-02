/**
 * The clock.
 *
 * Code that needs "now" asks a clock object instead of calling `new Date()` directly. In tests we
 * pass a fixed clock, so results do not depend on when the test runs.
 */

/** The real clock. */
export const systemClock = Object.freeze({
  now: () => new Date(),
});

/**
 * A clock for tests that starts at `start` and only moves when `advance` is called.
 * @param {string|Date} start for example '2026-12-02T03:00:00.000Z'
 */
export function createFixedClock(start) {
  let current = new Date(start).getTime();
  return {
    now: () => new Date(current),
    advance: (milliseconds) => {
      current += milliseconds;
    },
  };
}
