import { Timestamp } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { cx } from '../../utils/cx.js';
import { RESEARCH_MESSAGES } from './messages.js';
import { LINK_CLASS, ResearchLink } from './ResearchLink.jsx';

/** "Terbit 8 Des 2026, versi 2, periode Kuartal III 2026": the day (Asia/Jakarta), the number and the reporting period of the current version. */
export function VersionLine({ version }) {
  const t = useT(RESEARCH_MESSAGES);
  if (!version) return t('card.unpublished');
  return (
    <>
      {version.publishedDay ? <>{t('card.published')} <Timestamp kind="date" value={version.publishedDay} className="text-ink-2" /></> : t('card.published')}
      {t('card.version', { no: version.versionNo })}
      {version.reportingPeriod ? t('card.period', { period: version.reportingPeriod }) : ''}
    </>
  );
}

/**
 * ONE document of "Riset lainnya" (FigCraft s25): the title, the line where the design has a summary (`about`, from the model: the contract has none), the publisher with the day and version, whether its PDF can be downloaded, and "Baca riset". Nothing is made up. A title or a
 * name may be long: it wraps. It fetches nothing; the destination is built from the id only.
 *
 * @param {{ item: ReturnType<typeof import('./researchModel.js').describeResearchItem> }} props
 */
export function ResearchCard({ item }) {
  const version = item.version;
  const t = useT(RESEARCH_MESSAGES);
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <article aria-label={item.title} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="min-w-0 flex-1">
          <h3 className="text-post text-ink [overflow-wrap:anywhere]">{item.title}</h3>
          <p className="mt-1 text-label text-ink-2 [overflow-wrap:anywhere]">{item.about}</p>
          <p className="mt-1 text-caption text-ink-2 [overflow-wrap:anywhere]">
            {item.publisher}
            {version?.publishedDay ? <>, <Timestamp kind="date" value={version.publishedDay} className="text-ink-2" /></> : null}
            {version ? t('card.version', { no: version.versionNo }) : t('card.noVersion')}
            {version?.reportingPeriod ? t('card.period', { period: version.reportingPeriod }) : ''}
            {version ? ` · ${version.fileAvailable ? t('card.pdf') : t('card.noPdf')}` : ''}
          </p>
        </div>
        <ResearchLink to={`/app/research/${item.id}`} aria-label={t('card.read', { title: item.title })} className={cx(LINK_CLASS, 'shrink-0 self-start sm:self-center')}>
          {t('card.open')}
        </ResearchLink>
      </article>
    </li>
  );
}
