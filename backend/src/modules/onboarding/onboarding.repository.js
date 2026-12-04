/**
 * SQL for risk assessments and account applications (slice C3).
 * Every read filters by the owner's user id, so one customer never sees another's answers or
 * applications; a foreign id looks the same as a missing one.
 */
import { returningId } from '../../db/oracle.js';
import { toCount, toId } from '../../shared/ids.js';
import { sqlTimestampParam as tsParam, sqlTimestampText as tsText } from '../../shared/time.js';

const ASSESSMENT_SELECT = `
  SELECT assessment_id, application_id, questionnaire_version, scoring_version, answers_protected, score, risk_band,
         ${tsText('completed_at')} AS completed_at, ${tsText('valid_until')} AS valid_until, supersedes_assessment_id
    FROM bns_risk_assessment`;

function mapAssessment(row) {
  return {
    assessmentId: toId(row.ASSESSMENT_ID),
    applicationId: row.APPLICATION_ID === null ? null : toId(row.APPLICATION_ID),
    questionnaireVersion: row.QUESTIONNAIRE_VERSION,
    scoringVersion: row.SCORING_VERSION,
    answers: JSON.parse(row.ANSWERS_PROTECTED),
    score: row.SCORE === null ? null : Number(row.SCORE),
    riskBand: row.RISK_BAND,
    completedAt: row.COMPLETED_AT,
    validUntil: row.VALID_UNTIL,
    supersedesAssessmentId: row.SUPERSEDES_ASSESSMENT_ID === null ? null : toId(row.SUPERSEDES_ASSESSMENT_ID),
  };
}

// Newest first; the id breaks ties between results with the same time.
const NEWEST_FIRST = 'ORDER BY completed_at DESC, assessment_id DESC';

const APPLICATION_SELECT = `
  SELECT a.application_id, a.application_number, a.application_mode, a.status,
         ${tsText('a.submitted_at')} AS submitted_at, ${tsText('a.decision_at')} AS decision_at, a.decision_reason,
         a.account_id, ${tsText('a.created_at')} AS created_at,
         r.assessment_id, r.risk_band, r.questionnaire_version
    FROM bns_account_application a
    LEFT JOIN bns_risk_assessment r ON r.application_id = a.application_id`;

function mapApplication(row) {
  return {
    applicationId: toId(row.APPLICATION_ID),
    applicationNumber: row.APPLICATION_NUMBER,
    mode: row.APPLICATION_MODE,
    status: row.STATUS,
    submittedAt: row.SUBMITTED_AT,
    decisionAt: row.DECISION_AT,
    decisionReason: row.DECISION_REASON,
    accountId: row.ACCOUNT_ID === null ? null : toId(row.ACCOUNT_ID),
    createdAt: row.CREATED_AT,
    riskAssessment:
      row.ASSESSMENT_ID === null
        ? null
        : { assessmentId: toId(row.ASSESSMENT_ID), riskBand: row.RISK_BAND, questionnaireVersion: row.QUESTIONNAIRE_VERSION },
  };
}

