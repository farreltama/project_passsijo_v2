/**
 * Oracle connection pool and transaction helpers.
 *
 * Rules:
 * - Uses node-oracledb in Thin mode (no Oracle Instant Client needed).
 * - NUMBER columns are fetched as strings, so money and ids never pass through a floating-point
 *   Number by accident. Mappers convert them (see shared/ids.js and shared/money.js).
 * - Auto-commit is off. Data is only saved when `withTransaction` commits.
 * - Repositories never open their own connection and never commit. A service decides where a
 *   transaction starts and ends, and passes the connection down.
 */
import oracledb from 'oracledb';

oracledb.fetchAsString = [oracledb.NUMBER];
oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
oracledb.autoCommit = false;

/**
 * Creates the pool and checks that we can really connect.
 * Creating a pool alone does not prove the password is right, so we borrow one connection and
 * run a tiny query before returning.
 *
 * @param {object} dbConfig `config.db`
 * @param {object} logger
 * @returns {Promise<Database>}
 */
export async function createDatabase(dbConfig, logger) {
  const pool = await oracledb.createPool({
    user: dbConfig.user,
    password: dbConfig.password,
    connectString: dbConfig.connectString,
    poolMin: dbConfig.poolMin,
    poolMax: dbConfig.poolMax,
    queueTimeout: dbConfig.queueTimeoutMs,
  });
  const database = createDatabaseFromPool(pool, dbConfig, logger);
  await database.ping();
  return database;
}

/**
 * Wraps a pool with the helpers the rest of the code uses.
 * Kept separate from `createDatabase` so it is easy to read and test.
 */
export function createDatabaseFromPool(pool, dbConfig, logger) {
  async function borrow() {
    const connection = await pool.getConnection();
    // Upper limit for each database call on this connection.
    connection.callTimeout = dbConfig.callTimeoutMs;
    return connection;
  }

  async function release(connection) {
    try {
      await connection.close();
    } catch (error) {
      logger.error({ event: 'db_connection_release_failed', code: error.code });
    }
  }

  const database = {
    /**
     * Runs read-only work with a borrowed connection and always gives it back.
     * Do not use this in the middle of a transaction: it is a different connection.
     */
    async withConnection(work) {
      const connection = await borrow();
      try {
        return await work(connection);
      } finally {
        await release(connection);
      }
    },

    /**
     * Runs `work(connection)` in one transaction.
     * - If `work` finishes, the transaction is committed and its result returned.
     * - If `work` throws, everything is rolled back and the error is thrown again.
     * - If the commit itself fails, we cannot know whether Oracle saved the data, so the error
     *   code becomes OUTCOME_UNCONFIRMED and the caller must check before retrying.
     */
    async withTransaction(work) {
      const connection = await borrow();
      let commitStarted = false;
      try {
        const result = await work(connection);
        commitStarted = true;
        await connection.commit();
        return result;
      } catch (error) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          logger.error({ event: 'db_rollback_failed', code: rollbackError.code });
        }
        if (commitStarted) {
          const uncertain = new Error('Commit outcome requires reconciliation', { cause: error });
          uncertain.code = 'OUTCOME_UNCONFIRMED';
          throw uncertain;
        }
        throw error;
      } finally {
        await release(connection);
      }
    },

    /**
     * Runs several reads that must all see the database at the same moment (for example the parts
     * of a cash balance). Oracle's READ ONLY transaction gives one consistent snapshot for every
     * query inside it. Nothing can be written here.
     */
    async withReadOnlySnapshot(work) {
      const connection = await borrow();
      try {
        await connection.execute('SET TRANSACTION READ ONLY');
        const result = await work(connection);
        await connection.commit(); // ends the read-only transaction
        return result;
      } catch (error) {
        try {
          await connection.rollback();
        } catch (rollbackError) {
          logger.error({ event: 'db_rollback_failed', code: rollbackError.code });
        }
        throw error;
      } finally {
        await release(connection);
      }
    },

    /** Proves the database answers. Used at startup and by /health/ready. */
    async ping() {
      await database.withConnection((connection) => connection.execute('SELECT 1 AS ok FROM dual'));
    },

    /** Numbers for monitoring (no secrets). */
    poolStatistics() {
      return { open: pool.connectionsOpen, inUse: pool.connectionsInUse };
    },

    /** Closes the pool. Waits up to `drainSeconds` for borrowed connections to come back. */
    async close(drainSeconds = 10) {
      await pool.close(drainSeconds);
    },
  };
  return database;
}

/** Bind definition for `RETURNING <id> INTO :name`. The id comes back as a string. */
export const returningId = () => ({ dir: oracledb.BIND_OUT, type: oracledb.STRING, maxSize: 40 });
