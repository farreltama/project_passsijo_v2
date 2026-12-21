import { useT } from '../../i18n/index.js';
import { RESEARCH_MESSAGES } from './messages.js';

/**
 * The authors of the version on screen: name, who they are (type and role in words), organization and the conflict statement they gave. Plain text only. The list is the server's; none is added.
 * @param {{ authors: ReturnType<typeof import('./researchModel.js').describeResearchDocument>['selected']['authors'] }} props
 */
export function ResearchAuthors({ authors }) {
  const t = useT(RESEARCH_MESSAGES);
  if (authors.length === 0) return <p className="text-body text-ink-2">{t('authors.none')}</p>;
  return (
    <ul aria-label={t('authors.list')} className="flex flex-col gap-4">
      {authors.map((author) => (
        <li key={author.id} className="min-w-0">
          <p className="text-body font-bold text-ink [overflow-wrap:anywhere]">{author.name}</p>
          <p className="text-label text-ink-2 [overflow-wrap:anywhere]">{[author.roleLabel, author.typeLabel, author.organization].filter(Boolean).join(', ')}</p>
          {author.conflictDisclosure ? <p className="mt-1 text-caption text-ink-2 [overflow-wrap:anywhere]">{t('authors.interest', { text: author.conflictDisclosure })}</p> : null}
        </li>
      ))}
    </ul>
  );
}
