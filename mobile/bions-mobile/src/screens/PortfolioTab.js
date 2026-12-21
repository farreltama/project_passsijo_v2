import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Icon from '../components/atoms/Icon';
import Skeleton from '../components/atoms/Skeleton';
import Divider from '../components/molecules/Divider';
import EmptyState from '../components/molecules/EmptyState';
import InfoRow from '../components/molecules/InfoRow';
import InlineError from '../components/molecules/InlineError';
import PositionRow from '../components/molecules/PositionRow';
import SectionHeader from '../components/molecules/SectionHeader';
import StaleNotice from '../components/molecules/StaleNotice';
import { usePerformance, usePositions } from '../hooks/useInvestData';
import { useCash } from '../hooks/useOrderData';
import { useAccountStore } from '../store/useAccountStore';
import { colors, space } from '../theme';
import { formatTimeWib } from '../utils/datetime';
import { formatRupiah, moneySign } from '../utils/money';
import { texts } from '../utils/texts';

/** Warna untung/rugi. Nilai selalu juga diberi tanda +/− (guide §5.3). */
function signColor(value) {
  const sign = moneySign(value);
  if (sign === 1) return colors.gain;
  if (sign === -1) return colors.loss;
  return colors.text;
}

/**
 * Bagian Portofolio di tab Investasi (frame I11). Data: GET /accounts/{id}/performance (ekuitas,
 * laba/rugi, nilai per saham), /positions (saham), /cash (kas dan daya beli). Satu sumber gagal tidak
 * mengosongkan bagian lain (guide §10.1). Imbal hasil (%) selalu "Belum tersedia" (§13.6).
 * Tanpa Jual, Tambah/Tarik dana, dan Mulai run baru (ditunda di MVP).
 *
 * @param {object} props
 * @param {any} props.navigation
 * @param {(params: object) => void} props.onChangeParams
 * @param {number} props.reloadKey
 * @returns {JSX.Element}
 */
