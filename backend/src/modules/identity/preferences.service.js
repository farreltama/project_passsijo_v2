/**
 * Display preferences of the signed-in user: language, hidden balances, text size, theme and the
 * compact layout of the web app.
 *
 * - A user who never saved anything gets the defaults (Bahasa Indonesia first, guide 13).
 * - PUT changes only the fields it sends; the others keep their value.
 * - `hideBalances` is a display hint for the app. The API still returns balances to their owner.
 */
import { toDbTimestamp } from '../../shared/time.js';

export const DEFAULT_PREFERENCES = Object.freeze({ languageCode: 'id', hideBalances: false, textScale: 1, theme: 'SYSTEM', compactLayout: false, updatedAt: null });

export function createPreferencesService({ db, repository, clock }) {
  return {
    /** GET /me/preferences */
    async getPreferences(userId) {
      return db.withConnection(async (connection) => (await repository.findPreferences(connection, userId)) ?? { ...DEFAULT_PREFERENCES });
    },

    /** PUT /me/preferences: merges `changes` into the saved (or default) preferences. */
    async updatePreferences(userId, changes) {
      return db.withTransaction(async (connection) => {
        await repository.lockUser(connection, userId);
        const current = (await repository.findPreferences(connection, userId)) ?? DEFAULT_PREFERENCES;
        const now = toDbTimestamp(clock.now());
        const next = { ...current, ...changes, updatedAt: now };
        await repository.savePreferences(connection, { userId, ...next, now });
        return next;
      });
    },
  };
}