export const onboardingRepository = {
  /** The user's newest assessment, or null. */
  async findLatestAssessment(connection, userId) {
    const result = await connection.execute(`${ASSESSMENT_SELECT} WHERE user_id = :userId ${NEWEST_FIRST} FETCH FIRST 1 ROWS ONLY`, { userId });
    return result.rows[0] ? mapAssessment(result.rows[0]) : null;
  },

  /** The user's assessments, newest first (at most 50). */
  async listAssessments(connection, userId) {
    const result = await connection.execute(`${ASSESSMENT_SELECT} WHERE user_id = :userId ${NEWEST_FIRST} FETCH FIRST 50 ROWS ONLY`, { userId });
    return result.rows.map(mapAssessment);
  },

  /** Stores a scored result and returns its id. */
  async insertAssessment(connection, { userId, questionnaireVersion, scoringVersion, answers, score, riskBand, completedAt, validUntil, supersedesAssessmentId }) {
    const result = await connection.execute(
      `INSERT INTO bns_risk_assessment (user_id, questionnaire_version, scoring_version, answers_protected, score, risk_band,
                                        completed_at, valid_until, supersedes_assessment_id)
       VALUES (:userId, :questionnaireVersion, :scoringVersion, :answers, :score, :riskBand,
               ${tsParam('completedAt')}, ${tsParam('validUntil')}, :supersedesAssessmentId)
       RETURNING assessment_id INTO :id`,
      {
        userId,
        questionnaireVersion,
        scoringVersion,
        answers: JSON.stringify(answers),
        score,
        riskBand,
        completedAt,
        validUntil,
        supersedesAssessmentId,
        id: returningId(),
      },
    );
    return toId(result.outBinds.id[0]);
  },

  /** Records which application an assessment was used for (only the first time). */
  async linkAssessment(connection, { assessmentId, applicationId }) {
    await connection.execute(
      'UPDATE bns_risk_assessment SET application_id = :applicationId WHERE assessment_id = :assessmentId AND application_id IS NULL',
      { assessmentId, applicationId },
    );
  },

  /** Stores an application that is already decided (status APPROVED with its account). */
  async insertApplication(connection, { userId, applicationNumber, status, submittedAt, decisionAt, decisionReason, accountId }) {
    const result = await connection.execute(
      `INSERT INTO bns_account_application (user_id, application_mode, application_number, status, submitted_at, decision_at,
                                            decision_reason, account_id, created_at)
       VALUES (:userId, 'DEMO', :applicationNumber, :status, ${tsParam('submittedAt')}, ${tsParam('decisionAt')},
               :decisionReason, :accountId, ${tsParam('submittedAt')})
       RETURNING application_id INTO :id`,
      { userId, applicationNumber, status, submittedAt, decisionAt, decisionReason, accountId, id: returningId() },
    );
    return toId(result.outBinds.id[0]);
  },

  /**
   * Appends events to an application's history, numbered after the ones it already has.
   * @param {{ eventType: string, actorType: string, actorUserId: number|null, occurredAt: string, reason?: string|null }[]} events
   */
  async addEvents(connection, applicationId, events) {
    const next = await connection.execute(
      'SELECT NVL(MAX(sequence_no), 0) + 1 AS next_no FROM bns_application_event WHERE application_id = :applicationId',
      { applicationId },
    );
    let sequenceNo = toCount(next.rows[0].NEXT_NO);
    for (const event of events) {
      await connection.execute(
        `INSERT INTO bns_application_event (application_id, sequence_no, event_type, actor_user_id, actor_type, occurred_at, reason)
         VALUES (:applicationId, :sequenceNo, :eventType, :actorUserId, :actorType, ${tsParam('occurredAt')}, :reason)`,
        {
          applicationId,
          sequenceNo: sequenceNo++,
          eventType: event.eventType,
          actorUserId: event.actorUserId,
          actorType: event.actorType,
          occurredAt: event.occurredAt,
          reason: event.reason ?? null,
        },
      );
    }
  },

  /** The user's applications, newest first (at most 50). */
  async listApplications(connection, userId) {
    const result = await connection.execute(
      `${APPLICATION_SELECT} WHERE a.user_id = :userId ORDER BY a.created_at DESC, a.application_id DESC FETCH FIRST 50 ROWS ONLY`,
      { userId },
    );
    return result.rows.map(mapApplication);
  },

  /** One of the user's applications, or null (also for another user's id). */
  async findApplication(connection, { userId, applicationId }) {
    const result = await connection.execute(`${APPLICATION_SELECT} WHERE a.application_id = :applicationId AND a.user_id = :userId`, {
      applicationId,
      userId,
    });
    return result.rows[0] ? mapApplication(result.rows[0]) : null;
  },

  /** An application's history in order. The acting staff or system user is not shown to customers. */
  async listEvents(connection, applicationId) {
    const result = await connection.execute(
      `SELECT sequence_no, event_type, actor_type, ${tsText('occurred_at')} AS occurred_at, reason
         FROM bns_application_event WHERE application_id = :applicationId ORDER BY sequence_no`,
      { applicationId },
    );
    return result.rows.map((row) => ({
      sequenceNo: toCount(row.SEQUENCE_NO),
      eventType: row.EVENT_TYPE,
      actorType: row.ACTOR_TYPE,
      occurredAt: row.OCCURRED_AT,
      reason: row.REASON,
    }));
  },
};
