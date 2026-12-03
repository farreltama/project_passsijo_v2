/**
 * Slice C1 against real Oracle: the account experience around trading.
 *
 *   - display preferences and consent / terms decisions (/me/preferences, /me/consents)
 *   - the terms gate: no paper account before the current terms are accepted
 *
 * Every test registers NEW customers, so earlier runs never change the expected results.
 * Run with: npm run test:integration (see oracleTestApp.js for the safety switch).
 */
import { randomUUID } from 'node:crypto';
import { acceptCurrentTerms, apiClient, createOracleTestApp, describeOracle, newCustomer } from '../helpers/oracleTestApp.js';

describeOracle('Slice C1 account experience on Oracle', () => {
  let app;
  let db;
  let close;

  beforeAll(async () => {
    ({ app, db, close } = await createOracleTestApp());
  });

  afterAll(async () => {
    await close?.();
  });

  const customer = async () => {
    const user = await newCustomer(app, { acceptTerms: false });
    return { ...user, api: apiClient(app, user.accessToken) };
  };

  describe('preferences', () => {
    test('defaults first; a change keeps the fields it does not send', async () => {
      const { api } = await customer();
      const first = await api.get('/api/v1/me/preferences').expect(200);
      expect(first.body).toEqual({ languageCode: 'id', hideBalances: false, textScale: 1, theme: 'SYSTEM', updatedAt: null });

      await api.put('/api/v1/me/preferences', { languageCode: 'en', textScale: 1.25 }).expect(200);
      const saved = await api.put('/api/v1/me/preferences', { hideBalances: true }).expect(200);
      expect(saved.body).toEqual(expect.objectContaining({ languageCode: 'en', hideBalances: true, textScale: 1.25, theme: 'SYSTEM' }));
      expect((await api.get('/api/v1/me/preferences').expect(200)).body).toEqual(saved.body);
    });

    test('bad values and empty changes are refused', async () => {
      const { api } = await customer();
      for (const body of [{}, { textScale: 2 }, { textScale: 1.255 }, { theme: 'PINK' }, { languageCode: 'fr' }, { role: 'STAFF' }]) {
        const res = await api.put('/api/v1/me/preferences', body).expect(400);
        expect(res.body.error.code).toBe('VALIDATION_FAILED');
      }
    });
  });

  describe('consents and terms', () => {
    const consentOf = async (api, purposeCode) =>
      (await api.get('/api/v1/me/consents').expect(200)).body.data.find((c) => c.purposeCode === purposeCode);

    test('every current policy is listed; a new user has decided nothing', async () => {
      const { api } = await customer();
      const res = await api.get('/api/v1/me/consents').expect(200);
      expect(res.body.data.map((c) => c.purposeCode)).toEqual(expect.arrayContaining(['TERMS_ACCEPTANCE', 'PORTFOLIO_AI', 'MARKETING_COMMUNICATIONS']));
      expect(res.body.data.every((c) => c.status === 'NO_DECISION' && c.permitted === false)).toBe(true);
      expect(res.body.data.find((c) => c.purposeCode === 'TERMS_ACCEPTANCE')).toEqual(
        expect.objectContaining({ policyKind: 'TERMS', allowedActions: ['ACCEPT', 'DECLINE'] }),
      );
    });

    test('decisions are appended; the newest counts; repeating one adds nothing', async () => {
      const { api, userId } = await customer();
      const terms = await consentOf(api, 'TERMS_ACCEPTANCE');
      const accept = { purposeCode: 'TERMS_ACCEPTANCE', version: terms.version, action: 'ACCEPT' };

      const first = await api.post('/api/v1/me/consents', accept).expect(201);
      expect(first.body).toEqual(expect.objectContaining({ status: 'ACCEPTED', permitted: true }));
      const again = await api.post('/api/v1/me/consents', accept).expect(200);
      expect(again.body.lastDecision.consentEventId).toBe(first.body.lastDecision.consentEventId);

      await api.post('/api/v1/me/consents', { ...accept, action: 'DECLINE' }).expect(201);
      expect(await consentOf(api, 'TERMS_ACCEPTANCE')).toEqual(expect.objectContaining({ status: 'DECLINED', permitted: false }));

      const rows = await db.withConnection((c) =>
        c.execute('SELECT action, sequence_no FROM bns_consent_event WHERE user_id = :userId ORDER BY sequence_no', { userId }),
      );
      expect(rows.rows.map((r) => [r.ACTION, r.SEQUENCE_NO])).toEqual([['ACCEPT', '1'], ['DECLINE', '2']]);
    });

    test('wrong action for the kind, outdated version and unknown purpose are refused', async () => {
      const { api } = await customer();
      const marketing = await consentOf(api, 'MARKETING_COMMUNICATIONS');

      const wrongAction = await api.post('/api/v1/me/consents', { purposeCode: 'MARKETING_COMMUNICATIONS', version: marketing.version, action: 'ACCEPT' }).expect(400);
      expect(wrongAction.body.error.code).toBe('CONSENT_ACTION_NOT_ALLOWED');

      const outdated = await api.post('/api/v1/me/consents', { purposeCode: 'MARKETING_COMMUNICATIONS', version: marketing.version + 1, action: 'GRANT' }).expect(409);
      expect(outdated.body.error).toEqual(expect.objectContaining({ code: 'POLICY_VERSION_OUTDATED', details: { currentVersion: marketing.version } }));

      await api.post('/api/v1/me/consents', { purposeCode: 'NEWSLETTER', version: 1, action: 'GRANT' }).expect(400);
    });

    test('decisions sent at the same moment still get distinct sequence numbers (the user row is locked)', async () => {
      const { api, userId } = await customer();
      const marketing = await consentOf(api, 'MARKETING_COMMUNICATIONS');
      const actions = ['GRANT', 'REVOKE', 'GRANT', 'REVOKE', 'GRANT', 'REVOKE'];
      await Promise.all(actions.map((action) => api.post('/api/v1/me/consents', { purposeCode: 'MARKETING_COMMUNICATIONS', version: marketing.version, action })));

      const rows = await db.withConnection((c) =>
        c.execute('SELECT sequence_no FROM bns_consent_event WHERE user_id = :userId ORDER BY sequence_no', { userId }),
      );
      const numbers = rows.rows.map((r) => Number(r.SEQUENCE_NO));
      expect(numbers).toEqual(numbers.map((_n, i) => i + 1)); // 1, 2, 3, ... with no gaps or repeats
      expect(numbers.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('terms gate on account opening', () => {
    test('no account before the current terms are accepted; the same key works after accepting', async () => {
      const { api, accessToken } = await customer();
      const key = randomUUID();
      const refused = await api.post('/api/v1/accounts', {}, key).expect(403);
      expect(refused.body.error.code).toBe('TERMS_NOT_ACCEPTED');

      // Declining is a decision too, but it does not open the gate.
      const terms = (await api.get('/api/v1/me/consents').expect(200)).body.data.find((c) => c.purposeCode === 'TERMS_ACCEPTANCE');
      await api.post('/api/v1/me/consents', { purposeCode: 'TERMS_ACCEPTANCE', version: terms.version, action: 'DECLINE' }).expect(201);
      expect((await api.post('/api/v1/accounts', {}, key).expect(403)).body.error.code).toBe('TERMS_NOT_ACCEPTED');

      await acceptCurrentTerms(app, accessToken);
      const opened = await api.post('/api/v1/accounts', {}, key).expect(201);
      expect(opened.body).toEqual(expect.objectContaining({ mode: 'PAPER', status: 'ACTIVE' }));
    });
  });
});
