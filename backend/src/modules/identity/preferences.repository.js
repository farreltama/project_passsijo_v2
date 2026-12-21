/**
 * SQL for display preferences (BNS_USER_PREFERENCE, at most one row per user).
 * A user without a row simply uses the defaults (see preferences.service.js).
 */
import { toBoolean } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

export const preferencesRepository = {
  async findPreferences(connection, userId) {
    const result = await connection.execute(
      `SELECT language_code, hide_balances, text_scale, theme, compact_layout, ${tsText('updated_at')} AS updated_at
         FROM bns_user_preference WHERE user_id = :userId`,
      { userId },
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      languageCode: row.LANGUAGE_CODE,
      hideBalances: toBoolean(row.HIDE_BALANCES),
      textScale: Number(row.TEXT_SCALE),
      theme: row.THEME,
      compactLayout: toBoolean(row.COMPACT_LAYOUT),
      updatedAt: row.UPDATED_AT,
    };
  },

  /** Inserts or replaces the user's row. Call with the user row locked, so two saves cannot both insert. */
  async savePreferences(connection, { userId, languageCode, hideBalances, textScale, theme, compactLayout, now }) {
    await connection.execute(
      `MERGE INTO bns_user_preference p
       USING (SELECT :userId AS user_id FROM dual) s
          ON (p.user_id = s.user_id)
        WHEN MATCHED THEN UPDATE SET language_code = :languageCode, hide_balances = :hideBalances, text_scale = :textScale,
                                     theme = :theme, compact_layout = :compactLayout, updated_at = ${tsParam('now')}
        WHEN NOT MATCHED THEN INSERT (user_id, language_code, hide_balances, text_scale, theme, compact_layout, updated_at)
                              VALUES (:userId, :languageCode, :hideBalances, :textScale, :theme, :compactLayout, ${tsParam('now')})`,
      // text_scale goes in as text ("1.25"), so no binary rounding reaches NUMBER(3,2)
      { userId, languageCode, hideBalances: hideBalances ? 1 : 0, textScale: textScale.toFixed(2), theme, compactLayout: compactLayout ? 1 : 0, now },
    );
  },

  /** Locks the user's row until the transaction ends. */
  async lockUser(connection, userId) {
    await connection.execute('SELECT user_id FROM bns_app_users WHERE user_id = :userId FOR UPDATE', { userId });
  },
};
