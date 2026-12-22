import { useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import BalanceCard from '../components/molecules/BalanceCard';
import Divider from '../components/molecules/Divider';
import HomeHeader from '../components/molecules/HomeHeader';
import InlineError from '../components/molecules/InlineError';
import LatestResearch from '../components/molecules/LatestResearch';
import Notice from '../components/molecules/Notice';
import OpenOrdersSection from '../components/molecules/OpenOrdersSection';
import PendingOrderBanner from '../components/molecules/PendingOrderBanner';
import Screen from '../components/molecules/Screen';
import Shortcuts from '../components/molecules/Shortcuts';
import StaleNotice from '../components/molecules/StaleNotice';
import WatchlistSection from '../components/molecules/WatchlistSection';
import { useFocusReload } from '../hooks/useFocusReload';
import { useBalance, useOpenOrders, useUnreadCount, useWatchlist } from '../hooks/useHomeData';
import { usePendingOrder } from '../hooks/useOrderData';
import { usePrivacyGuard } from '../hooks/usePrivacyGuard';
import { useLatestResearch } from '../hooks/useResearchData';
import { useAccountStore } from '../store/useAccountStore';
import { useAuthStore } from '../store/useAuthStore';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { colors, space } from '../theme';
import { texts } from '../utils/texts';

/** Baris pantauan di Beranda; daftar lengkap di Investasi → Pantauan. */
const HOME_WATCHLIST_LIMIT = 5;

/**
 * Beranda (frame H1). Data: GET /accounts (konteks), /cash + /performance (saldo),
 * /watchlists (pantauan + harga), /orders (order terbuka), /notifications (jumlah belum dibaca).
 * Dimuat ulang saat kembali ke layar ini dan dengan tarik-untuk-muat-ulang (guide §10.3–10.4).
 *
 * @returns {JSX.Element}
 */
export default function HomeScreen({ navigation }) {
  const username = useAuthStore((s) => s.user?.username) ?? '';
  const userId = useAuthStore((s) => s.user?.userId ?? null);
  const accountStatus = useAccountStore((s) => s.status);
  const accountId = useAccountStore((s) => s.activeAccountId);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const accountLabel = useAccountStore((s) => s.accountLabel);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);

  const focusTick = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const reloadKey = focusTick + pullTick;

  const balance = useBalance(accountId, reloadKey);
  const watchlist = useWatchlist(reloadKey);
  const openOrders = useOpenOrders(accountId, paperRunId, reloadKey);
  const unread = useUnreadCount(reloadKey);
  const pendingOrder = usePendingOrder(userId, reloadKey);
  const latestResearch = useLatestResearch(reloadKey);

  // Bawaan dari Pengaturan (GET /me/preferences); tombol mata hanya mengubah tampilan sampai layar dibuka lagi.
  const prefersHidden = usePreferencesStore((s) => s.hideBalances);
  const loadPreferences = usePreferencesStore((s) => s.load);
  const [hiddenOverride, setHiddenOverride] = useState(null);
  const isBalanceHidden = hiddenOverride ?? prefersHidden;
  const isAppInactive = usePrivacyGuard();

  useEffect(() => {
    if (accountStatus === 'idle') loadAccount();
  }, [accountStatus, loadAccount]);

  useEffect(() => {
    loadPreferences();
    setHiddenOverride(null);
  }, [loadPreferences, focusTick]);

  const isRefreshing = pullTick > 0 && (balance.isLoading || watchlist.isLoading || openOrders.isLoading);

  function handleRefresh() {
    if (accountStatus !== 'ready') loadAccount();
    setPullTick((tick) => tick + 1);
  }

  const goToInvest = (params) => navigation.navigate('Invest', params);
  const shortcuts = [
    {
      key: 'market',
      label: texts.shortcutMarket,
      icon: 'magnifying-glass',
      tone: colors.shortcutTeal,
      onPress: () => goToInvest({ tab: 'market', list: 'all' }),
    },
    {
      key: 'topup',
      label: texts.shortcutTopUp,
      icon: 'wallet',
      tone: colors.shortcutMint,
      onPress: () => navigation.navigate('Funds'),
    },
    {
      key: 'orders',
      label: texts.shortcutOrders,
      icon: 'receipt',
      tone: colors.shortcutSky,
      onPress: () => goToInvest({ tab: 'orders', filter: 'all' }),
    },
    {
      key: 'docs',
      label: texts.shortcutDocuments,
      icon: 'file-text',
      tone: colors.shortcutLime,
      onPress: () => navigation.navigate('Documents'),
    },
  ];

  const header = (
    <HomeHeader
      name={username}
      accountLine={accountStatus === 'ready' ? texts.accountLine(accountLabel, paperRunId) : null}
      unreadCount={unread.data ?? 0}
      onPressNotifications={() => navigation.navigate('Notifications')}
      onPressProfile={() => navigation.navigate('Profile')}
    />
  );

  return (
    <Screen
      noBottomInset
      fullWidth
      header={header}
      refreshControl={
        <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={colors.tealDark} />
      }
    >
      <View style={styles.balance}>
        {pendingOrder.data ? (
          <PendingOrderBanner
            pending={pendingOrder.data}
            onConfirm={() => navigation.navigate('OrderResult', { result: 'uncertain', intent: pendingOrder.data })}
          />
        ) : null}
        {accountStatus === 'error' ? (
          <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
        ) : accountStatus === 'empty' ? (
          <Notice
            kind="info"
            title={texts.onboardingCta}
            body={texts.onboardingCtaBody}
            action={{ label: texts.onboardingCta, onPress: () => navigation.navigate('OnboardingConsent') }}
          />
        ) : (
          <BalanceCard
            balance={balance.data}
            error={balance.error}
            isLoading={balance.isLoading || accountStatus !== 'ready'}
            hidden={isBalanceHidden || isAppInactive}
            onToggleHidden={() => setHiddenOverride(!isBalanceHidden)}
            onRetry={balance.refetch}
            onPress={() => goToInvest({ tab: 'portfolio' })}
          />
        )}
        {balance.data && balance.error ? (
          <StaleNotice updatedAt={balance.updatedAt} error={balance.error} onRetry={balance.refetch} />
        ) : null}
      </View>

      <Shortcuts items={shortcuts} />

      <Divider kind="section" />
      <WatchlistSection
        query={watchlist}
        limit={HOME_WATCHLIST_LIMIT}
        onSeeAll={() => goToInvest({ tab: 'market', list: 'watchlist' })}
        onSelect={(item) =>
          navigation.navigate('StockDetail', { instrumentId: item.instrumentId, symbol: item.symbol })
        }
      />

      <Divider kind="section" />
      {accountStatus === 'ready' ? (
        <OpenOrdersSection
          query={openOrders}
          onSeeAll={() => goToInvest({ tab: 'orders', filter: 'open' })}
          onSelect={(order) => navigation.navigate('OrderDetail', { orderId: order.orderId })}
        />
      ) : null}

      <Divider kind="section" />
      <LatestResearch
        query={latestResearch}
        onSeeAll={() => navigation.navigate('Research')}
        onOpen={(item) => navigation.navigate('ResearchDetail', { documentId: item.documentId, title: item.title })}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: {
    paddingTop: space.s12,
    paddingBottom: space.s4,
    paddingHorizontal: space.s20,
    gap: space.s8,
  },
});
