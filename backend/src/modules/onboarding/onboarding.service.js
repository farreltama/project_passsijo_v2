/**
 * Onboarding (slice C3): the risk profile and the application that opens a paper account.
 *
 *   getQuestionnaire     the current questions                       GET  /risk-questionnaire
 *   recordAssessment     score my answers and keep the result        POST /risk-assessments
 *   listMyAssessments    my results, newest first, with their status GET  /risk-assessments
 *   submitApplication    apply; approved at once, account opened     POST /applications
 *   listMyApplications / getMyApplication                            GET  /applications[/{id}]
 *
 * Rules:
 * - Customers only (403 CUSTOMERS_ONLY for staff).
 * - The client names the questionnaire version it showed. If it is not the current one the answers
 *   are refused (409 QUESTIONNAIRE_OUTDATED), so nobody is scored on questions they never saw.
 * - Sending the same answers again while the result is still current changes nothing (200 with the
 *   existing result), so a retried request adds no rows. Different answers add a new result that
 *   supersedes the previous one.
 * - An application needs, checked inside its transaction: the current terms accepted (403
 *   TERMS_NOT_ACCEPTED), a current risk profile (403 RISK_PROFILE_REQUIRED or RISK_PROFILE_EXPIRED)
 *   and no open paper account (409 ACCOUNT_ALREADY_EXISTS). When all hold, the system approves it
 *   and opens the account, first run and starting cash in the SAME transaction (guide 12.1). The
 *   history gets CREATED and SUBMITTED (customer) and APPROVED (system).
 * - POST /applications needs an Idempotency-Key (operation OPEN_ACCOUNT): a retried request never
 *   opens a second account or gives a second starting balance. A 403 is not stored for the key, so
 *   after accepting the terms or answering the questionnaire the same request can be sent again.
 * - The user row is locked first in every write here, so two requests of the same user wait for
 *   each other (no two accounts, no forked chain of results).
 */
import { isUniqueViolation, violatedConstraint } from '../../db/oracleErrors.js';
import { badRequest, conflict, forbidden, notFound } from '../../shared/errors.js';
import { toDbTimestamp } from '../../shared/time.js';
import {
  answerProblems,
  APPROVAL_REASON,
  assessmentStatus,
  newApplicationNumber,
  QUESTIONNAIRE_VERSION,
  questionnaireView,
  SCORING_VERSION,
  scoreAnswers,
  validUntil,
} from './onboarding.rules.js';

const APPLICATION_NUMBER_CONSTRAINT = 'UQ_BNS_ACCOUNT_APPLICATION_APPLICATION_NUMBER';

function requireCustomer(userRole, what) {
  if (userRole !== 'CUSTOMER') throw forbidden('CUSTOMERS_ONLY', `Only customers can ${what}.`);
}

/** An assessment as the API shows it to its owner. */
const assessmentView = (assessment, status) => ({
  assessmentId: assessment.assessmentId,
  questionnaireVersion: assessment.questionnaireVersion,
  scoringVersion: assessment.scoringVersion,
  answers: assessment.answers,
  score: assessment.score,
  riskBand: assessment.riskBand,
  completedAt: assessment.completedAt,
  validUntil: assessment.validUntil,
  status,
  supersedesAssessmentId: assessment.supersedesAssessmentId,
});

