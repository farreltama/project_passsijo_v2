/**
 * Slice C3 onboarding on Oracle (PASSSIJO_TEST): the risk profile and the application that opens a
 * paper account (developer guide 12.1).
 *
 * Covered: scoring and the chain of results, the terms and risk-profile gates, one transaction for
 * application + history + account + starting cash, idempotent retries, one account per customer
 * (also when two applications race), ownership, and the seeded demo applications.
 */
import { randomUUID } from 'node:crypto';
import { apiClient, completeRiskProfile, createOracleTestApp, demoPassword, describeOracle, newCustomer } from '../helpers/oracleTestApp.js';
import { signIn } from '../helpers/signIn.js';

const AGGRESSIVE = { q1: 'C', q2: 'C', q3: 'C', q4: 'C', q5: 'C' };
const MODERATE = { q1: 'B', q2: 'B', q3: 'B', q4: 'B', q5: 'B' };

describeOracle('Slice C3 onboarding on Oracle', () => {
  let app;
  let db;
  let close;

  beforeAll(async () => {
    ({ app, db, close } = await createOracleTestApp({ envOverrides: { LOGIN_RATE_LIMIT_PER_15_MIN: '1000' } }));
  });

  afterAll(async () => {
    await close?.();
  });

  /** A new customer with the terms accepted but no risk profile yet. */
  const customer = async () => {
    const user = await newCustomer(app, { riskProfile: false });
    return { ...user, api: apiClient(app, user.accessToken) };
  };

  const rows = (sql, binds) => db.withConnection(async (c) => (await c.execute(sql, binds)).rows);
  // NUMBER columns arrive as strings (oracle.js), so counts are turned into numbers here.
  const count = async (sql, binds) => Number((await rows(sql, binds))[0].N);

  test('risk profile: scored on the server, same answers change nothing, new answers supersede', async () => {
    const { api, userId } = await customer();
    expect((await api.get('/api/v1/risk-assessments').expect(200)).body.data).toEqual([]);

    const first = await api.post('/api/v1/risk-assessments', { questionnaireVersion: 'SIM-RQ-3', answers: AGGRESSIVE }).expect(201);
    expect(first.body).toMatchObject({ questionnaireVersion: 'SIM-RQ-3', scoringVersion: 'SIM-RS-3', score: 100, riskBand: 'AGGRESSIVE', status: 'CURRENT', supersedesAssessmentId: null });
    const months = (new Date(first.body.validUntil) - new Date(first.body.completedAt)) / 86_400_000;
    expect(months).toBeGreaterThanOrEqual(365);
    expect(months).toBeLessThanOrEqual(366);

    const same = await api.post('/api/v1/risk-assessments', { questionnaireVersion: 'SIM-RQ-3', answers: AGGRESSIVE }).expect(200);
    expect(same.body.assessmentId).toBe(first.body.assessmentId);

    const second = await api.post('/api/v1/risk-assessments', { questionnaireVersion: 'SIM-RQ-3', answers: MODERATE }).expect(201);
    expect(second.body).toMatchObject({ score: 50, riskBand: 'MODERATE', supersedesAssessmentId: first.body.assessmentId });

    const list = (await api.get('/api/v1/risk-assessments').expect(200)).body.data;
    expect(list.map((a) => [a.assessmentId, a.status])).toEqual([
      [second.body.assessmentId, 'CURRENT'],
      [first.body.assessmentId, 'SUPERSEDED'],
    ]);
    // Only option codes are stored, in question order.
    const stored = await rows('SELECT answers_protected, score FROM bns_risk_assessment WHERE user_id = :userId ORDER BY assessment_id', { userId });
    expect(stored.map((r) => [JSON.parse(r.ANSWERS_PROTECTED), Number(r.SCORE)])).toEqual([
      [AGGRESSIVE, 100],
      [MODERATE, 50],
    ]);
  });

  test('gates: no risk profile, then an expired one; the same key works once the profile is current', async () => {
    const { api, accessToken, userId } = await customer();
    const key = randomUUID();
    expect((await api.post('/api/v1/applications', {}, key).expect(403)).body.error.code).toBe('RISK_PROFILE_REQUIRED');

    const profile = await completeRiskProfile(app, accessToken);
    // Move the result 13 months into the past, so it has expired.
    await db.withTransaction((c) =>
      c.execute(
        `UPDATE bns_risk_assessment
            SET completed_at = completed_at - INTERVAL '400' DAY(3), valid_until = valid_until - INTERVAL '400' DAY(3)
          WHERE assessment_id = :id`,
        { id: profile.assessmentId },
      ),
    );
    expect((await api.get('/api/v1/risk-assessments').expect(200)).body.data[0].status).toBe('EXPIRED');
    expect((await api.post('/api/v1/applications', {}, key).expect(403)).body.error.code).toBe('RISK_PROFILE_EXPIRED');

    // Answering again (even with the same answers) gives a new current result.
    const fresh = await completeRiskProfile(app, accessToken);
    expect(fresh).toMatchObject({ status: 'CURRENT', supersedesAssessmentId: profile.assessmentId });
    await api.post('/api/v1/applications', {}, key).expect(201);
    expect(await count('SELECT COUNT(*) AS n FROM bns_account_application WHERE user_id = :userId', { userId })).toBe(1);
  });

  test('approval opens the account in the same transaction, with history, link and starting cash', async () => {
    const { api, accessToken, userId } = await customer();
    const profile = await completeRiskProfile(app, accessToken, AGGRESSIVE);
    const key = randomUUID();
    const res = await api.post('/api/v1/applications', { accountLabel: 'Latihan C3' }, key).expect(201);

    expect(res.body).toMatchObject({
      applicationNumber: expect.stringMatching(/^APP-\d{8}-[2-9A-HJ-NP-Z]{6}$/),
      mode: 'DEMO',
      status: 'APPROVED',
      decisionReason: expect.stringMatching(/simulasi/),
      riskAssessment: { assessmentId: profile.assessmentId, riskBand: 'AGGRESSIVE', questionnaireVersion: 'SIM-RQ-3' },
      account: { label: 'Latihan C3', mode: 'PAPER', status: 'ACTIVE', startingCash: '100000000.00', activeRun: { rulesVersion: 'SIM-RULES-1.2' } },
    });
    const { applicationId, accountId } = res.body;
    expect(res.body.account.accountId).toBe(accountId);
    expect(res.headers.location).toBe(`/api/v1/applications/${applicationId}`);

    const detail = (await api.get(`/api/v1/applications/${applicationId}`).expect(200)).body;
    expect(detail).toMatchObject({ applicationId, status: 'APPROVED', accountId });
    expect(detail.events.map((e) => [e.sequenceNo, e.eventType, e.actorType])).toEqual([
      [1, 'CREATED', 'CUSTOMER'],
      [2, 'SUBMITTED', 'CUSTOMER'],
      [3, 'APPROVED', 'SYSTEM'],
    ]);
    expect(JSON.stringify(detail)).not.toMatch(/actorUserId|userId/);
    expect((await api.get('/api/v1/applications').expect(200)).body.data).toEqual([expect.objectContaining({ applicationId, status: 'APPROVED' })]);

    // The account, its starting cash, the event for the notice and the receipt are all there.
    expect((await api.get('/api/v1/accounts').expect(200)).body.data).toEqual([expect.objectContaining({ accountId, label: 'Latihan C3' })]);
    const cash = (await api.get(`/api/v1/accounts/${accountId}/cash`).expect(200)).body;
    expect(cash.settledCash).toBe('100000000.00');
    expect(await rows('SELECT application_id FROM bns_risk_assessment WHERE assessment_id = :id', { id: profile.assessmentId })).toEqual([{ APPLICATION_ID: String(applicationId) }]);
    expect(await count(`SELECT COUNT(*) AS n FROM bns_outbox_event WHERE dedupe_key = 'account.opened:' || :accountId`, { accountId })).toBe(1);
    expect(
      await rows(
        `SELECT operation_code, outcome, resource_type, resource_key FROM bns_api_idempotency WHERE user_id = :userId AND idempotency_key = :key`,
        { userId, key },
      ),
    ).toEqual([{ OPERATION_CODE: 'OPEN_ACCOUNT', OUTCOME: 'COMPLETED', RESOURCE_TYPE: 'account_application', RESOURCE_KEY: String(applicationId) }]);
  });

  test('retries: the same key replays; a new key is refused and that refusal replays too', async () => {
    const { api, accessToken, userId } = await customer();
    await completeRiskProfile(app, accessToken);
    const key = randomUUID();
    const first = await api.post('/api/v1/applications', {}, key).expect(201);
    const again = await api.post('/api/v1/applications', {}, key).expect(201);
    expect(again.headers['idempotency-replayed']).toBe('true');
    expect(again.body).toEqual(first.body);

    const otherKey = randomUUID();
    const refused = await api.post('/api/v1/applications', { accountLabel: 'Kedua' }, otherKey).expect(409);
    expect(refused.body.error.code).toBe('ACCOUNT_ALREADY_EXISTS');
    const refusedAgain = await api.post('/api/v1/applications', { accountLabel: 'Kedua' }, otherKey).expect(409);
    expect(refusedAgain.headers['idempotency-replayed']).toBe('true');
    expect(refusedAgain.headers.location).toBeUndefined();

    // A refused application leaves no row behind; one account, one starting balance.
    expect(await count('SELECT COUNT(*) AS n FROM bns_account_application WHERE user_id = :userId', { userId })).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM bns_investment_account WHERE user_id = :userId', { userId })).toBe(1);
  });

  test('two applications at the same moment open one account', async () => {
    const { api, accessToken, userId } = await customer();
    await completeRiskProfile(app, accessToken);
    const results = await Promise.all([api.post('/api/v1/applications', {}), api.post('/api/v1/applications', {})]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await count('SELECT COUNT(*) AS n FROM bns_account_application WHERE user_id = :userId', { userId })).toBe(1);
    expect(await count('SELECT COUNT(*) AS n FROM bns_investment_account WHERE user_id = :userId', { userId })).toBe(1);
  });

  test("another customer's application and results stay hidden", async () => {
    const owner = await customer();
    await completeRiskProfile(app, owner.accessToken);
    const { applicationId } = (await owner.api.post('/api/v1/applications', {}).expect(201)).body;

    const stranger = await customer();
    expect((await stranger.api.get(`/api/v1/applications/${applicationId}`).expect(404)).body.error.code).toBe('APPLICATION_NOT_FOUND');
    expect((await stranger.api.get('/api/v1/applications/999999999').expect(404)).body.error.code).toBe('APPLICATION_NOT_FOUND');
    expect((await stranger.api.get('/api/v1/applications').expect(200)).body.data).toEqual([]);
    expect((await stranger.api.get('/api/v1/risk-assessments').expect(200)).body.data).toEqual([]);
  });

  test('the seeded demo applications and results read back (sim.budi)', async () => {
    const login = await signIn(app, { username: 'sim.budi', password: demoPassword() });
    const budi = apiClient(app, login.body.accessToken);
    const applications = (await budi.get('/api/v1/applications').expect(200)).body.data;
    const seeded = applications.find((a) => a.applicationNumber === 'SIM-APP-0001');
    expect(seeded).toMatchObject({ status: 'APPROVED', riskAssessment: { riskBand: 'MODERATE', questionnaireVersion: 'SIM-RQ-1' } });
    const detail = (await budi.get(`/api/v1/applications/${seeded.applicationId}`).expect(200)).body;
    expect(detail.events.map((e) => e.eventType)).toEqual(['CREATED', 'SUBMITTED', 'APPROVED']);

    // The seed's chain: SIM-RQ-2 supersedes SIM-RQ-1. Other tests may add newer results for budi.
    const results = (await budi.get('/api/v1/risk-assessments').expect(200)).body.data;
    const older = results.find((a) => a.questionnaireVersion === 'SIM-RQ-1');
    const newer = results.find((a) => a.questionnaireVersion === 'SIM-RQ-2');
    expect(newer.supersedesAssessmentId).toBe(older.assessmentId);
    expect(older.status).toBe('SUPERSEDED');
  });
});
