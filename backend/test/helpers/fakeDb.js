/**
 * A stand-in for the database helpers (db/oracle.js) that needs no Oracle.
 *
 * `withTransaction` copies the fake data before the work and puts the copy back if the work
 * throws, so tests can also check "nothing is saved when an error happens".
 */
export function createFakeDb(store) {
  let pingFails = false;
  return {
    withConnection: (work) => work({ fake: true }),
    withReadOnlySnapshot: (work) => work({ fake: true }),
    async withTransaction(work) {
      const snapshot = structuredClone(store.data);
      try {
        return await work({ fake: true });
      } catch (error) {
        store.data = snapshot;
        throw error;
      }
    },
    async ping() {
      if (pingFails) throw new Error('database down');
    },
    /** Test switch: make /health/ready see a broken database. */
    setPingFails(value) {
      pingFails = value;
    },
    close: async () => {},
  };
}
