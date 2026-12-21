/**
 * Pure rules of the customer Research screens (Batch 20b). No React, no network, no store. Every word comes from a field of the contract (utils/researchContract.js); nothing is made up: there is NO article text, summary or version note.
 * A document is shown as METADATA and a PDF (decisions D-R1, D-R2). Trading ideas are not shown (D-R3).
 */
import { translate } from '../../i18n/translate.js';
import { jakartaDay } from '../../utils/dates.js';
import { RESEARCH_MESSAGES } from './messages.js';

export const RESEARCH_PAGE_SIZE = 10;

/** The research types the filter offers, in this order; their words are type.<TYPE> of RESEARCH_MESSAGES. */
export const RESEARCH_TYPES = Object.freeze(['TRADING_IDEA', 'MARKET_BRIEF', 'COMPANY', 'SECTOR', 'DISCLOSURE', 'EDUCATION']);
const ACCESS = ['PUBLIC', 'ENTITLED', 'INTERNAL'];
const VERSION_STATUSES = ['PUBLISHED', 'SUPERSEDED'];
const AUTHOR_TYPES = ['INTERNAL_ANALYST', 'EXTERNAL_ANALYST', 'EDITORIAL'];
const AUTHOR_ROLES = ['LEAD', 'CO_AUTHOR', 'REVIEWER'];
/** The word of a known value, or of `fallback` (a key, or '' for none). */
const wordOf = (language, group, known, value, fallback) => (known.includes(value) ? translate(RESEARCH_MESSAGES, language, `${group}.${value}`) : fallback === '' ? '' : translate(RESEARCH_MESSAGES, language, fallback));

// The characters that can make text read differently from what it is (bidirectional overrides and isolates, invisible joiners). The server may keep what a publisher typed; this does not rely on it.
// eslint-disable-next-line no-control-regex
const UNSAFE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u00AD\u200B\u200C\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

/** Text of a document as it is DRAWN: without the characters above. Nothing is parsed as HTML, Markdown or a link. */
export const displayText = (text) => String(text).replace(UNSAFE, '');

