import { Button } from '../../components/index.js';
import { useT } from '../../i18n/index.js';
import { MarketLink } from './MarketLink.jsx';
import { MARKET_MESSAGES } from './messages.js';

const STATIC_CLASS = 'focus-ring inline-flex min-h-11 cursor-not-allowed items-center rounded-pill border border-line px-5 text-body font-bold text-ink-3';

/**
 * The Pantauan button of Detail saham (Batch 17b), as presentation. It draws what the controller (features/watchlists/useWatchlistToggle) decided and calls only `onToggle`:
 *   no `watchlist` prop   the old disabled button (a screen or test without the controller); `watched` only chooses its words
 *   'unknown'             disabled "Pantauan": the lists are not read yet (or could not be), so there is no promise to make
 *   'add' / 'remove'      "Tambah ke pantauan" / "Hapus dari pantauan"; busy while a write runs (a second press is ignored by the controller anyway)
 *   'manage'              the instrument is on several lists: a link to the page where each list is its own card
 *
 * @param {object} props
 * @param {{ state: 'unknown' | 'add' | 'remove' | 'manage', busy: boolean, listName: string | null, onToggle?: () => void } | null} props.watchlist
 * @param {boolean | null} props.watched
 */
export function WatchlistAction({ watchlist, watched }) {
  const t = useT(MARKET_MESSAGES);
  if (watchlist === null || watchlist === undefined) {
    return (
      <button type="button" disabled title={t('detail.watchSoon')} className={STATIC_CLASS}>
        {t(watched === true ? 'detail.unwatch' : watched === false ? 'detail.watch' : 'pantauan.title')}
      </button>
    );
  }
  if (watchlist.state === 'unknown') {
    return <button type="button" disabled title={t('detail.watchUnread')} className={STATIC_CLASS}>{t('pantauan.title')}</button>;
  }
  if (watchlist.state === 'manage') {
    return <MarketLink to="/app/watchlists" className="focus-ring inline-flex min-h-11 items-center rounded-pill border border-ink-3 px-5 text-body font-bold text-ink no-underline hover:bg-bg">{t('detail.manage')}</MarketLink>;
  }
  const remove = watchlist.state === 'remove';
  return (
    <Button variant="secondary" onClick={watchlist.onToggle} loading={watchlist.busy} loadingLabel={t(remove ? 'detail.removing' : 'detail.adding')} title={remove ? t('detail.removeFrom', { list: watchlist.listName }) : undefined}>
      {t(remove ? 'detail.unwatch' : 'detail.watch')}
    </Button>
  );
}
