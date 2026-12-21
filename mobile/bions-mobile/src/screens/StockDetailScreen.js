import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import AppHeader from '../components/molecules/AppHeader';
import BottomActionBar from '../components/molecules/BottomActionBar';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import LinkRow from '../components/molecules/LinkRow';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import PeriodSelector from '../components/molecules/PeriodSelector';
import PositionSummary from '../components/molecules/PositionSummary';
import PriceChart from '../components/molecules/PriceChart';
import RulesSheet from '../components/molecules/RulesSheet';
import Screen from '../components/molecules/Screen';
import StockSummary from '../components/molecules/StockSummary';
import TodayStats from '../components/molecules/TodayStats';
import Toast from '../components/molecules/Toast';
import { useFocusReload } from '../hooks/useFocusReload';
import { useWatchlist } from '../hooks/useHomeData';
import { useBars, useInstrument, usePosition, useQuote, useTodaySession } from '../hooks/useStockData';
import { useWatchlistToggle } from '../hooks/useWatchlistToggle';
import { useAccountStore } from '../store/useAccountStore';
import { colors, space } from '../theme';
import { formatTimeWib } from '../utils/datetime';
import { barForDate, CHART_PERIODS, chartPoints, jakartaDate, tradingRulesRows } from '../utils/market';
import { priceChange } from '../utils/money';
import { texts } from '../utils/texts';

/**
 * Detail saham (frame I3/I3b, I3c, S4, S5). Data: GET /instruments/{id}, /quote, /bars,
 * /market/sessions/today, posisi dari /positions + /performance, dan pantauan.
 * Hanya tombol Beli: Jual ditunda di MVP (guide §1.1).
 *
 * @returns {JSX.Element}
 */