/** "2 KB", "1,5 MB": the size the server says the PDF has. */
export function formatBytes(bytes) {
  if (!Number.isSafeInteger(bytes) || bytes < 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1).replace('.', ',') : Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1).replace('.', ',')} MB`;
}

/** "TR" for "Tim Riset BIONS": the first letters of the first two words of a name, for the round avatar (drawn from the server's publisher, nothing made up). */
export function initialsOf(name) {
  const letters = String(name).split(/\s+/).map((word) => [...word].find((ch) => /\p{L}|\p{N}/u.test(ch))).filter(Boolean);
  return letters.slice(0, 2).join('').toLocaleUpperCase('id-ID');
}

/** The Jakarta calendar day of an instant ("2026-12-08"), or null when the server's value is not an instant: a date is then simply not drawn. */
function dayOf(instant) {
  try {
    return jakartaDay(instant);
  } catch {
    return null;
  }
}

/**
 * The line under a title, where the design draws a summary. The contract has NO summary, so the line says what the server does give: the type, who may read it (when that is not everyone) and the stocks it names. Nothing is made up.
 */
function aboutOf(item, language) {
  const symbols = item.symbols.map(displayText);
  return [
    wordOf(language, 'type', RESEARCH_TYPES, item.documentType, 'type.other'),
    item.accessClass === 'PUBLIC' ? '' : wordOf(language, 'access', ACCESS, item.accessClass, ''),
    symbols.length > 0 ? translate(RESEARCH_MESSAGES, language, 'card.stocks', { list: symbols.join(', ') }) : '',
  ].filter((part) => part !== '').join(' · ');
}

function describeVersion(version, language) {
  return {
    versionNo: version.versionNo,
    status: version.status,
    statusLabel: wordOf(language, 'version', VERSION_STATUSES, version.status, 'version.other'),
    current: version.status === 'PUBLISHED',
    publishedAt: version.publishedAt,
    publishedDay: dayOf(version.publishedAt),
    reportingPeriod: version.reportingPeriod === null ? null : displayText(version.reportingPeriod),
    sha256: version.sha256,
    fileAvailable: version.file.available,
    fileSize: formatBytes(version.file.sizeBytes),
  };
}

/** @param {ReturnType<typeof import('../../utils/researchContract.js').normalizeResearchListItem>} item */
export function describeResearchItem(item, language = 'id') {
  const version = item.currentVersion === null ? null : describeVersion(item.currentVersion, language);
  return {
    id: item.documentId,
    title: displayText(item.title),
    publisher: displayText(item.publisher),
    typeLabel: wordOf(language, 'type', RESEARCH_TYPES, item.documentType, 'type.other'),
    accessClass: item.accessClass,
    accessLabel: wordOf(language, 'access', ACCESS, item.accessClass, ''),
    symbols: item.symbols.map(displayText),
    initials: initialsOf(displayText(item.publisher)),
    about: aboutOf(item, language),
    version,
  };
}

function describeAuthor(author, language) {
  return {
    id: author.authorId,
    name: displayText(author.displayName),
    organization: author.organization === null ? null : displayText(author.organization),
    typeLabel: wordOf(language, 'author', AUTHOR_TYPES, author.authorType, 'author.other'),
    roleLabel: wordOf(language, 'role', AUTHOR_ROLES, author.role, ''),
    conflictDisclosure: author.conflictDisclosure === null ? null : displayText(author.conflictDisclosure),
  };
}

/**
 * The document as the detail page draws it. `selected` is the version on screen: the one asked for (`?version=`) when the document has it, else the current one; `null` when the document has no published version.
 * @param {ReturnType<typeof import('../../utils/researchContract.js').normalizeResearchDocument>} document
 * @param {{ version: ReturnType<typeof import('../../utils/researchContract.js').normalizeResearchVersionDetail> | null }} selection
 */
export function describeResearchDocument(document, selection, language = 'id') {
  const versions = document.versions.map((version) => describeVersion(version, language));
  const selectedVersion = selection.version === null ? null : { ...describeVersion(selection.version, language), authors: selection.version.authors.map((author) => describeAuthor(author, language)) };
  return {
    id: document.documentId,
    title: displayText(document.title),
    publisher: displayText(document.publisher),
    typeLabel: wordOf(language, 'type', RESEARCH_TYPES, document.documentType, 'type.other'),
    accessLabel: wordOf(language, 'access', ACCESS, document.accessClass, ''),
    licenseReference: document.licenseReference === null ? null : displayText(document.licenseReference),
    symbols: document.symbols.map(displayText),
    versions,
    selected: selectedVersion,
  };
}

/** The words of a failed read. A 404 is "not found" and says nothing more (a document that does not exist and one this customer may not read look the same). */
export function describeResearchError(error, language = 'id') {
  const status = error?.status ?? null;
  const code = error?.code ?? '';
  const say = (key) => translate(RESEARCH_MESSAGES, language, `error.${key}`);
  if (code === 'INVALID_RESPONSE') return say('INVALID_RESPONSE');
  if (status === 403 || status === 429) return say(String(status));
  return say('failed');
}
export const isMissing = (error) => error?.status === 404;

/** What a failed PDF download says, as words. Raw server text is never shown. `reload`: the page should read the document again. */
export function describeResearchDownloadError(error, language = 'id') {
  const status = error?.status ?? null;
  const code = error?.code ?? '';
  const say = (key) => translate(RESEARCH_MESSAGES, language, `download.${key}`);
  if (status === 404) return { text: say('404'), reload: true };
  if (code === 'FILE_NOT_AVAILABLE' || status === 409) return { text: say('notReady'), reload: true };
  if (code === 'FILE_UNAVAILABLE' || status === 503) return { text: say('unavailable'), reload: false };
  if (code === 'INVALID_RESPONSE') return { text: say('INVALID_RESPONSE'), reload: false };
  if (code === 'DOWNLOAD_UNSUPPORTED' || code === 'DOWNLOAD_FAILED') return { text: say('save'), reload: false };
  if (code === 'REQUEST_TIMEOUT' || code === 'NETWORK_ERROR') return { text: say('network'), reload: false };
  if (status === 401 || status === 429) return { text: say(String(status)), reload: false };
  return { text: say('failed'), reload: false };
}
