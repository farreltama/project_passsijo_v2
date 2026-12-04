/**
 * Onboarding routes (slice C3) with fake repositories: the checks that run before any database
 * work. The full flow (gates, account opening, idempotency, history) is tested against Oracle in
 * test/integration/onboarding.test.js.
 */
import request from 'supertest';
import { buildTestApp, DEMO_PASSWORD } from '../helpers/buildTestApp.js';
import { signIn as fullSignIn } from '../helpers/signIn.js';

async function signIn(app, username) {
  const res = await fullSignIn(app, { username, password: DEMO_PASSWORD });
  return { Authorization: `Bearer ${res.body.accessToken}` };
}

const ANSWERS = { q1: 'B', q2: 'B', q3: 'B', q4: 'B', q5: 'B' };

describe('onboarding routes', () => {
  test('every route needs a signed-in user', async () => {
    const { app } = await buildTestApp();
    for (const [method, path] of [
      ['get', '/api/v1/risk-questionnaire'],
      ['get', '/api/v1/risk-assessments'],
      ['post', '/api/v1/risk-assessments'],
      ['get', '/api/v1/applications'],
      ['post', '/api/v1/applications'],
      ['get', '/api/v1/applications/1'],
    ]) {
      expect((await request(app)[method](path).send({})).status).toBe(401);
    }
  });

  test('the questionnaire lists the questions without their points', async () => {
    const { app } = await buildTestApp();
    const res = await request(app).get('/api/v1/risk-questionnaire').set(await signIn(app, 'budi')).expect(200);
    expect(res.body).toMatchObject({ questionnaireVersion: 'SIM-RQ-3', scoringVersion: 'SIM-RS-3', validityMonths: 12 });
    expect(res.body.questions).toHaveLength(5);
    expect(JSON.stringify(res.body)).not.toMatch(/points/);
  });

  test('answers are checked before anything is stored', async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'budi');
    const post = (body) => request(app).post('/api/v1/risk-assessments').set(auth).send(body);

    const outdated = await post({ questionnaireVersion: 'SIM-RQ-1', answers: ANSWERS }).expect(409);
    expect(outdated.body.error).toMatchObject({ code: 'QUESTIONNAIRE_OUTDATED', details: { currentVersion: 'SIM-RQ-3' } });

    const incomplete = await post({ questionnaireVersion: 'SIM-RQ-3', answers: { ...ANSWERS, q5: undefined, q2: 'D' } }).expect(400);
    expect(incomplete.body.error.details).toEqual([
      expect.objectContaining({ field: 'answers.q2', issue: 'UNKNOWN_OPTION' }),
      expect.objectContaining({ field: 'answers.q5', issue: 'MISSING' }),
    ]);

    // Shape problems are caught by the schema: free text, unknown fields, a bad question id.
    await post({ questionnaireVersion: 'SIM-RQ-3', answers: { ...ANSWERS, q1: 'I am careful' } }).expect(400);
    await post({ questionnaireVersion: 'SIM-RQ-3', answers: ANSWERS, score: 100 }).expect(400);
    await post({ questionnaireVersion: 'SIM-RQ-3', answers: { ...ANSWERS, note: 'A' } }).expect(400);
  });

  test('staff cannot answer the questionnaire or apply', async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'admin');
    const assessed = await request(app).post('/api/v1/risk-assessments').set(auth).send({ questionnaireVersion: 'SIM-RQ-3', answers: ANSWERS }).expect(403);
    expect(assessed.body.error.code).toBe('CUSTOMERS_ONLY');
    const applied = await request(app).post('/api/v1/applications').set(auth).set('Idempotency-Key', crypto.randomUUID()).send({}).expect(403);
    expect(applied.body.error.code).toBe('CUSTOMERS_ONLY');
  });

  test('an application needs an Idempotency-Key and a clean body; the old POST /accounts is gone', async () => {
    const { app } = await buildTestApp();
    const auth = await signIn(app, 'budi');
    const noKey = await request(app).post('/api/v1/applications').set(auth).send({}).expect(400);
    expect(noKey.body.error.code).toBe('IDEMPOTENCY_KEY_REQUIRED');
    await request(app).post('/api/v1/applications').set(auth).set('Idempotency-Key', crypto.randomUUID()).send({ status: 'APPROVED' }).expect(400);
    await request(app).get('/api/v1/applications/abc').set(auth).expect(400);
    await request(app).post('/api/v1/accounts').set(auth).set('Idempotency-Key', crypto.randomUUID()).send({}).expect(404);
  });
});
