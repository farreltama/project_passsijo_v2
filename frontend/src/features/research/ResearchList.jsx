import { useRef } from 'react';
import { Button, EmptyState, ErrorState, LoadingState } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { RESEARCH_MESSAGES } from './messages.js';
import { ResearchCard } from './ResearchCard.jsx';
import { ResearchFilters } from './ResearchFilters.jsx';
import { ResearchPanel } from './ResearchPanel.jsx';


/**
 * The list "Riset terbaru" (FigCraft s25): the filters, ONE page of documents with the server's total, "Muat ulang daftar" and the paging. It draws the state of the read it is given and fetches nothing. The count is the server's `total` (never the
 * length of the page); the order is the server's (newest publication first). Nothing is sorted or searched here.
 *
 * @param {object} props
 * @param {object} props.list from useResearchList
 * @param {{ documentType: string | null, symbol: string | null, invalid: string[] }} props.filters
 */
export function ResearchList({ list, filters, onApplyFilters, onResetFilters, onPageChange }) {
  const titleRef = useRef(null);
  const t = useT(RESEARCH_MESSAGES);
  const data = list.data;
  const go = (next) => {
    onPageChange(next);
    titleRef.current?.focus();
  };

  return (
    <ResearchPanel labelledBy="riset-terbaru-title">
      <h2 id="riset-terbaru-title" ref={titleRef} tabIndex={-1} className="text-section font-bold text-ink">{t('list.title')}</h2>
      <p className="mt-1 text-label text-ink-2">{t('list.lead')}</p>
      <div className="mt-5"><ResearchFilters key={`${filters.documentType}|${filters.symbol}`} documentType={filters.documentType} symbol={filters.symbol} invalid={filters.invalid} onApply={onApplyFilters} onReset={onResetFilters} /></div>
      {list.status === 'ready' || list.status === 'empty' ? <div className="mt-4"><Button variant="secondary" onClick={list.retry} loading={list.retrying} loadingLabel={t('reloading')}>{t('list.reload')}</Button></div> : null}

      {list.status === 'loading' ? <LoadingState embedded label={t('loading')} shape="text" rows={4} className="mt-6 min-h-[200px]" /> : null}
      {list.status === 'error' ? <ErrorState embedded className="mt-6" title={t('loadError')} message={list.errorMessage} requestId={list.error?.requestId ?? null} onRetry={list.retry} retrying={list.retrying} /> : null}
      {list.status === 'empty' && list.reason !== 'range' ? <EmptyState embedded className="mt-6" title={t(`empty.${list.reason}.title`)} description={t(`empty.${list.reason}.text`)} action={list.reason === 'filtered' ? <Button variant="secondary" onClick={onResetFilters}>{t('list.resetFilters')}</Button> : null} /> : null}
      {list.status === 'empty' && list.reason === 'range' ? <EmptyState embedded className="mt-6" title={t('range.title')} description={t('range.text', { pages: data.pageCount })} action={<Button variant="secondary" onClick={() => go(1)}>{t('range.first')}</Button>} /> : null}

      {list.status === 'ready' ? (
        <>
          {list.stale ? <p role="status" className="mt-4 rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{t('stale')}</p> : null}
          <ul aria-label={t('list.label', { page: data.page, pages: data.pageCount })} className="mt-4 divide-y divide-line">
            {data.rows.map((item) => <ResearchCard key={item.id} item={item} />)}
          </ul>
        </>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p role="status" className="text-label text-ink-2">{list.status === 'ready' ? t('pages.status', { from: data.from, to: data.to, total: data.total, page: data.page, pages: data.pageCount }) : list.status === 'loading' ? t('pages.loading') : ''}</p>
        {list.status === 'ready' || list.status === 'empty' ? (
          <div className="flex flex-wrap gap-3" role="group" aria-label={t('pages.group')}>
            <Button variant="secondary" disabled={list.status !== 'ready' || data.page <= 1} onClick={() => go(data.page - 1)}>{t('pages.prev')}</Button>
            <Button variant="secondary" disabled={list.status !== 'ready' || data.page >= data.pageCount} onClick={() => go(data.page + 1)}>{t('pages.next')}</Button>
          </div>
        ) : null}
      </div>
    </ResearchPanel>
  );
}
