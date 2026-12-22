import { formatDateWib } from './datetime';
import { texts } from './texts';

/** Kategori kasus baru (POST /support/cases). AI tidak ditawarkan karena fitur AI tidak ada di app. */
export const SUPPORT_CATEGORIES = ['TRADING', 'FUNDING', 'ACCOUNT', 'TECHNICAL', 'COMMUNITY', 'OTHER'];

/** Batas isian sesuai OpenAPI. */
export const SUBJECT_MIN = 5;
export const SUBJECT_MAX = 400;
export const MESSAGE_MAX = 4000;

/**
 * Status kasus untuk pelanggan (frame A8). Tanpa penanda "sudah dibaca" di API, jadi kasus yang sudah dibalas
 * diberi label "Dibalas" (bukan "Perlu dibaca").
 * @param {import('../services/supportService').SupportCase} item
 * @returns {{ label: string, tone: 'process'|'neutral'|'waiting', icon: string, line: string, open: boolean }}
 */
export function supportStatus(item) {
  if (item.status === 'RESOLVED' || item.status === 'CLOSED') {
    return {
      label: texts.supportDone,
      tone: 'neutral',
      icon: 'minus-circle',
      line: texts.supportClosedOn(formatDateWib(item.resolvedAt ?? item.openedAt)),
      open: false,
    };
  }
  if (item.firstRespondedAt) {
    return {
      label: texts.supportAnswered,
      tone: 'process',
      icon: 'chat-circle',
      line: texts.supportAnsweredOn(formatDateWib(item.firstRespondedAt)),
      open: true,
    };
  }
  return {
    label: texts.supportWaiting,
    tone: 'waiting',
    icon: 'hourglass-medium',
    line: texts.supportOpenedOn(formatDateWib(item.openedAt)),
    open: true,
  };
}

/**
 * @param {{ subject: string, category: string|null, message: string }} input
 * @returns {{ subject?: string, category?: string, message?: string }}
 */
export function checkNewCase({ subject, category, message }) {
  const issues = {};
  const subjectLength = Array.from(subject.trim()).length;
  if (subjectLength < SUBJECT_MIN) issues.subject = texts.supportSubjectShort(SUBJECT_MIN);
  else if (subjectLength > SUBJECT_MAX) issues.subject = texts.composeBodyTooLong(SUBJECT_MAX);
  if (!category) issues.category = texts.supportCategoryRequired;
  const messageLength = Array.from(message.trim()).length;
  if (messageLength === 0) issues.message = texts.composeBodyRequired;
  else if (messageLength > MESSAGE_MAX) issues.message = texts.composeBodyTooLong(MESSAGE_MAX);
  return issues;
}
