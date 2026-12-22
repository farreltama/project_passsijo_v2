import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatPriceTimeWib } from '../../utils/datetime';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import Skeleton from '../atoms/Skeleton';
import Divider from './Divider';
import EmptyState from './EmptyState';
import InlineError from './InlineError';
import SectionHeader from './SectionHeader';
import StaleNotice from './StaleNotice';
import StockRow from './StockRow';

/**
 * Bagian "Pantauan" di Beranda: memuat → galat → kosong → berhasil (+ basi).
 *
 * @param {object} props
 * @param {ReturnType<typeof import('../../hooks/useHomeData').useWatchlist>} props.query
 * @param {() => void} props.onSeeAll Ke daftar saham.
 * @param {(item: any) => void} props.onSelect Ke Detail saham.
 * @param {number} [props.limit] Jumlah baris maksimum; sisanya lewat "Lihat semua". Beranda memakai 5
 *   supaya bagian Order terbuka tetap terlihat tanpa gulir panjang.
 * @returns {JSX.Element}
 */
export default function WatchlistSection({ query, onSeeAll, onSelect, limit }) {
  const { data, error, isLoading, refetch, updatedAt } = query;
  const allItems = data?.items ?? [];
  const items = limit ? allItems.slice(0, limit) : allItems;
  const hiddenCount = allItems.length - items.length;

  let body;
  if (!data && isLoading) {
    body = <RowsSkeleton />;
  } else if (!data && error) {
    body = (
      <View style={styles.padded}>
        <InlineError title={texts.watchlistErrorTitle} error={error} onRetry={refetch} />
      </View>
    );
  } else if (items.length === 0) {
    body = (
      <EmptyState
        icon="star"
        title={texts.watchlistEmptyTitle}
        body={texts.watchlistEmptyBody}
        actionLabel={texts.seeAllStocks}
        onAction={onSeeAll}
      />
    );
  } else {
    body = (
      <>
        {items.map((item, index) => (
          <Fragment key={item.instrumentId}>
            {index > 0 ? <Divider /> : null}
            <StockRow item={item} onPress={onSelect} />
          </Fragment>
        ))}
        {/* Garis penutup daftar: catatan di bawahnya bukan baris saham. */}
        <Divider />
        {hiddenCount > 0 ? (
          <View style={styles.more}>
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.watchlistMore(hiddenCount)}
            </AppText>
          </View>
        ) : null}
        <PriceNote items={items} />
        {error ? (
          <View style={styles.padded}>
            <StaleNotice updatedAt={updatedAt} error={error} onRetry={refetch} />
          </View>
        ) : null}
      </>
    );
  }

  return (
    <View>
      <SectionHeader title={texts.watchlistTitle} linkLabel={texts.seeAll} onPressLink={onSeeAll} />
      {body}
    </View>
  );
}

/** "Harga sintetis per 14.05 WIB. Bukan harga bursa." dari harga terbaru; tanda basi dari server (isStale). */
function PriceNote({ items }) {
  const quotes = items.map((item) => item.quote).filter((quote) => quote?.observedAt);
  if (quotes.length === 0) return null;
  const newest = quotes.reduce((latest, quote) => (quote.observedAt > latest.observedAt ? quote : latest));
  const time = formatPriceTimeWib(newest.observedAt);
  const isStale = quotes.some((quote) => quote.isStale);
  // Kotak keterangan terpisah dari daftar (latar + ikon), kuning bila harga belum diperbarui.
  return (
    <View style={[styles.note, isStale && styles.noteStale]} accessibilityRole="text">
      <Icon
        name={isStale ? 'clock-counter-clockwise' : 'clock'}
        size={16}
        color={isStale ? colors.amber : colors.textSubtle}
      />
      <View style={styles.noteText}>
        <AppText variant="caption" color={isStale ? colors.amber : colors.textMuted}>
          {isStale ? texts.pricesNoteStale(time) : texts.pricesNote(time)}
        </AppText>
      </View>
    </View>
  );
}

function RowsSkeleton() {
  return (
    <View style={styles.skeleton} accessibilityState={{ busy: true }}>
      {[0, 1, 2, 3].map((row) => (
        <View key={row} style={styles.skeletonRow}>
          <View style={styles.skeletonText}>
            <Skeleton width={70} height={14} />
            <Skeleton width={120} height={12} />
          </View>
          <Skeleton width={70} height={14} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: space.s20,
  },
  /**
   * Catatan harga sebagai kotak keterangan, bukan teks lepas: berjarak 12 dari garis penutup daftar,
   * latar canvas, radius 12. Deviasi dari frame H1 (teks polos) atas permintaan pengguna, karena
   * teks polos terbaca menyatu dengan baris saham di atasnya.
   */
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s8,
    marginTop: space.s12,
    marginBottom: space.s16,
    marginHorizontal: space.s20,
    paddingVertical: space.s8,
    paddingHorizontal: space.s12,
    borderRadius: radius.r12,
    backgroundColor: colors.canvas,
  },
  noteStale: {
    backgroundColor: colors.amberTint,
  },
  noteText: {
    flex: 1,
  },
  more: {
    paddingTop: space.s8,
    paddingHorizontal: space.s20,
  },
  skeleton: {
    paddingHorizontal: space.s20,
  },
  /** Frame S1 "Baris memuat": tinggi 66, padding 16. */
  skeletonRow: {
    minHeight: 66,
    paddingVertical: space.s16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  skeletonText: {
    gap: space.s8,
  },
});
