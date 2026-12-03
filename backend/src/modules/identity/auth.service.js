/**
 * Sign-in business rules.
 *
 * Flows:
 * - register: create a CUSTOMER user with a bcrypt password. The client can never pick a role.
 * - login:    check the password, count failures, lock the account after too many, then start a
 *             session and return an access token plus a refresh token.
 * - refresh:  swap a refresh token for a new pair ("rotation"). Using an old token again means it
 *             may be stolen, so the whole session is revoked ("reuse detection").
 * - logout:   revoke the session and its refresh tokens. Access tokens stop working at once,
 *             because every request checks the session.
 *
 * The service does not know about HTTP (no req/res). It gets plain values and returns plain values.
 */
import { unauthorized } from '../../shared/errors.js';
import { addSeconds, toDbTimestamp } from '../../shared/time.js';

// One message for every sign-in failure, so the response does not reveal whether a username
// exists, the password was wrong, or the account is locked.
const invalidCredentials = () => unauthorized('INVALID_CREDENTIALS', 'The username or password is not correct.');

/**
 * @param {object} deps
 * @param {object} deps.db          database helpers (withConnection / withTransaction)
 * @param {object} deps.repository  auth repository (SQL)
 * @param {object} deps.passwords   password service
 * @param {object} deps.tokens      token service
 * @param {object} deps.clock
 * @param {object} deps.authConfig  config.auth
 * @param {object} deps.logger
 * @param {object} deps.auditRepository  audit trail (SQL)
 */
