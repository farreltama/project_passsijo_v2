import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Skeleton from '../components/atoms/Skeleton';
import AppHeader from '../components/molecules/AppHeader';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import NotificationRow from '../components/molecules/NotificationRow';
import Pager from '../components/molecules/Pager';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import Toast from '../components/molecules/Toast';
import { useFocusReload } from '../hooks/useFocusReload';
import { NOTIFICATION_PAGE_SIZE, useNotificationPage } from '../hooks/useNotifications';
import { markAllNotificationsRead, markNotificationRead } from '../services/notificationService';
import { colors, space } from '../theme';
import { errorMessage } from '../utils/errors';
import { notificationTarget } from '../utils/notifications';
import { texts } from '../utils/texts';

/**
 * Notifikasi (frame H2). Data: GET /notifications (terbaru dulu, berpaginasi; nomor halaman di route params).
 *
 * - Belum dibaca: latar teal muda + judul tebal. Tanda "dibaca" hanya dipasang setelah server
 *   mengonfirmasi POST /notifications/{id}/read; gagal → tetap tampil belum dibaca (tidak berpura-pura).
 * - Ketuk notifikasi dengan tautan yang dikenal → buka layar tujuan, yang memuat ulang datanya sendiri
 *   dari server (mis. Detail order). Tautan lain tidak dibuka (guide §6.3: hanya rute yang diizinkan).
 * - Tombol centang di header: POST /notifications/read-all, lalu muat ulang.
 * - Tidak ada notifikasi push; catatan di bawah daftar mengatakannya.
 *
 * @param {object} props
 * @param {any} props.navigation
 * @param {{ params?: { page?: number } }} props.route
 * @returns {JSX.Element}
 */
export default function NotificationsScreen({ navigation, route }) {
  const page = route.params?.page ?? 1;
  const focusTick = useFocusReload();
  const [tick, setTick] = useState(0);
  const list = useNotificationPage(page, focusTick + tick);

  /**
   * Id yang dikonfirmasi server sudah dibaca sejak daftar terakhir dimuat. Diikat ke updatedAt:
   * setelah daftar dimuat ulang, readAt dari server yang berlaku (tidak dihitung dua kali).
   */
  const [confirmed, setConfirmed] = useState({ at: /** @type {number|null} */ (null), ids: new Set() });
  const [isMarkingAll, setMarkingAll] = useState(false);
  const [toast, setToast] = useState(/** @type {string|null} */ (null));
  const [failure, setFailure] = useState(/** @type {string|null} */ (null));
  const hideToast = useCallback(() => setToast(null), []);

  const data = list.data;
  const readIds = confirmed.at === list.updatedAt ? confirmed.ids : new Set();
  const isRead = (item) => Boolean(item.readAt) || readIds.has(item.notificationId);
  const hasUnread = data ? data.unreadCount - readIds.size > 0 : false;

  const reload = () => {
    setFailure(null);
    setTick((value) => value + 1);
  };

  const open = (item) => {
    setFailure(null);
    const target = notificationTarget(item.deepLink);

    if (!isRead(item)) {
      markNotificationRead(item.notificationId)
        .then(() =>
          setConfirmed((previous) => ({
            at: list.updatedAt,
            ids: new Set(previous.at === list.updatedAt ? previous.ids : []).add(item.notificationId),
          })),
        )
        .catch((error) => setFailure(errorMessage(error, { includeReference: false })));
    }

    if (!target) {
      if (item.deepLink) setToast(texts.notificationNoTarget);
      return;
    }
    if (target.route === 'orderDetail') navigation.navigate('OrderDetail', { orderId: target.orderId });
    if (target.route === 'researchDetail') navigation.navigate('ResearchDetail', { documentId: target.documentId });
    if (target.route === 'portfolio') navigation.navigate('Main', { screen: 'Invest', params: { tab: 'portfolio' } });
    if (target.route === 'orders') {
      navigation.navigate('Main', { screen: 'Invest', params: { tab: 'orders', filter: 'all' } });
    }
    if (target.route === 'home') navigation.navigate('Main', { screen: 'Home' });
    if (target.route === 'postDetail') navigation.navigate('PostDetail', { postId: target.postId });
    if (target.route === 'documents') navigation.navigate('Documents', { documentId: target.documentId });
    if (target.route === 'supportCase') navigation.navigate('SupportCase', { caseId: target.caseId });
    if (target.route === 'devices') navigation.navigate('Devices');
  };

  const markAll = async () => {
    setFailure(null);
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setToast(texts.markAllDone);
      setTick((value) => value + 1);
    } catch (error) {
      setFailure(errorMessage(error, { includeReference: false }));
    } finally {
      setMarkingAll(false);
    }
  };

  const header = (
    <AppHeader
      variant="stack"
      title={texts.notificationsTitle}
      onBack={() => navigation.goBack()}
      rightAction={{
        icon: 'check',
        label: texts.markAllRead,
        onPress: markAll,
        disabled: !hasUnread || isMarkingAll,
      }}
    />
  );

  const listHeader =
    toast || failure || (data && list.error) ? (
      <View style={styles.notices}>
        {toast ? <Toast message={toast} onHide={hideToast} /> : null}
        {failure ? <Notice kind="error" title={texts.notificationActionFailed} body={failure} /> : null}
        {data && list.error ? (
          <StaleNotice updatedAt={list.updatedAt} error={list.error} onRetry={list.refetch} />
        ) : null}
      </View>
    ) : null;

  let empty;
  if (!data && list.error) {
    empty = (
      <View style={styles.padded}>
        <InlineError title={texts.notificationsErrorTitle} error={list.error} onRetry={list.refetch} />
      </View>
    );
  } else if (!data) {
    empty = (
      <View accessibilityState={{ busy: true }}>
        {[0, 1, 2, 3].map((index) => (
          <View key={index} style={styles.skeletonRow}>
            <Skeleton width={22} height={22} />
            <View style={styles.skeletonText}>
              <Skeleton width="85%" height={16} />
              <Skeleton width="60%" height={14} />
              <Skeleton width={64} height={12} />
            </View>
          </View>
        ))}
      </View>
    );
  } else {
    empty = <EmptyState icon="bell" title={texts.notificationsEmptyTitle} body={texts.notificationsEmptyBody} />;
  }

  const footer = (
    <View>
      {data && data.total > 0 ? <Divider /> : null}
      {data ? (
        <Pager
          page={data.page}
          pageSize={data.pageSize ?? NOTIFICATION_PAGE_SIZE}
          total={data.total}
          onChange={(next) => navigation.setParams({ page: next })}
        />
      ) : null}
      <View style={styles.note}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.pushUnavailable}
        </AppText>
      </View>
    </View>
  );

  return (
    <Screen header={header} fullWidth scroll={false}>
      <FlatList
        data={data ? data.data : []}
        keyExtractor={(item) => String(item.notificationId)}
        renderItem={({ item }) => (
          <NotificationRow
            notification={item}
            isRead={isRead(item)}
            canOpen={notificationTarget(item.deepLink) !== null}
            onPress={open}
          />
        )}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={empty}
        ListFooterComponent={footer}
        refreshControl={
          <RefreshControl refreshing={tick > 0 && list.isLoading} onRefresh={reload} tintColor={colors.tealDark} />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notices: {
    gap: space.s12,
    padding: space.s20,
  },
  padded: {
    padding: space.s20,
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  skeletonText: {
    flex: 1,
    gap: space.s8,
  },
  /** Frame H2 "Grup": padding 12/20, teks keterangan 12/16. */
  note: {
    paddingTop: space.s12,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
});
