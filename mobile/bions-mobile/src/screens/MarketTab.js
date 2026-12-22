import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import Skeleton from '../components/atoms/Skeleton';
import ChipGroup from '../components/molecules/ChipGroup';
import EmptyState from '../components/molecules/EmptyState';
import FilterField from '../components/molecules/FilterField';
import InfoNote from '../components/molecules/InfoNote';
import InlineError from '../components/molecules/InlineError';
import { ListBoxBottom, ListBoxLine, ListBoxRow, ListBoxTop } from '../components/molecules/ListBox';
import MarketSessionBoard from '../components/molecules/MarketSessionBoard';
import Pager from '../components/molecules/Pager';
import StaleNotice from '../components/molecules/StaleNotice';
import StockRow from '../components/molecules/StockRow';
import Toast from '../components/molecules/Toast';
import { useWatchlist } from '../hooks/useHomeData';
import { INSTRUMENT_PAGE_SIZE, useInstrumentPage, useLatestDays } from '../hooks/useInvestData';
import { useTodaySession } from '../hooks/useStockData';
import { useWatchlistEditor } from '../hooks/useWatchlistToggle';
import { colors, space } from '../theme';
import { cleanSearch, dayChange, isPriceDelayed, matchesSearch, quoteDate } from '../utils/market';
import { texts } from '../utils/texts';

/** Jeda setelah ketikan terakhir sebelum mencari di server. */
const SEARCH_DELAY_MS = 350;

const LISTS = [
  { key: 'all', label: texts.marketAll },
  { key: 'watchlist', label: texts.marketWatchlist },
];

/**
 * Bagian Pasar di tab Investasi (frame I1 Semua saham, I2 Pantauan saya, S3 gagal, S10 kosong).
 * Data: GET /instruments per halaman + /quote per baris, GET /watchlists, GET /market/sessions/today.
 * Persen harian (keputusan pemilik 22 Des 2026) dari hari bursa terakhir. Tanpa kartu indeks.
 * "Semua saham" dicari di server; Pantauan sudah dimuat seluruhnya, jadi disaring di app.
 * Tampilan: papan sesi, chip dengan jumlah, baris saham dalam satu wadah putih, catatan berikon.
 *
 * @param {object} props
 * @param {any} props.navigation
 * @param {'all'|'watchlist'} props.list
 * @param {number} props.page
 * @param {string} props.search Kata cari yang sudah dikirim ke server.
 * @param {(params: object) => void} props.onChangeParams
 * @param {number} props.reloadKey
 * @returns {JSX.Element}
 */
