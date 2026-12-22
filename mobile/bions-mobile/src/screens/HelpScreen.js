import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Skeleton from '../components/atoms/Skeleton';
import AppHeader from '../components/molecules/AppHeader';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import InlineError from '../components/molecules/InlineError';
import Pager from '../components/molecules/Pager';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import SupportCaseRow from '../components/molecules/SupportCaseRow';
import Toast from '../components/molecules/Toast';
import { SUPPORT_PAGE_SIZE, useSupportCases } from '../hooks/useAccountData';
import { useFocusReload } from '../hooks/useFocusReload';
import { colors, space } from '../theme';
import { texts } from '../utils/texts';

/**
 * Bantuan (frame A8): "Buka kasus baru", lalu "Kasus Anda" terbaru dulu. Hanya kasus milik pelanggan ini.
 * Params: { page?, toast? }.
 *
 * @returns {JSX.Element}
 */
export default function HelpScreen({ navigation, route }) {
  const page = route.params?.page ?? 1;
  const toast = route.params?.toast ?? null;
  const focusTick = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const cases = useSupportCases(page, focusTick + pullTick);
  const data = cases.data;

  const listHeader = (
    <View style={styles.top}>
      {toast ? <Toast message={toast} onHide={() => navigation.setParams({ toast: undefined })} /> : null}
      <Button title={texts.supportNewCase} onPress={() => navigation.navigate('NewSupportCase')} />
      {data && cases.error ? (
        <StaleNotice updatedAt={cases.updatedAt} error={cases.error} onRetry={cases.refetch} />
      ) : null}
      <View accessibilityRole="header" style={styles.title}>
        <AppText variant="sectionTitle">{texts.supportYourCases}</AppText>
      </View>
    </View>
  );

  let empty;
  if (!data && cases.error) {
    empty = <InlineError title={texts.supportErrorTitle} error={cases.error} onRetry={cases.refetch} />;
  } else if (!data) {
    empty = (
      <View style={styles.skeleton}>
        <Skeleton width="70%" height={18} />
        <Skeleton width="50%" height={14} />
      </View>
    );
  } else {
    empty = <EmptyState icon="lifebuoy" title={texts.supportEmptyTitle} body={texts.supportEmptyBody} />;
  }

  return (
    <Screen header={<AppHeader title={texts.menuHelp} onBack={() => navigation.goBack()} />} scroll={false}>
      <FlatList
        data={data?.data ?? []}
        keyExtractor={(item) => String(item.caseId)}
        renderItem={({ item }) => (
          <SupportCaseRow item={item} onPress={() => navigation.navigate('SupportCase', { caseId: item.caseId })} />
        )}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={<View style={styles.padded}>{empty}</View>}
        ListFooterComponent={
          <View style={styles.footer}>
            {data ? (
              <Pager
                page={data.page}
                pageSize={data.pageSize ?? SUPPORT_PAGE_SIZE}
                total={data.total}
                onChange={(next) => navigation.setParams({ page: next })}
              />
            ) : null}
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.supportNote}
            </AppText>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={pullTick > 0 && cases.isLoading}
            onRefresh={() => setPullTick((tick) => tick + 1)}
            tintColor={colors.tealDark}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Frame A8: tombol utama 16/20, judul "Kasus Anda" 24 di bawahnya. */
  top: {
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
    gap: space.s16,
  },
  title: {
    paddingTop: space.s8,
  },
  padded: {
    padding: space.s20,
  },
  skeleton: {
    gap: space.s8,
  },
  footer: {
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
    paddingBottom: space.s32,
    gap: space.s12,
  },
});