const sameAnswers = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createOnboardingService({ db, repository, accountsRepository, accounts, consent, idempotency, clock }) {
  /** Inserts the application, drawing a new number in the very rare case the random one is taken. */
  async function insertApplication(connection, fields, now) {
    for (let attempt = 1; ; attempt++) {
      try {
        const applicationNumber = newApplicationNumber(now);
        const applicationId = await repository.insertApplication(connection, { ...fields, applicationNumber });
        return { applicationId, applicationNumber };
      } catch (error) {
        // Oracle undoes only the failed statement, so the transaction can go on with a new number.
        if (attempt >= 3 || !isUniqueViolation(error) || violatedConstraint(error) !== APPLICATION_NUMBER_CONSTRAINT) throw error;
      }
    }
  }

  return {
    getQuestionnaire: () => questionnaireView(),

    /** GET /risk-assessments */
    async listMyAssessments(userId) {
      const now = clock.now();
      const list = await db.withConnection((connection) => repository.listAssessments(connection, userId));
      return list.map((assessment, index) => assessmentView(assessment, assessmentStatus(assessment, { newest: index === 0, now })));
    },

    /**
     * POST /risk-assessments
     * @returns {Promise<{ created: boolean, assessment: object }>}
     */
    async recordAssessment({ userId, userRole, questionnaireVersion, answers }) {
      requireCustomer(userRole, 'complete the risk profile');
      if (questionnaireVersion !== QUESTIONNAIRE_VERSION) {
        throw conflict('QUESTIONNAIRE_OUTDATED', 'The questionnaire has changed. Please load it again and answer the current questions.', {
          currentVersion: QUESTIONNAIRE_VERSION,
        });
      }
      const problems = answerProblems(answers);
      if (problems.length > 0) {
        throw badRequest(
          'VALIDATION_FAILED',
          'Please answer every question with one of its options.',
          problems.map((p) => ({ location: 'body', field: p.field, issue: p.issue, message: 'Choose one of the listed options.' })),
        );
      }
      const scored = scoreAnswers(answers);
      return db.withTransaction(async (connection) => {
        const now = clock.now();
        await accountsRepository.lockUser(connection, userId);
        const latest = await repository.findLatestAssessment(connection, userId);
        if (
          latest &&
          latest.questionnaireVersion === QUESTIONNAIRE_VERSION &&
          latest.scoringVersion === SCORING_VERSION &&
          sameAnswers(latest.answers, scored.answers) &&
          assessmentStatus(latest, { newest: true, now }) === 'CURRENT'
        ) {
          return { created: false, assessment: assessmentView(latest, 'CURRENT') };
        }
        const completedAt = toDbTimestamp(now);
        const assessment = {
          questionnaireVersion: QUESTIONNAIRE_VERSION,
          scoringVersion: SCORING_VERSION,
          answers: scored.answers,
          score: scored.score,
          riskBand: scored.riskBand,
          completedAt,
          validUntil: toDbTimestamp(validUntil(now)),
          supersedesAssessmentId: latest?.assessmentId ?? null,
        };
        const assessmentId = await repository.insertAssessment(connection, { userId, ...assessment });
        return { created: true, assessment: assessmentView({ assessmentId, ...assessment }, 'CURRENT') };
      });
    },

    /** POST /applications (Idempotency-Key required). */
    async submitApplication({ userId, userRole, idempotencyKey, accountLabel }) {
      requireCustomer(userRole, 'apply for a paper account');
      return idempotency.run({
        userId,
        operation: 'OPEN_ACCOUNT',
        idempotencyKey,
        request: { route: 'POST /applications', body: { accountLabel: accountLabel ?? null } },
        work: async (connection) => {
          const now = clock.now();
          const at = toDbTimestamp(now);
          await accountsRepository.lockUser(connection, userId);
          if (!(await consent.isPermitted(connection, { userId, purposeCode: 'TERMS_ACCEPTANCE' }))) {
            throw forbidden('TERMS_NOT_ACCEPTED', 'Please accept the current terms before applying for a paper account.');
          }
          const assessment = await repository.findLatestAssessment(connection, userId);
          if (!assessment) {
            throw forbidden('RISK_PROFILE_REQUIRED', 'Please complete the risk profile before applying for a paper account.');
          }
          if (assessmentStatus(assessment, { newest: true, now }) !== 'CURRENT') {
            throw forbidden('RISK_PROFILE_EXPIRED', 'Your risk profile has expired. Please answer the questionnaire again before applying.');
          }

          const account = await accounts.openAccountIn(connection, { userId, label: accountLabel, now });
          const { applicationId, applicationNumber } = await insertApplication(
            connection,
            { userId, status: 'APPROVED', submittedAt: at, decisionAt: at, decisionReason: APPROVAL_REASON, accountId: account.accountId },
            now,
          );
          await repository.addEvents(connection, applicationId, [
            { eventType: 'CREATED', actorType: 'CUSTOMER', actorUserId: userId, occurredAt: at },
            { eventType: 'SUBMITTED', actorType: 'CUSTOMER', actorUserId: userId, occurredAt: at },
            { eventType: 'APPROVED', actorType: 'SYSTEM', actorUserId: null, occurredAt: at, reason: APPROVAL_REASON },
          ]);
          await repository.linkAssessment(connection, { assessmentId: assessment.assessmentId, applicationId });

          return {
            httpStatus: 201,
            resourceType: 'account_application',
            resourceKey: String(applicationId),
            accountId: account.accountId,
            paperRunId: account.activeRun.paperRunId,
            body: {
              applicationId,
              applicationNumber,
              mode: 'DEMO',
              status: 'APPROVED',
              submittedAt: at,
              decisionAt: at,
              decisionReason: APPROVAL_REASON,
              accountId: account.accountId,
              createdAt: at,
              riskAssessment: { assessmentId: assessment.assessmentId, riskBand: assessment.riskBand, questionnaireVersion: assessment.questionnaireVersion },
              account,
            },
          };
        },
      });
    },

    /** GET /applications */
    listMyApplications(userId) {
      return db.withConnection((connection) => repository.listApplications(connection, userId));
    },

    /** GET /applications/{id}: one of my applications with its history. */
    async getMyApplication(userId, applicationId) {
      return db.withReadOnlySnapshot(async (connection) => {
        const application = await repository.findApplication(connection, { userId, applicationId });
        if (!application) throw notFound('APPLICATION_NOT_FOUND', 'Application not found.');
        return { ...application, events: await repository.listEvents(connection, applicationId) };
      });
    },
  };
}