export function createAuthService({ db, repository, auditRepository, passwords, tokens, clock, authConfig, logger }) {
  /** Creates the token pair the client receives after login or refresh. */
  function issueTokens({ userId, sessionId, role, refreshToken, sessionExpiresAt }) {
    const access = tokens.signAccessToken({ userId, sessionId, role });
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt.toISOString(),
      refreshToken,
      refreshTokenExpiresAt: sessionExpiresAt,
      sessionId,
    };
  }

  return {
    /** Registers a new customer and returns the new user (without the password hash). */
    async register({ username, email, password }) {
      passwords.checkPolicy(password);
      const passwordHash = await passwords.hash(password);
      const now = toDbTimestamp(clock.now());
      const userId = await db.withTransaction((connection) =>
        repository.createUser(connection, { username, email, passwordHash, role: 'CUSTOMER', now }),
      );
      logger.info({ event: 'user_registered', userId });
      return db.withConnection((connection) => repository.findUserById(connection, userId));
    },

    /**
     * Checks the password and starts a session. Throws 401 INVALID_CREDENTIALS on any failure.
     * @param {string} [requestId] the X-Request-Id, stored with the audit record when the account locks
     */
    async login({ username, password, clientType }, { requestId = 'no-request-id' } = {}) {
      const now = clock.now();
      const user = await db.withConnection((connection) => repository.findUserByUsername(connection, username));

      const isLocked = user?.lockedUntil && new Date(user.lockedUntil) > now;
      const canSignIn = user && user.status === 'ACTIVE' && user.role !== 'SYSTEM' && !isLocked;

      // Always run bcrypt, even when we already know the answer, so timing reveals nothing.
      const passwordMatches = await passwords.verify(password, canSignIn ? user.passwordHash : null);

      if (!canSignIn || !passwordMatches) {
        if (user && canSignIn) {
          // A real account with a wrong password: count it (and maybe lock the account).
          // A lock is a security event, so it gets an audit record in the same transaction.
          await db.withTransaction(async (connection) => {
            const lockUntil = toDbTimestamp(addSeconds(now, authConfig.lockSeconds));
            const { locked } = await repository.recordFailedLogin(connection, {
              userId: user.userId,
              maxAttempts: authConfig.maxFailedLogins,
              lockUntil,
            });
            if (locked) {
              await auditRepository.addEvent(connection, {
                actorUserId: null,
                action: 'ACCOUNT_LOCKED',
                resourceType: 'app_user',
                resourceKey: user.userId,
                correlationId: requestId,
                occurredAt: toDbTimestamp(now),
                metadata: { reason: 'TOO_MANY_FAILED_LOGINS', maxAttempts: authConfig.maxFailedLogins, lockedUntil: lockUntil },
              });
              logger.warn({ event: 'account_locked', userId: user.userId });
            }
          });
        }
        logger.info({ event: 'login_failed', reason: !user ? 'UNKNOWN_USER' : isLocked ? 'LOCKED' : canSignIn ? 'WRONG_PASSWORD' : 'NOT_ALLOWED' });
        throw invalidCredentials();
      }

      const sessionExpiresAt = toDbTimestamp(addSeconds(now, authConfig.sessionTtlSeconds));
      const refresh = tokens.newRefreshToken();
      const sessionId = await db.withTransaction(async (connection) => {
        await repository.recordSuccessfulLogin(connection, { userId: user.userId });
        const newSessionId = await repository.createSession(connection, {
          userId: user.userId,
          clientType,
          issuedAt: toDbTimestamp(now),
          expiresAt: sessionExpiresAt,
        });
        await repository.createRefreshToken(connection, {
          sessionId: newSessionId,
          tokenHash: refresh.hash,
          parentTokenId: null,
          issuedAt: toDbTimestamp(now),
          expiresAt: sessionExpiresAt,
        });
        return newSessionId;
      });

      logger.info({ event: 'login_succeeded', userId: user.userId, sessionId });
      return {
        ...issueTokens({ userId: user.userId, sessionId, role: user.role, refreshToken: refresh.token, sessionExpiresAt }),
        user,
      };
    },

    /**
     * Swaps a refresh token for a new access token and a new refresh token.
     * Errors: 401 REFRESH_TOKEN_INVALID, REFRESH_TOKEN_REUSED or SESSION_EXPIRED.
     */
    async refresh({ refreshToken }) {
      if (!refreshToken) throw unauthorized('REFRESH_TOKEN_INVALID', 'Please sign in again.');
      const now = clock.now();
      const nowText = toDbTimestamp(now);
      const tokenHash = tokens.hashRefreshToken(refreshToken);
      const next = tokens.newRefreshToken();

      // The transaction returns an outcome instead of throwing, so that "revoke on reuse" and
      // "mark expired" are committed before we answer with 401.
      const outcome = await db.withTransaction(async (connection) => {
        const stored = await repository.findRefreshTokenForUpdate(connection, tokenHash);
        if (!stored) return { kind: 'INVALID' };

        if (stored.status === 'ROTATED' || stored.status === 'REVOKED') {
          // An old token was used again. Someone may have copied it, so end the whole session.
          const revoked = await repository.revokeSession(connection, { sessionId: stored.sessionId, reason: 'REFRESH_REUSE', now: nowText });
          await repository.revokeActiveRefreshTokens(connection, { sessionId: stored.sessionId, now: nowText });
          return { kind: 'REUSED', sessionId: stored.sessionId, revoked };
        }

        const sessionUsable = stored.sessionStatus === 'ACTIVE' && new Date(stored.sessionExpiresAt) > now && stored.userStatus === 'ACTIVE';
        const tokenUsable = stored.status === 'ACTIVE' && new Date(stored.expiresAt) > now;
        if (!sessionUsable || !tokenUsable) {
          await repository.markRefreshTokenExpired(connection, { tokenId: stored.tokenId });
          if (stored.sessionStatus === 'ACTIVE' && new Date(stored.sessionExpiresAt) <= now) {
            await repository.expireSession(connection, { sessionId: stored.sessionId });
          }
          return { kind: 'EXPIRED' };
        }

        await repository.markRefreshTokenRotated(connection, { tokenId: stored.tokenId, now: nowText });
        await repository.createRefreshToken(connection, {
          sessionId: stored.sessionId,
          tokenHash: next.hash,
          parentTokenId: stored.tokenId,
          issuedAt: nowText,
          // The new token never outlives the session.
          expiresAt: stored.sessionExpiresAt,
        });
        await repository.touchSession(connection, { sessionId: stored.sessionId, now: nowText });
        return { kind: 'ROTATED', stored };
      });

      if (outcome.kind === 'INVALID') throw unauthorized('REFRESH_TOKEN_INVALID', 'Please sign in again.');
      if (outcome.kind === 'EXPIRED') throw unauthorized('SESSION_EXPIRED', 'Your session has ended. Please sign in again.');
      if (outcome.kind === 'REUSED') {
        logger.warn({ event: 'refresh_token_reused', sessionId: outcome.sessionId, sessionRevoked: outcome.revoked });
        throw unauthorized('REFRESH_TOKEN_REUSED', 'For your safety this session was ended. Please sign in again.');
      }

      const { stored } = outcome;
      return issueTokens({
        userId: stored.userId,
        sessionId: stored.sessionId,
        role: stored.role,
        refreshToken: next.token,
        sessionExpiresAt: stored.sessionExpiresAt,
      });
    },

    /** Ends the session and all its refresh tokens. Safe to call twice. */
    async logout({ sessionId }) {
      const now = toDbTimestamp(clock.now());
      await db.withTransaction(async (connection) => {
        await repository.revokeSession(connection, { sessionId, reason: 'LOGOUT', now });
        await repository.revokeActiveRefreshTokens(connection, { sessionId, now });
      });
      logger.info({ event: 'logout', sessionId });
    },

    /**
     * Turns verified token claims into the signed-in user for this request.
     * Refuses tokens whose session ended, expired or belongs to another user.
     */
    async resolveSession({ userId, sessionId }) {
      const session = await db.withConnection((connection) => repository.findSessionWithUser(connection, sessionId));
      const now = clock.now();
      const usable =
        session &&
        session.userId === userId &&
        session.status === 'ACTIVE' &&
        new Date(session.expiresAt) > now &&
        session.userStatus === 'ACTIVE';
      if (!usable) throw unauthorized('SESSION_ENDED', 'Your session has ended. Please sign in again.');
      return {
        userId: session.userId,
        sessionId: session.sessionId,
        username: session.username,
        role: session.role,
        mfaVerifiedAt: session.mfaVerifiedAt,
      };
    },

    /** The signed-in user's profile, including their active staff roles. */
    async getProfile(userId) {
      const now = toDbTimestamp(clock.now());
      return db.withConnection(async (connection) => {
        const user = await repository.findUserById(connection, userId);
        if (!user) throw unauthorized('SESSION_ENDED', 'Your session has ended. Please sign in again.');
        const staffRoles = user.role === 'STAFF' ? await repository.findActiveStaffRoles(connection, { userId, now }) : [];
        return { user, staffRoles };
      });
    },

    /** Active staff role grants of a user, read fresh from the database. */
    async getActiveStaffRoles(userId) {
      const now = toDbTimestamp(clock.now());
      return db.withConnection((connection) => repository.findActiveStaffRoles(connection, { userId, now }));
    },
  };
}
