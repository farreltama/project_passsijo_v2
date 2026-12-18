import { StatusBadge, Timestamp } from '../../components/index.js';
import { formatOrderNumber, formatQuantity, remainingQuantity } from './orderFormat.js';
import { describeOrderStatus } from './orderStatus.js';
import { useLanguage, useT } from '../../i18n/index.js';
import { ORDERS_MESSAGES } from './messages.js';



/**
 * Identity of the order (FigCraft "Detail order"): "Beli DEMO-A" with its status, when it was sent and until when it holds, and the place of "Batalkan sisa". Cancelling is Batch 15: the
 * button is drawn, disabled and explained, and nothing is sent. When the server reports another status or more shares filled, the figures change at once and ONE mark beside the status fades (motion guide P05). It only appears for an order that may still be open; a finished order has none (as in the prototype).
 *
 * @param {{ order: object }} props see OrderDetailPage
 */
export function OrderHeaderCard({ order }) {
  const t = useT(ORDERS_MESSAGES);
  const language = useLanguage();
  const status = describeOrderStatus(order.status, language);
  const remaining = remainingQuantity(order.filledQuantity, order.quantity);
  const left = remaining === null ? null : formatQuantity(remaining, order.lotSize, language);
  const filled = order.filledQuantity > 0 ? formatQuantity(order.filledQuantity, order.lotSize, language) : null;
  const number = formatOrderNumber(order.id);
  const canCancel = status.open && remaining !== null && remaining > 0;

  return (
    <section aria-labelledby="order-identitas" className="min-w-0 rounded-card bg-panel p-5 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 id="order-identitas" className="text-page font-bold text-ink">{['BUY', 'SELL'].includes(order.side) ? t(`side.${order.side}`) : order.side} {order.symbol}</h2>
            <StatusBadge key={order.id} tone={status.tone} changeValue={`${order.status}:${order.filledQuantity}`} className="text-label">{status.label}</StatusBadge>
          </div>
          <p className="mt-2 text-label text-ink-2">
            {t('header.sent', { number })} {order.submittedAt ? <Timestamp value={order.submittedAt} /> : t('notAvailable')}.
            {order.expiresAt ? <> {t('header.validUntil')} <Timestamp value={order.expiresAt} />.</> : null}
          </p>
          {status.unsure && status.known ? <p role="note" className="mt-2 text-label text-warning">{t('header.unsure')}</p> : null}
          {!status.known ? <p role="note" className="mt-2 text-label text-ink-2">{t('header.unknown')}</p> : null}
        </div>
        {canCancel ? (
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <button type="button" disabled aria-describedby="batalkan-catatan" className="focus-ring inline-flex min-h-11 cursor-not-allowed items-center rounded-pill border border-line px-6 text-body font-bold text-ink-3">
              {t('header.cancelRest', { left })}
            </button>
            <p id="batalkan-catatan" className="text-label text-ink-2 sm:text-right">
              {t('header.cancelSoon')}{filled ? t('header.filledStays', { filled }) : ''}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
