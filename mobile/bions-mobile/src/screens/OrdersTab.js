import { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Skeleton from '../components/atoms/Skeleton';
import ChipGroup from '../components/molecules/ChipGroup';
import EmptyState from '../components/molecules/EmptyState';
import InfoNote from '../components/molecules/InfoNote';
import InlineError from '../components/molecules/InlineError';
import OrderRow from '../components/molecules/OrderRow';
import OrdersOpenStrip from '../components/molecules/OrdersOpenStrip';
import Pager from '../components/molecules/Pager';
import StaleNotice from '../components/molecules/StaleNotice';
import { ORDER_PAGE_SIZE, useOrderList } from '../hooks/useInvestData';
import { useCash } from '../hooks/useOrderData';
import { useAccountStore } from '../store/useAccountStore';
import { usePrivacyStore } from '../store/usePrivacyStore';
import { colors, space } from '../theme';
import { formatDayHeading } from '../utils/datetime';
import { groupOrdersByDay, orderCounts } from '../utils/orders';
import { texts } from '../utils/texts';

const FILTERS = [
  { key: 'all', label: texts.filterAll },
  { key: 'open', label: texts.filterOpen },
  { key: 'done', label: texts.filterDone },
];

/**
 * Bagian Order di tab Investasi (frame I14 Daftar order, S9 Order kosong).
 * Data: GET /orders?accountId&paperRunId&group (run aktif, terbaru dulu, berpaginasi). Saringan Terbuka/Selesai
 * dan jumlahnya dari server, jadi berlaku untuk seluruh run, bukan hanya halaman yang dimuat.
 * Tanggal settle per order tidak ada di daftar; tampil di Detail order. Tampilan: chip saring dengan jumlah,
 * strip order terbuka (+ dana ditahan dari /cash), kartu order dikelompokkan per tanggal WIB.
 *
 * @param {object} props
 * @param {any} props.navigation
 * @param {'all'|'open'|'done'} props.filter
 * @param {number} props.page
 * @param {(params: object) => void} props.onChangeParams
 * @param {number} props.reloadKey
 * @returns {JSX.Element}
 */
export default function OrdersTab({ navigation, filter, page, onChangeParams, reloadKey }) {
  const accountStatus = useAccountStore((s) => s.status);
  const accountId = useAccountStore((s) => s.activeAccountId);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const runNumber = useAccountStore((s) => s.activeRunNumber);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);

  const [pullTick, setPullTick] = useState(0);
  const orders = useOrderList(accountId, paperRunId, filter, page, reloadKey + pullTick);
  const cash = useCash(accountId, reloadKey + pullTick);
  const isRevealed = usePrivacyStore((s) => s.isRevealed);

  // Data run lain tidak ditampilkan. Data saringan lain hanya dipakai untuk jumlah di chip.
  const loaded = orders.data?.paperRunId === paperRunId ? orders.data : null;
  const data = loaded?.filter === filter ? loaded : null;

  // Halaman ini sudah tidak ada (mis. order terbuka berkurang): kembali ke halaman 1.
  const isPastEnd = data != null && page > 1 && data.page === page && data.data.length === 0 && data.total > 0;
  useEffect(() => {
    if (isPastEnd) onChangeParams({ orderPage: 1 });
  }, [isPastEnd, onChangeParams]);

  if (accountStatus === 'error') {
    return (
      <View style={styles.padded}>
        <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
      </View>
    );
  }
  if (accountStatus === 'empty') {
    return <EmptyState icon="receipt" title={texts.tabOrders} body={texts.accountEmpty} />;
  }

  const rows = groupOrdersByDay(data?.data);
  const counts = orderCounts(loaded?.counts);
  const chips = FILTERS.map((item) => ({
    ...item,
    label: counts ? texts.filterWithCount(item.label, counts[item.key]) : item.label,
  }));
  const filterLabel = FILTERS.find((item) => item.key === filter)?.label ?? texts.filterAll;

  const header = (
    <View style={styles.header}>
      <ChipGroup
        label={texts.orderFilterLabel}
        items={chips}
        value={filter}
        onChange={(key) => onChangeParams({ filter: key, orderPage: 1 })}
      />
      {counts?.open > 0 && filter !== 'open' ? (
        <OrdersOpenStrip
          openCount={counts.open}
          held={isRevealed ? (cash.data?.reservedForBuyOrders ?? null) : null}
          onPress={() => onChangeParams({ filter: 'open', orderPage: 1 })}
        />
      ) : null}
      {data && orders.error ? (
        <StaleNotice updatedAt={orders.updatedAt} error={orders.error} onRetry={orders.refetch} />
      ) : null}
    </View>
  );

  let empty;
  if (!data && orders.error) {
    empty = (
      <View style={styles.padded}>
        <InlineError title={texts.ordersErrorTitle} error={orders.error} onRetry={orders.refetch} />
      </View>
    );
  } else if (!data) {
    empty = (
      <View accessibilityState={{ busy: true }}>
        {[0, 1, 2].map((index) => (
          <View key={index} style={[styles.inset, styles.skeletonCard]}>
            <Skeleton width={110} height={18} />
            <Skeleton width={200} height={14} />
            <Skeleton width={120} height={12} />
          </View>
        ))}
      </View>
    );
  } else if (filter === 'all' || counts?.all === 0) {
    empty = (
      <EmptyState
        icon="receipt"
        title={texts.ordersEmptyTitle}
        body={texts.ordersEmptyBody}
        actionLabel={texts.shortcutMarket}
        onAction={() => onChangeParams({ tab: 'market' })}
      />
    );
  } else {
    empty = (
      <EmptyState
        icon="receipt"
        title={texts.ordersFilterEmptyTitle(filterLabel)}
        body={texts.ordersFilterEmpty(filterLabel)}
      />
    );
  }

  const footer = data ? (
    <View>
      <Pager
        page={data.page}
        pageSize={data.pageSize ?? ORDER_PAGE_SIZE}
        total={data.total}
        onChange={(next) => onChangeParams({ orderPage: next })}
      />
      {paperRunId != null ? (
        <View style={styles.note}>
          <InfoNote text={texts.ordersNote(runNumber)} />
        </View>
      ) : null}
    </View>
  ) : null;

  return (
    <FlatList
      data={data ? rows : []}
      keyExtractor={(item) => item.key}
      style={styles.list}
      renderItem={({ item }) =>
        item.type === 'day' ? (
          <View style={styles.day} accessibilityRole="header">
            <AppText variant="label" color={colors.textMuted}>
              {formatDayHeading(item.day, texts.ordersToday) || texts.notAvailable}
            </AppText>
          </View>
        ) : (
          <View style={[styles.inset, styles.cardGap]}>
            <OrderRow
              order={item.order}
              onPress={(order) => navigation.navigate('OrderDetail', { orderId: order.orderId })}
            />
          </View>
        )
      }
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      refreshControl={
        <RefreshControl
          refreshing={pullTick > 0 && orders.isLoading}
          onRefresh={() => {
            loadAccount(); // run baru bisa dimulai dari web
            setPullTick((tick) => tick + 1);
          }}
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
    paddingTop: space.s12,
    paddingBottom: space.s4,
    paddingHorizontal: space.s20,
  },
  padded: {
    padding: space.s20,
  },
  inset: {
    paddingHorizontal: space.s20,
  },
  cardGap: {
    paddingBottom: space.s12,
  },
  day: {
    paddingTop: space.s12,
    paddingBottom: space.s8,
    paddingHorizontal: space.s24,
  },
  skeletonCard: {
    gap: space.s8,
    paddingVertical: space.s16,
  },
  note: {
    paddingTop: space.s8,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
