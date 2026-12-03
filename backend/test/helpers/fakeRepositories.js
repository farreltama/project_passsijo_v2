/**
 * In-memory repositories with the same functions as the Oracle ones.
 *
 * They follow the same rules as the SQL (unique usernames, "only ACTIVE rows change", one ACTIVE
 * refresh token per session, ...), so API tests exercise the real services and middleware.
 * Data lives in `store.data`, which fakeDb.js restores when a transaction fails.
 */
import { conflict } from '../../src/shared/errors.js';

/** A fresh store with demo data: two customers, one staff admin, accounts, instruments, quotes. */
export function createStore() {
  return {
    data: {
      nextId: 1000,
      users: [
        { userId: 1, username: 'budi', passwordHash: null, role: 'CUSTOMER', status: 'ACTIVE', email: null, emailVerifiedAt: null, failedLoginCount: 0, lockedUntil: null },
        { userId: 2, username: 'sari', passwordHash: null, role: 'CUSTOMER', status: 'ACTIVE', email: null, emailVerifiedAt: null, failedLoginCount: 0, lockedUntil: null },
        { userId: 3, username: 'admin', passwordHash: null, role: 'STAFF', status: 'ACTIVE', email: null, emailVerifiedAt: null, failedLoginCount: 0, lockedUntil: null },
        { userId: 4, username: 'system', passwordHash: null, role: 'SYSTEM', status: 'ACTIVE', email: null, emailVerifiedAt: null, failedLoginCount: 0, lockedUntil: null },
      ],
      sessions: [],
      refreshTokens: [],
      roleGrants: [{ userId: 3, code: 'ADMIN', validFrom: '2026-01-01T00:00:00.000Z', expiresAt: null, revokedAt: null }],
      accounts: [
        { accountId: 11, userId: 1, label: 'Budi paper', mode: 'PAPER', currency: 'IDR', status: 'ACTIVE', createdAt: '2026-03-01T00:00:00.000Z' },
        { accountId: 22, userId: 2, label: 'Sari paper', mode: 'PAPER', currency: 'IDR', status: 'ACTIVE', createdAt: '2026-03-01T00:00:00.000Z' },
      ],
      runs: [
        { paperRunId: 101, accountId: 11, status: 'ACTIVE', startedAt: '2026-03-01T00:00:00.000Z', endedAt: null, rulesVersion: 'SIM-RULES-1.2', engineVersion: 'SIM-ENGINE-1.1', cashAvailabilityPolicy: 'SETTLED_ONLY' },
      ],
      instruments: [
        { instrumentId: 1, symbol: 'BNSA', name: 'Bank Nusa (SIM)', status: 'ACTIVE', assetType: 'EQUITY', currency: 'IDR', venueCode: 'SIM-IDX', lotSize: 100, settlementDays: 2 },
        { instrumentId: 2, symbol: 'AAAA', name: 'Alpha (SIM)', status: 'ACTIVE', assetType: 'EQUITY', currency: 'IDR', venueCode: 'SIM-IDX', lotSize: 100, settlementDays: 2 },
      ],
      quotes: [
        { instrumentId: 1, quoteId: 9, observedAt: '2026-12-02T03:00:00.000Z', lastPrice: '5025.00', bidPrice: '5020.00', askPrice: '5025.00', tradingStatus: 'TRADING', sourceSequence: 7, dataMode: 'SYNTHETIC', datasetName: 'SIM' },
      ],
      policy: { versionCode: 'SIM-RULES-1.2', maxQuoteAgeSeconds: 15 },
      dailyBars: [
        { instrumentId: 1, sessionDate: '2026-12-01', open: '5000.00', high: '5050.00', low: '4975.00', close: '5025.00', previousClose: '5000.00', lowerLimit: '4000.00', upperLimit: '6250.00', volume: 1200, turnover: '6030000.00', isFinal: true, revisionNo: 1, availableAt: '2026-12-01T01:45:00.000Z' },
        { instrumentId: 1, sessionDate: '2026-12-02', open: '5025.00', high: '5025.00', low: '5025.00', close: '5025.00', previousClose: '5025.00', lowerLimit: '4025.00', upperLimit: '6275.00', volume: 0, turnover: '0.00', isFinal: false, revisionNo: 1, availableAt: '2026-12-02T01:45:00.000Z' },
      ],
      indexLevels: [
        { indexId: 1, code: 'SIMCOMP', name: 'Composite (SIM)', methodology: 'SIM index methodology v1', sessionDate: '2026-03-02', open: '7200.0000', high: '7250.0000', low: '7190.0000', close: '7231.8000', previousClose: '7200.0000', availableAt: '2026-03-02T09:30:00.000Z' },
        { indexId: 2, code: 'SIMNEW', name: 'No data yet (SIM)', methodology: 'SIM index methodology v1', sessionDate: null, open: null, high: null, low: null, close: null, previousClose: null, availableAt: null },
      ],
      tradingDays: [
        {
          sessionId: 700, venueCode: 'SIM-IDX', timeZone: 'Asia/Jakarta', sessionDate: '2026-12-02', isSettlementDay: true,
          opensAt: '2026-12-02T02:00:00.000Z', closesAt: '2026-12-02T09:00:00.000Z',
          phases: [
            { phaseCode: 'PRE_OPENING', sequenceNo: 1, startsAt: '2026-12-02T01:45:00.000Z', endsAt: '2026-12-02T02:00:00.000Z', acceptsOrders: true, allowsMatching: false },
            { phaseCode: 'SESSION_1', sequenceNo: 2, startsAt: '2026-12-02T02:00:00.000Z', endsAt: '2026-12-02T05:00:00.000Z', acceptsOrders: true, allowsMatching: true },
          ],
        },
      ],
      serviceEvents: [],
      auditEvents: [],
      opsBacklogs: {
        outbox: { due: 0, oldestDueAt: null, expiredClaims: 0, dead: 0 },
        settlements: { overdue: 0, oldestDueAt: null },
        unknownOrders: { count: 0, oldestSince: null },
        market: { newestQuoteAt: '2026-12-02T03:00:00.000Z' },
      },
      validationViolations: 0,
    },
  };
}

