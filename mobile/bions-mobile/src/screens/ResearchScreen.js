import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Skeleton from '../components/atoms/Skeleton';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import InlineError from '../components/molecules/InlineError';
import PageHeader from '../components/molecules/PageHeader';
import Pager from '../components/molecules/Pager';
import ResearchRow, { ResearchFeature } from '../components/molecules/ResearchRow';
import Screen from '../components/molecules/Screen';
import SectionHeader from '../components/molecules/SectionHeader';
import StaleNotice from '../components/molecules/StaleNotice';
import { useFocusReload } from '../hooks/useFocusReload';
import { useUnreadCount } from '../hooks/useHomeData';
import { RESEARCH_PAGE_SIZE, useResearchList } from '../hooks/useResearchData';
import { colors, space } from '../theme';
import { texts } from '../utils/texts';

/**
 * Tab Riset (frame L1): riset terbit terbaru dulu, berpaginasi. Di halaman 1, riset pertama tampil sebagai
 * "Riset utama" dan sisanya di bawah "Riset lainnya". Urutan state: memuat → error → kosong → isi (+ basi).
 *
 * Params tab: { page?: number }.
 *
 * @returns {JSX.Element}
 */
export default function ResearchScreen({ navigation, route }) {
  const page = route.params?.page ?? 1;
  const reloadKey = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const unread = useUnreadCount(reloadKey);
  const list = useResearchList(page, reloadKey + pullTick);
  const data = list.data;

  const open = (item) => navigation.navigate('ResearchDetail', { documentId: item.documentId, title: item.title });
  const featured = page === 1 && data?.data.length ? data.data[0] : null;
  const rows = data ? data.data.slice(featured ? 1 : 0) : [];

  const header = (
    <View>
      {data && list.error ? (
        <View style={styles.padded}>
          <StaleNotice updatedAt={list.updatedAt} error={list.error} onRetry={list.refetch} />
        </View>
      ) : null}
      {featured ? <ResearchFeature item={featured} onPress={open} /> : null}
      {featured && rows.length ? <SectionHeader title={texts.researchOthers} /> : null}
    </View>
  );

  let empty = null;
  if (!data && list.isLoading) {
    empty = (
      <View>
        {[0, 1, 2].map((row) => (
          <View key={row} style={styles.skeleton}>
            <Skeleton width="80%" height={20} />
            <Skeleton width="60%" height={14} />
          </View>
        ))}
      </View>
    );
  } else if (!data && list.error) {
    empty = (
      <View style={styles.padded}>
        <InlineError title={texts.researchErrorTitle} error={list.error} onRetry={list.refetch} />
      </View>
    );
  } else if (data && !featured) {
    empty = (
      <View style={styles.emptyState}>
        <EmptyState icon="book-open-text" title={texts.researchEmptyTitle} body={texts.researchEmptyBody} />
      </View>
    );
  }

  const footer = data ? (
    <View>
      <Pager
        page={data.page}
        pageSize={data.pageSize ?? RESEARCH_PAGE_SIZE}
        total={data.total}
        onChange={(next) => navigation.setParams({ page: next })}
      />
      <View style={styles.note}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.researchListNote}
        </AppText>
      </View>
    </View>
  ) : null;

  return (
    <Screen
      header={
        <PageHeader
          title={texts.researchTitle}
          unreadCount={unread.data ?? 0}
          onPressNotifications={() => navigation.navigate('Notifications')}
        />
      }
      noBottomInset
      scroll={false}
    >
      <FlatList
        data={rows}
        keyExtractor={(item) => String(item.documentId)}
        renderItem={({ item }) => <ResearchRow item={item} onPress={open} />}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={header}
        ListEmptyComponent={featured ? null : empty}
        ListFooterComponent={footer}
        refreshControl={
          <RefreshControl
            refreshing={pullTick > 0 && list.isLoading}
            onRefresh={() => setPullTick((tick) => tick + 1)}
            tintColor={colors.tealDark}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  padded: {
    padding: space.s20,
  },
  skeleton: {
    gap: space.s8,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  emptyState: {
    paddingTop: space.s32,
  },
  /** Frame L1: catatan di bawah daftar, padding 12/20. */
  note: {
    paddingTop: space.s12,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