export default function PortfolioTab({ navigation, onChangeParams, reloadKey }) {
  const accountStatus = useAccountStore((s) => s.status);
  const accountId = useAccountStore((s) => s.activeAccountId);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const accountLabel = useAccountStore((s) => s.accountLabel);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);

  const [pullTick, setPullTick] = useState(0);
  const key = reloadKey + pullTick;
  const performance = usePerformance(accountId, key);
  const positions = usePositions(accountId, key);
  const cash = useCash(accountId, key);

  if (accountStatus === 'error') {
    return (
      <View style={styles.padded}>
        <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
      </View>
    );
  }
  if (accountStatus === 'empty') {
    return <EmptyState icon="wallet" title={texts.tabPortfolio} body={texts.accountEmpty} />;
  }

  const perf = performance.data;
  const holdings = new Map((perf?.holdings ?? []).map((item) => [item.instrumentId, item]));

  let summary;
  if (!perf && performance.error) {
    summary = (
      <View style={styles.padded}>
        <InlineError title={texts.portfolioErrorTitle} error={performance.error} onRetry={performance.refetch} />
      </View>
    );
  } else if (!perf) {
    summary = (
      <View style={styles.summary} accessibilityState={{ busy: true }}>
        <Skeleton width={96} height={18} />
        <Skeleton width={220} height={34} />
        <Skeleton width={180} height={18} />
      </View>
    );
  } else {
    const profitSign = moneySign(perf.netProfitLoss);
    const profitIcon = profitSign === 1 ? 'caret-up-fill' : profitSign === -1 ? 'caret-down-fill' : null;
    summary = (
      <View style={styles.summary}>
        <AppText variant="small" color={colors.textSubtle}>
          {texts.totalEquity}
        </AppText>
        {perf.totalEquity ? (
          <AppText variant="figure" numberOfLines={1}>
            {formatRupiah(perf.totalEquity)}
          </AppText>
        ) : (
          <AppText color={colors.textMuted}>{texts.valuationIncomplete}</AppText>
        )}
        {profitSign !== null ? (
          <View style={styles.profit}>
            {profitIcon ? <Icon name={profitIcon} size={14} color={signColor(perf.netProfitLoss)} /> : null}
            <AppText variant="small" color={signColor(perf.netProfitLoss)}>
              {formatRupiah(perf.netProfitLoss, { signed: true })}
            </AppText>
            <AppText variant="small" color={colors.textSubtle}>
              {texts.netProfitRun}
            </AppText>
          </View>
        ) : null}
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.equityFormula}
        </AppText>
        {perf.valuationStale ? (
          <AppText variant="caption" color={colors.amber}>
            {texts.valuationStale}
          </AppText>
        ) : null}
        {perf.asOf ? (
          <AppText variant="caption" color={colors.textSubtle}>
            {texts.asOf(formatTimeWib(perf.asOf))}
          </AppText>
        ) : null}
        {performance.error ? <StaleNotice updatedAt={performance.updatedAt} error={performance.error} onRetry={performance.refetch} /> : null}
      </View>
    );
  }

  const header = (
    <View>
      {summary}
      <Divider kind="section" />
      <SectionHeader title={texts.stocksTitle} />
      {positions.data && positions.error ? (
        <View style={styles.inset}>
          <StaleNotice updatedAt={positions.updatedAt} error={positions.error} onRetry={positions.refetch} />
        </View>
      ) : null}
    </View>
  );

  let empty;
  if (!positions.data && positions.error) {
    empty = (
      <View style={styles.inset}>
        <InlineError title={texts.positionsErrorTitle} error={positions.error} onRetry={positions.refetch} />
      </View>
    );
  } else if (!positions.data) {
    empty = (
      <View style={styles.skeletonRow} accessibilityState={{ busy: true }}>
        <Skeleton width={80} height={18} />
        <Skeleton width={180} height={18} />
      </View>
    );
  } else {
    empty = (
      <EmptyState
        icon="wallet"
        title={texts.positionsEmptyTitle}
        body={texts.positionsEmptyBody}
        actionLabel={texts.shortcutMarket}
        onAction={() => onChangeParams({ tab: 'market' })}
      />
    );
  }

  const cashData = cash.data;
  const footer = (
    <View style={styles.footer}>
      <View style={styles.inset}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.portfolioSettleNote}
        </AppText>
      </View>

      <Divider kind="section" />
      <SectionHeader title={texts.cashTitle} />
      <View style={styles.inset}>
        {!cashData && cash.error ? (
          <InlineError title={texts.cashLoadErrorTitle} error={cash.error} onRetry={cash.refetch} />
        ) : (
          <>
            <InfoRow label={texts.settledCash} value={formatRupiah(cashData?.settledCash)} />
            <InfoRow label={texts.buyingPower} value={formatRupiah(cashData?.buyingPower)} />
            <InfoRow label={texts.reservedForBuy} value={formatRupiah(cashData?.reservedForBuyOrders)} />
            <InfoRow label={texts.unsettledBuy} value={formatRupiah(perf?.unsettledBuyPayables)} />
            <InfoRow label={texts.unsettledSell} value={formatRupiah(perf?.unsettledSellReceivables)} />
            {cashData && cash.error ? <StaleNotice updatedAt={cash.updatedAt} error={cash.error} onRetry={cash.refetch} /> : null}
          </>
        )}
      </View>

      <Divider kind="section" />
      <SectionHeader title={texts.pnlTitle} />
      <View style={styles.inset}>
        <InfoRow
          label={texts.unrealizedPnl}
          value={formatRupiah(perf?.unrealizedProfitLoss, { signed: true })}
          valueColor={signColor(perf?.unrealizedProfitLoss)}
        />
        <InfoRow
          label={texts.realizedPnl}
          value={formatRupiah(perf?.realizedProfitLoss, { signed: true })}
          valueColor={signColor(perf?.realizedProfitLoss)}
        />
        <InfoRow label={texts.returnPercent} value={null} />
      </View>

      <Divider kind="section" />
      <SectionHeader title={texts.runTitle} />
      <View style={styles.inset}>
        <InfoRow
          label={texts.runActive}
          value={accountStatus === 'ready' ? texts.accountLine(accountLabel, paperRunId) : null}
        />
      </View>
    </View>
  );

  return (
    <FlatList
      data={positions.data ?? []}
      keyExtractor={(item) => String(item.positionId ?? item.instrumentId)}
      renderItem={({ item }) => (
        <PositionRow
          position={item}
          holding={holdings.get(item.instrumentId) ?? null}
          onViewStock={() => navigation.navigate('StockDetail', { instrumentId: item.instrumentId, symbol: item.symbol })}
          onSell={() =>
            navigation.navigate('OrderForm', { side: 'SELL', instrumentId: item.instrumentId, symbol: item.symbol })
          }
        />
      )}
      ItemSeparatorComponent={Divider}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={footer}
      refreshControl={
        <RefreshControl
          refreshing={pullTick > 0 && (performance.isLoading || positions.isLoading || cash.isLoading)}
          onRefresh={() => {
            if (accountStatus !== 'ready') loadAccount();
            setPullTick((tick) => tick + 1);
          }}
          tintColor={colors.tealDark}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  padded: {
    padding: space.s20,
  },
  summary: {
    gap: space.s8,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  profit: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.s4,
  },
  inset: {
    paddingHorizontal: space.s20,
  },
  skeletonRow: {
    gap: space.s8,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  footer: {
    paddingTop: space.s8,
    paddingBottom: space.s32,
  },
});
