import { MoneyText, Timestamp } from '../../components/index.js';
import { cx } from '../../utils/cx.js';
import { MarketLink } from './MarketLink.jsx';
import { Missing } from './Missing.jsx';
import { MARKET_MESSAGES } from './messages.js';
import { useT } from '../../i18n/index.js';

/**
 * The "Pantauan" strip under the simulation banner (FigCraft "Pasar", "Beranda", "Kelola pantauan": a label, the watched instruments each with its last price and change, and
 * "Kelola pantauan" at the right). It is static: nothing scrolls by itself, nothing moves, so there is no motion to stop. It draws the state of the one read it is given:
 *
 *   loading   "Memuat pantauan…" (the strip keeps its height)
 *   error     a safe sentence and one "Coba lagi" (the server's own text is never shown)
 *   empty     "Belum ada saham di pantauan." (nothing is invented to fill it)
 *   ready     each instrument as a link to ITS detail, with the price of ITS OWN quote and "Data lama" when that quote is stale
 *
 * The change is "—" with "Perubahan belum tersedia" for a screen reader: an item of the watchlist has no previous close, and a change is never taken from anywhere else (the
 * rules of utils/priceChange.js and features/market/sessionReference.js). The list is `relative` on purpose: the screen-reader-only texts inside are absolutely positioned, and a
 * scroll container that is not positioned does not clip them (they widened the whole page at 768, 390 and 320 px). It never writes: "Kelola pantauan" only goes to the page of that name.
 *
 * @param {object} props
 * @param {{ status: 'loading' | 'error' | 'empty' | 'ready', data: null | { items: { id: number, symbol: string, name: string, last: string | null, observedAt: string | null, stale: boolean, suspended: string | null }[], more: number },
 *   error?: any, retry?: () => void, retrying?: boolean }} props.section
 * @param {string} props.frameClass the width and padding of the page frame (the layout's)
 */
export function PantauanStrip({ section, frameClass }) {
  const t = useT(MARKET_MESSAGES);
  const stateClass = 'flex min-h-11 min-w-0 flex-1 items-center text-ink-3';
  return (
    <section aria-label={t('pantauan.title')} className="border-b border-line bg-panel">
      <div className={cx(frameClass, 'flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-label')}>
        <span className="text-ink">{t('pantauan.title')}</span>

        {section.status === 'loading' ? <p role="status" className={stateClass}>{t('pantauan.loading')}</p> : null}
        {section.status === 'error' ? (
          <div className={cx(stateClass, 'flex-wrap gap-x-3')}>
            <span role="status">{t('pantauan.error')}</span>
            <button type="button" onClick={section.retry} disabled={section.retrying === true} className="mo-ulink focus-ring inline-flex min-h-11 items-center rounded-sm font-bold text-ink underline disabled:cursor-wait disabled:text-ink-3">
              {t('retry')}
            </button>
          </div>
        ) : null}
        {section.status === 'empty' ? <p className={stateClass}>{t('pantauan.empty')}</p> : null}
        {section.status === 'ready' ? (
          <ul aria-label={t('pantauan.list')} className="relative flex min-w-0 basis-full items-center overflow-x-auto md:flex-1 md:basis-0">
            {section.data.items.map((item) => (
              <li key={item.id} className="shrink-0 border-l border-line first:border-l-0 md:first:border-l">
                <MarketLink to={`/app/market/${item.id}`} className="mo-tint focus-ring flex min-h-11 items-center gap-2 whitespace-nowrap rounded-sm px-3 text-ink no-underline hover:bg-primary-soft">
                  <span>{item.symbol}</span>
                  <span className="text-ink-2">{item.last === null ? <Missing /> : <MoneyText value={item.last} symbol={false} />}</span>
                  {item.observedAt && item.last !== null ? <span className="sr-only">{t('per')} <Timestamp value={item.observedAt} /></span> : null}
                  <span className="text-ink-3"><span aria-hidden="true">—</span><span className="sr-only">{t('change.none')}</span></span>
                  {item.stale ? <span className="text-caption text-warning">{t('stale')}</span> : null}
                  {item.suspended ? <span className="text-caption text-ink-2">{item.suspended}</span> : null}
                </MarketLink>
              </li>
            ))}
            {section.data.more > 0 ? <li className="shrink-0 border-l border-line px-3 text-ink-2">{t('pantauan.more', { count: section.data.more })}</li> : null}
          </ul>
        ) : null}

        <MarketLink to="/app/watchlists" className="mo-ulink focus-ring ml-auto inline-flex min-h-11 items-center rounded-sm font-bold text-ink underline">
          {t('pantauan.manage')}
        </MarketLink>
      </div>
    </section>
  );
}
