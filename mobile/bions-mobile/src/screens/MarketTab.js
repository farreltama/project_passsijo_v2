import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Skeleton from '../components/atoms/Skeleton';
import ChipGroup from '../components/molecules/ChipGroup';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import FilterField from '../components/molecules/FilterField';
import InlineError from '../components/molecules/InlineError';
import Pager from '../components/molecules/Pager';
import SectionHeader from '../components/molecules/SectionHeader';
import StaleNotice from '../components/molecules/StaleNotice';
import StockRow from '../components/molecules/StockRow';
import Toast from '../components/molecules/Toast';
import { useWatchlist } from '../hooks/useHomeData';
import { INSTRUMENT_PAGE_SIZE, useInstrumentPage } from '../hooks/useInvestData';
import { useWatchlistEditor } from '../hooks/useWatchlistToggle';
import { colors, space } from '../theme';
import { texts } from '../utils/texts';

const LISTS = [
  { key: 'all', label: texts.marketAll },
  { key: 'watchlist', label: texts.marketWatchlist },
];

/**
 * Bagian Pasar di tab Investasi (frame I1 Semua saham, I2 Pantauan saya, S3 gagal, S10 kosong).
 * Data: GET /instruments per halaman + /quote per baris, GET /watchlists. Tanpa persen harian (§13.5)
 * dan tanpa kartu indeks (keputusan "ikut guide"). Saringan kode hanya di halaman yang dimuat.
 *
 * @param {object} props
 * @param {any} props.navigation
 * @param {'all'|'watchlist'} props.list
 * @param {number} props.page
 * @param {(params: object) => void} props.onChangeParams
 * @param {number} props.reloadKey
 * @returns {JSX.Element}
 */
export default function MarketTab({ navigation, list, page, onChangeParams, reloadKey }) {
  const [pullTick, setPullTick] = useState(0);
  const [filter, setFilter] = useState('');
  const isWatchlist = list === 'watchlist';

  const instruments = useInstrumentPage(page, reloadKey + pullTick, !isWatchlist);
  const watchlist = useWatchlist(reloadKey + pullTick);
  const editor = useWatchlistEditor(watchlist);

  const query = isWatchlist ? watchlist : instruments;
  const source = isWatchlist ? (watchlist.data?.items ?? []) : (instruments.data?.items ?? []);
  const needle = filter.trim().toUpperCase();
  const rows = needle ? source.filter((item) => item.symbol.toUpperCase().includes(needle)) : source;
  // Pantauan boleh null (pengguna belum punya daftar), jadi "sudah dimuat" dilihat dari updatedAt.
  const hasData = query.updatedAt != null;

  const openStock = (item) =>
    navigation.navigate('StockDetail', { instrumentId: item.instrumentId, symbol: item.symbol });

  const header = (
    <View style={styles.header}>
      <ChipGroup
        label={texts.marketListLabel}
        items={LISTS}
        value={list}
        onChange={(key) => onChangeParams({ list: key })}
      />
      <FilterField
        value={filter}
        onChangeText={setFilter}
        placeholder={texts.filterPlaceholder}
        label={texts.filterLabel}
      />
      {editor.message ? <Toast message={editor.message} onHide={editor.clearMessage} /> : null}
      {hasData && query.error ? (
        <StaleNotice updatedAt={query.updatedAt} error={query.error} onRetry={query.refetch} />
      ) : null}
    </View>
  );
  // Frame I2: nama daftar dan jumlah saham di atas baris Pantauan. Pilihan daftar/Kelola belum ada (§10 C2).
  const listHeader = (
    <View>
      {header}
      {isWatchlist && watchlist.data ? (
        <>
          <SectionHeader title={watchlist.data.name} meta={texts.watchlistStockCount(watchlist.data.items.length)} />
          <Divider />
        </>
      ) : null}
    </View>
  );

  let empty;
  if (!hasData && query.error) {
    empty = (
      <View style={styles.padded}>
        <InlineError
          title={isWatchlist ? texts.watchlistErrorTitle : texts.marketErrorTitle}
          error={query.error}
          onRetry={query.refetch}
        />
      </View>
    );
  } else if (!hasData) {
    empty = (
      <View accessibilityState={{ busy: true }}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={styles.skeletonRow}>
            <Skeleton width={72} height={16} />
            <Skeleton width={160} height={14} />
          </View>
        ))}
      </View>
    );
  } else if (needle) {
    empty = (
      <EmptyState
        icon="magnifying-glass"
        title={texts.filterEmptyTitle(filter.trim())}
        body={texts.filterEmptyBody}
        actionLabel={texts.clearFilter}
        onAction={() => setFilter('')}
      />
    );
  } else if (isWatchlist) {
    empty = (
      <EmptyState
        icon="star"
        title={texts.watchlistEmptyTitle}
        body={texts.watchlistEmptyBody}
        actionLabel={texts.seeAllStocks}
        onAction={() => onChangeParams({ list: 'all' })}
      />
    );
  } else {
    empty = <EmptyState icon="chart-line-up" title={texts.marketEmptyTitle} body={texts.marketEmptyBody} />;
  }

  const footer = (
    <View>
      {!isWatchlist && instruments.data ? (
        <Pager
          page={instruments.data.page}
          pageSize={instruments.data.pageSize ?? INSTRUMENT_PAGE_SIZE}
          total={instruments.data.total}
          onChange={(next) => onChangeParams({ marketPage: next })}
        />
      ) : null}
      <View style={styles.note}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.syntheticNote}
        </AppText>
        {!isWatchlist ? (
          <AppText variant="caption" color={colors.textSubtle}>
            {texts.filterNote}
          </AppText>
        ) : null}
      </View>
    </View>
  );

  return (
    <FlatList
      data={hasData ? rows : []}
      keyExtractor={(item) => String(item.instrumentId)}
      renderItem={({ item }) => (
        <StockRow
          item={item}
          onPress={openStock}
          watch={{
            isSaved: editor.isSaved(item.instrumentId),
            isBusy: editor.busyId === item.instrumentId,
            onToggle: () => editor.toggle(item.instrumentId),
          }}
        />
      )}
      ItemSeparatorComponent={Divider}
      ListHeaderComponent={listHeader}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={pullTick > 0 && query.isLoading}
          onRefresh={() => setPullTick((tick) => tick + 1)}
          tintColor={colors.tealDark}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  header: {
    gap: space.s12,
    paddingTop: space.s16,
    paddingBottom: space.s8,
    paddingHorizontal: space.s20,
  },
  padded: {
    padding: space.s20,
  },
  skeletonRow: {
    minHeight: 68,
    justifyContent: 'center',
    gap: space.s8,
    paddingHorizontal: space.s20,
  },
  note: {
    gap: space.s4,
    paddingTop: space.s8,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