export default function MarketTab({ navigation, list, page, search, onChangeParams, reloadKey }) {
  const [pullTick, setPullTick] = useState(0);
  const [filter, setFilter] = useState(search);
  const isWatchlist = list === 'watchlist';
  const term = filter.trim();
  /** Kata cari yang menghasilkan baris sekarang; di "Semua saham" itu yang sudah dijawab server. */
  const shownTerm = isWatchlist ? term : search;

  useEffect(() => {
    if (term === search) return undefined;
    const timer = setTimeout(() => onChangeParams({ search: term, marketPage: 1 }), term ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [term, search, onChangeParams]);

  const instruments = useInstrumentPage(page, search, reloadKey + pullTick, !isWatchlist);
  const watchlist = useWatchlist(reloadKey + pullTick);
  const editor = useWatchlistEditor(watchlist);
  const session = useTodaySession();

  const query = isWatchlist ? watchlist : instruments;
  const source = isWatchlist ? (watchlist.data?.items ?? []) : (instruments.data?.items ?? []);
  const rows = isWatchlist && term ? source.filter((item) => matchesSearch(item, term)) : source;
  // Pantauan boleh null (pengguna belum punya daftar), jadi "sudah dimuat" dilihat dari updatedAt.
  // Hasil pencarian sebelumnya tidak ditampilkan sebagai hasil kata yang baru.
  const hasData = isWatchlist ? watchlist.updatedAt != null : instruments.data?.search === search;
  // Bar hanya untuk saham yang `latestDay`-nya bukan hari harga terakhir: semua di Pantauan, dan di daftar
  // hanya sebelum harga pertama hari ini.
  const hasLatestDay = (item) => Boolean(item.latestDay) && item.latestDay.sessionDate === quoteDate(item.quote);
  const latestDays = useLatestDays(
    source.filter((item) => item.quote && !hasLatestDay(item)).map((item) => item.instrumentId),
    reloadKey + pullTick,
  );
  const changeOf = (item) =>
    dayChange(item.quote, hasLatestDay(item) ? item.latestDay : latestDays.data?.[item.instrumentId], session.data);
  const chips = [
    // Dengan kata cari, `total` hanya jumlah yang cocok.
    { key: 'all', label: LISTS[0].label, count: instruments.data?.search === '' ? instruments.data.total : null },
    { key: 'watchlist', label: LISTS[1].label, count: watchlist.data?.items.length },
  ].map((item) => ({
    key: item.key,
    label: item.count != null ? texts.filterWithCount(item.label, item.count) : item.label,
  }));
  const showBox = hasData && rows.length > 0;

  const openStock = (item) =>
    navigation.navigate('StockDetail', { instrumentId: item.instrumentId, symbol: item.symbol });

  const header = (
    <View style={styles.header}>
      <MarketSessionBoard session={session} />
      <ChipGroup
        label={texts.marketListLabel}
        items={chips}
        value={list}
        onChange={(key) => onChangeParams({ list: key })}
      />
      <FilterField
        value={filter}
        onChangeText={(text) => setFilter(cleanSearch(text))}
        placeholder={texts.filterPlaceholder}
        label={texts.filterLabel}
      />
      {editor.message ? <Toast message={editor.message} onHide={editor.clearMessage} /> : null}
      {hasData && query.error ? (
        <StaleNotice updatedAt={query.updatedAt} error={query.error} onRetry={query.refetch} />
      ) : null}
    </View>
  );
  // Frame I2: nama daftar dan jumlah saham jadi kepala wadah Pantauan. Pilihan daftar/Kelola belum ada (§10 C2).
  const listHeader = (
    <View>
      {header}
      {showBox ? (
        <ListBoxTop
          title={isWatchlist ? (watchlist.data?.name ?? null) : null}
          meta={isWatchlist && watchlist.data ? texts.watchlistStockCount(watchlist.data.items.length) : null}
        />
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
  } else if (shownTerm && (!isWatchlist || source.length > 0)) {
    empty = (
      <EmptyState
        icon="magnifying-glass"
        title={isWatchlist ? texts.filterEmptyWatchlist(shownTerm) : texts.filterEmptyTitle(shownTerm)}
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
      {showBox ? <ListBoxBottom /> : null}
      {!isWatchlist && hasData ? (
        <Pager
          page={instruments.data.page}
          pageSize={instruments.data.pageSize ?? INSTRUMENT_PAGE_SIZE}
          total={instruments.data.total}
          onChange={(next) => onChangeParams({ marketPage: next })}
        />
      ) : null}
      <View style={styles.note}>
        <InfoNote text={`${texts.syntheticNote} ${texts.marketChangeNote}`} />
      </View>
    </View>
  );

  return (
    <FlatList
      data={hasData ? rows : []}
      keyExtractor={(item) => String(item.instrumentId)}
      renderItem={({ item }) => (
        <ListBoxRow>
          <StockRow
            item={item}
            market
            change={changeOf(item)}
            isDelayed={isPriceDelayed(item.quote, session.data)}
            onPress={openStock}
            watch={{
              isSaved: editor.isSaved(item.instrumentId),
              isBusy: editor.busyId === item.instrumentId,
              onToggle: () => editor.toggle(item.instrumentId),
            }}
          />
        </ListBoxRow>
      )}
      ItemSeparatorComponent={ListBoxLine}
      style={styles.list}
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
  list: {
    backgroundColor: colors.canvas,
  },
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
    marginHorizontal: space.s20,
    marginBottom: 1,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    gap: space.s8,
    paddingHorizontal: space.s20,
  },
  note: {
    paddingTop: space.s8,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