export default function StockDetailScreen({ navigation, route }) {
  const { instrumentId, symbol } = route.params;
  const accountId = useAccountStore((s) => s.activeAccountId);

  const focusTick = useFocusReload();
  const [pullTick, setPullTick] = useState(0);
  const reloadKey = focusTick + pullTick;
  const [period, setPeriod] = useState(CHART_PERIODS[0].key);
  const [isRulesOpen, setRulesOpen] = useState(false);

  const instrument = useInstrument(instrumentId);
  const quote = useQuote(instrumentId, reloadKey);
  const bars = useBars(instrumentId, period, reloadKey);
  const session = useTodaySession();
  const holding = usePosition(accountId, instrumentId, reloadKey);
  const watchlist = useWatchlist(reloadKey);
  const toggle = useWatchlistToggle(watchlist, instrumentId);

  const stock = instrument.data;
  const lastQuote = quote.data;
  const todayBar = barForDate(bars.data, jakartaDate());
  const isOffline = Boolean(quote.error) && Boolean(lastQuote);
  const isQuoteOld = isOffline || Boolean(lastQuote?.isStale);
  const change = lastQuote && !isQuoteOld ? priceChange(lastQuote.lastPrice, todayBar?.previousClose ?? null) : null;
  const isSuspended = stock?.status === 'SUSPENDED' || lastQuote?.tradingStatus === 'SUSPENDED';
  const isHalted = lastQuote?.tradingStatus === 'HALTED';
  const periodLabel = CHART_PERIODS.find((item) => item.key === period)?.label ?? '';
  const openOrder = (side) => navigation.navigate('OrderForm', { side, instrumentId, symbol: stock?.symbol ?? symbol });

  // Order saat status bukan TRADING masih terbuka (MB-D13, guide §13.5): app tidak memblokir,
  // hanya memberi tahu lewat Notice; server yang menolak bila perlu.

  const header = (
    <AppHeader
      variant="stack"
      title={stock?.symbol ?? symbol}
      onBack={() => navigation.goBack()}
      rightAction={
        !(watchlist.error && !watchlist.data)
          ? {
              icon: toggle.isSaved ? 'star-fill' : 'star',
              label: toggle.isSaved ? texts.removeFromWatchlist : texts.addToWatchlist,
              onPress: toggle.toggle,
              disabled: toggle.isBusy || watchlist.isLoading,
            }
          : undefined
      }
    />
  );

  if (!stock && instrument.error) {
    const isMissing = instrument.error.status === 404;
    return (
      <Screen header={header} contentTop={16}>
        {isMissing ? (
          <EmptyState
            icon="warning-circle"
            title={texts.stockNotFoundTitle}
            body={texts.stockNotFoundBody}
            actionLabel={texts.back}
            onAction={() => navigation.goBack()}
          />
        ) : (
          <InlineError title={texts.stockErrorTitle} error={instrument.error} onRetry={instrument.refetch} />
        )}
      </Screen>
    );
  }

  const rulesRows = tradingRulesRows({
    instrument: stock,
    lastPrice: lastQuote?.lastPrice ?? null,
    todayBar,
    session: session.data,
    texts,
    formatTime: formatTimeWib,
  });

  return (
    <>
      <Screen
        noBottomInset
        fullWidth
        header={header}
        refreshControl={
          <RefreshControl
            refreshing={pullTick > 0 && (quote.isLoading || bars.isLoading)}
            onRefresh={() => setPullTick((tick) => tick + 1)}
            tintColor={colors.tealDark}
          />
        }
        footer={
          <BottomActionBar reason={stock ? null : texts.loadingRulesReason}>
            {/* Frame I3: Jual (kiri) hanya bila punya posisi; Beli (kanan) selalu ada. */}
            {holding.data ? (
              <Button flex variant="sell" title={texts.sell} disabled={!stock} onPress={() => openOrder('SELL')} />
            ) : null}
            <Button flex variant="buy" title={texts.buy} disabled={!stock} onPress={() => openOrder('BUY')} />
          </BottomActionBar>
        }
      >
        {toggle.message ? (
          <View style={styles.padded}>
            <Toast message={toggle.message} onHide={toggle.clearMessage} />
          </View>
        ) : null}

        {isSuspended || isHalted || isOffline ? (
          <View style={styles.notice}>
            {isSuspended ? <Notice kind="warning" title={texts.suspendedTitle} body={texts.suspendedBody} /> : null}
            {!isSuspended && isHalted ? (
              <Notice kind="warning" title={texts.haltedTitle} body={texts.haltedBody} />
            ) : null}
            {isOffline ? <Notice kind="offline" title={texts.offlineTitle} body={texts.offlineBody} /> : null}
          </View>
        ) : null}

        {!lastQuote && quote.error && quote.error.code !== 'QUOTE_NOT_FOUND' ? (
          <View style={styles.padded}>
            <InlineError title={texts.stockErrorTitle} error={quote.error} onRetry={quote.refetch} />
          </View>
        ) : (
          <StockSummary
            name={stock?.name ?? ''}
            lastPrice={lastQuote?.lastPrice ?? null}
            change={change}
            observedAt={lastQuote?.observedAt ?? null}
            isOld={isQuoteOld}
          />
        )}

        <View style={styles.chart}>
          <PriceChart
            points={bars.data ? chartPoints(bars.data) : null}
            isLoading={bars.isLoading}
            error={bars.error}
            onRetry={bars.refetch}
            accessibilityLabel={texts.chartLabel(stock?.symbol ?? symbol, periodLabel)}
          />
          <PeriodSelector
            options={CHART_PERIODS}
            value={period}
            onChange={setPeriod}
            accessibilityLabel={texts.periodLabel}
          />
        </View>

        {holding.data ? (
          <>
            <Divider kind="section" />
            <PositionSummary position={holding.data.position} holding={holding.data.holding} />
          </>
        ) : null}

        <Divider kind="section" />
        <TodayStats
          todayBar={todayBar}
          bars={bars.data}
          periodLabel={periodLabel}
          tradingStatus={lastQuote?.tradingStatus}
          lastPrice={lastQuote?.lastPrice ?? null}
        />

        <LinkRow title={texts.rulesTitle} subtitle={texts.rulesSubtitle} onPress={() => setRulesOpen(true)} />

        <View style={styles.note}>
          <AppText variant="caption" color={colors.textSubtle}>
            {texts.syntheticNote}
          </AppText>
        </View>
      </Screen>

      <RulesSheet
        visible={isRulesOpen}
        onClose={() => setRulesOpen(false)}
        title={texts.rulesSheetTitle(stock?.symbol ?? symbol)}
        rows={rulesRows}
      />
    </>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: space.s20,
  },
  notice: {
    paddingTop: space.s12,
    paddingHorizontal: space.s20,
    gap: space.s8,
  },
  chart: {
    paddingTop: space.s4,
    paddingBottom: space.s20,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
  note: {
    paddingTop: space.s4,
    paddingHorizontal: space.s20,
  },
});
