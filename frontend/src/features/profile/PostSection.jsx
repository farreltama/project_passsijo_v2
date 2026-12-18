import { useRef } from 'react';
import { Button, EmptyState, ErrorState, Icon, LoadingState, Reveal } from '../../components/index.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { cx } from '../../utils/cx.js';
import { POST_MESSAGES } from './postMessages.js';
import { describeReadError, formatCount } from './profileModel.js';

/**
 * One page of posts with its states and its pager: the posts of a profile, the feed, or the replies to a post. Fetches nothing.
 * Its heading stands in a coloured box (the CONNECT colour of the community), with how many posts there are; each post below is a card of its own.
 *
 * @param {object} props
 * @param {string} props.id of the heading
 * @param {string} props.title
 * @param {'postingan' | 'balasan'} [props.noun]
 * @param {{ status: 'loading' | 'error' | 'empty' | 'blocked' | 'ready', reason?: 'none' | 'range', error?: any, retry?: () => void, retrying?: boolean, stale?: boolean, loading?: boolean,
 *   data: null | { posts: object[], page: number, pageCount: number, total: number, from: number, to: number } }} props.section see usePostPage
 * @param {{ title: string, description?: string, action?: React.ReactNode }} props.empty what is said when there is nothing to show
 * @param {(post: object) => React.ReactNode} props.renderPost
 * @param {(page: number) => void} props.onPageChange
 * @param {React.ReactNode} [props.toolbar] between the heading and the list: what chooses the posts
 * @param {React.ReactNode} [props.children] below the list
 * @param {boolean} [props.plain] the feed: no white panel around it. The heading and the toolbar are one slim card, and each post is a card of its own on the page, as in a social feed.
 */
export function PostSection({ id, title, noun = 'postingan', section, empty, renderPost, onPageChange, toolbar, children, plain = false }) {
  const heading = useRef(null);
  const { data } = section;
  const go = (page) => {
    onPageChange(page);
    heading.current?.focus(); // the pressed button is about to be replaced by the loading state: keep the place
  };
  const t = useT(POST_MESSAGES);
  const language = useLanguage();
  const kind = noun === 'balasan' ? 'reply' : 'post';
  const count = noun === 'postingan' && section.status === 'ready' ? (
    <span className={cx('shrink-0 rounded-pill px-3 py-1 text-label font-bold tabular-nums text-ink', plain ? 'bg-pillar-connect' : 'bg-panel')}>
      {formatCount(data.total, language)}<span className="sr-only">{t('list.countWord')}</span>
    </span>
  ) : null;
  const icon = <Icon name={noun === 'balasan' ? 'chat-bubble' : 'forum'} size={22} />;
  return (
    <section aria-labelledby={id} className={plain ? 'min-w-0' : 'min-w-0 rounded-card bg-panel p-4 shadow-card sm:p-8'}>
      {plain ? (
        <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3 rounded-card bg-panel px-4 py-3 shadow-card sm:px-6">
          <div className="mr-auto flex min-w-0 items-center gap-3">
            <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-pillar-connect text-proposal">{icon}</span>
            <h2 id={id} ref={heading} tabIndex={-1} className="min-w-0 break-words text-sub font-bold text-ink outline-none">{title}</h2>
            {count}
          </div>
          {toolbar}
        </div>
      ) : (
        <>
          <div className="flex min-w-0 items-center gap-3 rounded-lg bg-pillar-connect px-4 py-3 sm:px-5">
            <span aria-hidden="true" className="inline-flex size-10 shrink-0 items-center justify-center rounded-md bg-panel text-proposal">{icon}</span>
            <h2 id={id} ref={heading} tabIndex={-1} className="min-w-0 flex-1 break-words text-section text-ink outline-none">{title}</h2>
            {count}
          </div>
          {toolbar}
        </>
      )}
      <Reveal status={section.status} className={plain && section.status !== 'ready' ? 'mt-4 flow-root rounded-card bg-panel px-4 pb-4 shadow-card sm:px-6 sm:pb-6' : undefined}>
        {section.status === 'loading' ? <LoadingState embedded label={t(`list.loading.${kind}`)} shape="text" rows={4} className="mt-4" /> : null}
        {section.status === 'error' ? (
          <ErrorState embedded className="mt-4" title={t(`list.error.${kind}`)} message={describeReadError(section.error, language)} requestId={section.error?.requestId ?? null} onRetry={section.retry} retrying={section.retrying} />
        ) : null}
        {section.status === 'blocked' || (section.status === 'empty' && section.reason === 'none') ? <EmptyState embedded className="mt-4" {...empty} /> : null}
        {section.status === 'empty' && section.reason === 'range' ? (
          <EmptyState embedded className="mt-4" title={t(`list.outOfRange.${kind}`)} description={t('list.lastPage', { count: data.pageCount })} action={<Button variant="secondary" onClick={() => go(1)}>{t('list.firstPage')}</Button>} />
        ) : null}
        {section.status === 'ready' ? (
          <>
            {section.stale ? <p role="status" className="mt-4 rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{t(`list.stale.${kind}`)}</p> : null}
            {section.loading ? <p role="status" className="sr-only">{t(`list.loading.${kind}`)}</p> : null}
            <div aria-busy={section.loading ? 'true' : undefined} className={cx('mo-list mt-4 flex flex-col', noun === 'balasan' ? 'gap-3' : 'gap-4', section.loading && 'mo-busy')}>{data.posts.map(renderPost)}</div>
          </>
        ) : null}
      </Reveal>
      {section.status === 'ready' && data.pageCount > 1 ? (
        <div className={cx('mt-6 flex flex-wrap items-center justify-between gap-4', plain && 'rounded-card bg-panel px-4 py-3 shadow-card sm:px-6')}>
          <p role="status" className="text-label text-ink-2">{t(`list.showing.${kind}`, { from: data.from, to: data.to, total: data.total, page: data.page, pages: data.pageCount })}</p>
          <div className="flex flex-wrap gap-3" role="group" aria-label={t(`list.pages.${kind}`)}>
            <Button variant="secondary" disabled={data.page <= 1} onClick={() => go(data.page - 1)}>{t('previous')}</Button>
            <Button variant="secondary" disabled={data.page >= data.pageCount} onClick={() => go(data.page + 1)}>{t('next')}</Button>
          </div>
        </div>
      ) : null}
      {children}
    </section>
  );
}