const later = (a, b) => new Date(a) > new Date(b);

export function createFakeRepositories(store) {
  const d = () => store.data;
  const newId = () => ++d().nextId;

  const auth = {
    async findUserByUsername(_c, username) {
      const user = d().users.find((u) => u.username === username);
      return user ? { ...user } : null;
    },
    async findUserById(_c, userId) {
      const user = d().users.find((u) => u.userId === userId);
      return user ? { ...user } : null;
    },
    async createUser(_c, { username, email, passwordHash, role }) {
      if (d().users.some((u) => u.username === username)) throw conflict('USERNAME_TAKEN', 'This username is already used.');
      if (email && d().users.some((u) => u.email === email)) throw conflict('EMAIL_TAKEN', 'This e-mail address is already used.');
      const userId = newId();
      d().users.push({ userId, username, passwordHash, role, status: 'ACTIVE', email: email ?? null, emailVerifiedAt: null, failedLoginCount: 0, lockedUntil: null });
      return userId;
    },
    async recordFailedLogin(_c, { userId, maxAttempts, lockUntil }) {
      const user = d().users.find((u) => u.userId === userId);
      if (user.failedLoginCount + 1 >= maxAttempts) {
        user.lockedUntil = lockUntil;
        user.failedLoginCount = 0;
        return { locked: true };
      }
      user.failedLoginCount += 1;
      return { locked: false };
    },
    async recordSuccessfulLogin(_c, { userId }) {
      const user = d().users.find((u) => u.userId === userId);
      user.failedLoginCount = 0;
      user.lockedUntil = null;
    },
    async createSession(_c, { userId, clientType, issuedAt, expiresAt }) {
      const sessionId = newId();
      d().sessions.push({ sessionId, userId, clientType, status: 'ACTIVE', issuedAt, expiresAt, lastSeenAt: issuedAt, mfaVerifiedAt: null, revokedAt: null, revokeReason: null });
      return sessionId;
    },
    async findSessionWithUser(_c, sessionId) {
      const session = d().sessions.find((s) => s.sessionId === sessionId);
      if (!session) return null;
      const user = d().users.find((u) => u.userId === session.userId);
      return { sessionId, userId: session.userId, status: session.status, expiresAt: session.expiresAt, mfaVerifiedAt: session.mfaVerifiedAt, username: user.username, role: user.role, userStatus: user.status };
    },
    async touchSession(_c, { sessionId, now }) {
      d().sessions.find((s) => s.sessionId === sessionId).lastSeenAt = now;
    },
    async revokeSession(_c, { sessionId, reason, now }) {
      const session = d().sessions.find((s) => s.sessionId === sessionId && s.status === 'ACTIVE');
      if (!session) return false;
      Object.assign(session, { status: 'REVOKED', revokedAt: now, revokeReason: reason });
      return true;
    },
    async expireSession(_c, { sessionId }) {
      const session = d().sessions.find((s) => s.sessionId === sessionId && s.status === 'ACTIVE');
      if (session) session.status = 'EXPIRED';
    },
    async revokeActiveRefreshTokens(_c, { sessionId, now }) {
      for (const token of d().refreshTokens) {
        if (token.sessionId === sessionId && token.status === 'ACTIVE') Object.assign(token, { status: 'REVOKED', revokedAt: now });
      }
    },
    async createRefreshToken(_c, { sessionId, tokenHash, parentTokenId, issuedAt, expiresAt }) {
      // Same rule as the unique index UX_BNS_REFRESH_TOKEN_ACTIVE.
      if (d().refreshTokens.some((t) => t.sessionId === sessionId && t.status === 'ACTIVE')) throw new Error('ORA-00001 UX_BNS_REFRESH_TOKEN_ACTIVE');
      const tokenId = newId();
      d().refreshTokens.push({ tokenId, sessionId, tokenHash, parentTokenId, status: 'ACTIVE', issuedAt, expiresAt, usedAt: null, revokedAt: null });
      return tokenId;
    },
    async findRefreshTokenForUpdate(_c, tokenHash) {
      const token = d().refreshTokens.find((t) => t.tokenHash === tokenHash);
      if (!token) return null;
      const session = d().sessions.find((s) => s.sessionId === token.sessionId);
      const user = d().users.find((u) => u.userId === session.userId);
      return { tokenId: token.tokenId, sessionId: session.sessionId, status: token.status, expiresAt: token.expiresAt, userId: user.userId, sessionStatus: session.status, sessionExpiresAt: session.expiresAt, role: user.role, userStatus: user.status };
    },
    async markRefreshTokenRotated(_c, { tokenId, now }) {
      const token = d().refreshTokens.find((t) => t.tokenId === tokenId && t.status === 'ACTIVE');
      if (token) Object.assign(token, { status: 'ROTATED', usedAt: now });
    },
    async markRefreshTokenExpired(_c, { tokenId }) {
      const token = d().refreshTokens.find((t) => t.tokenId === tokenId && t.status === 'ACTIVE');
      if (token) token.status = 'EXPIRED';
    },
    async findActiveStaffRoles(_c, { userId, now }) {
      return d()
        .roleGrants.filter((g) => g.userId === userId && !g.revokedAt && !later(g.validFrom, now) && (!g.expiresAt || later(g.expiresAt, now)))
        .map((g) => ({ code: g.code, expiresAt: g.expiresAt }));
    },
  };

  const activeRunOf = (accountId) => {
    const run = d().runs.find((r) => r.accountId === accountId && r.status === 'ACTIVE');
    return run ? { paperRunId: run.paperRunId, startedAt: run.startedAt, rulesVersion: run.rulesVersion, cashAvailabilityPolicy: run.cashAvailabilityPolicy } : null;
  };
  const publicAccount = ({ userId: _owner, ...account }) => ({ ...account, activeRun: activeRunOf(account.accountId) });

  const accounts = {
    async listAccountsForUser(_c, userId) {
      return d().accounts.filter((a) => a.userId === userId).map(publicAccount);
    },
    async findAccountForUser(_c, { accountId, userId }) {
      const account = d().accounts.find((a) => a.accountId === accountId && a.userId === userId);
      return account ? publicAccount(account) : null;
    },
    async listRunsForAccount(_c, accountId) {
      return d().runs.filter((r) => r.accountId === accountId).map(({ accountId: _a, ...run }) => run);
    },
  };

  const market = {
    countInstruments: async () => d().instruments.length,
    async listInstruments(_c, { offset, limit }) {
      return [...d().instruments].sort((a, b) => a.symbol.localeCompare(b.symbol) || a.instrumentId - b.instrumentId).slice(offset, offset + limit);
    },
    async findInstrument(_c, { instrumentId }) {
      const instrument = d().instruments.find((i) => i.instrumentId === instrumentId);
      return instrument ? { ...instrument, priceStepRules: { bands: [] }, priceLimit: null } : null;
    },
    async findLatestQuote(_c, { instrumentId }) {
      const quote = d().quotes.find((q) => q.instrumentId === instrumentId);
      if (!quote) return null;
      const { instrumentId: _i, ...rest } = quote;
      return rest;
    },
    findActiveSimulationPolicy: async () => d().policy,
    async listDailyBars(_c, { instrumentId, from, to }) {
      return d().dailyBars.filter((b) => b.instrumentId === instrumentId && b.sessionDate >= from && b.sessionDate <= to).map(({ instrumentId: _i, ...bar }) => bar);
    },
    async listIndexLevels() {
      const dates = d().dailyBars.map((b) => b.sessionDate).sort();
      return { newestMarketSessionDate: dates.at(-1) ?? null, indices: d().indexLevels };
    },
    async findSession(_c, { sessionDate }) {
      const day = d().tradingDays.find((t) => t.sessionDate === sessionDate);
      if (!day) return null;
      const { phases: _p, ...session } = day;
      return session;
    },
    listPhases: async (_c, sessionId) => d().tradingDays.find((t) => t.sessionId === sessionId)?.phases ?? [],
  };

  // Newest event per service that is already in effect (same rule as the SQL).
  const serviceControls = {
    async findLatestEvents(_c, { environment, now }) {
      const latest = new Map();
      for (const event of d().serviceEvents) {
        if ((event.environment ?? environment) !== environment || later(event.effectiveAt, now)) continue;
        const current = latest.get(event.serviceCode);
        if (!current || !later(current.effectiveAt, event.effectiveAt)) latest.set(event.serviceCode, event);
      }
      return [...latest.values()].map(({ serviceCode, action, effectiveAt, expiresAt, reason }) => ({ serviceCode, action, effectiveAt, expiresAt, reason }));
    },
    async addEvent(_c, event) {
      const id = newId();
      d().serviceEvents.push({ id, ...event });
      return id;
    },
  };

  const audit = {
    async addEvent(_c, event) {
      const id = newId();
      d().auditEvents.push({ id, ...event });
      return id;
    },
  };

  const opsStatus = {
    readBacklogs: async () => structuredClone(d().opsBacklogs),
    countValidationViolations: async () => d().validationViolations,
  };

  return { auth, accounts, market, serviceControls, audit, opsStatus };
}
