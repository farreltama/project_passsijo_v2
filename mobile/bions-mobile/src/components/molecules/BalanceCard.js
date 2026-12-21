import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { formatDateTimeWib } from '../../utils/datetime';
import { moneySign } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import MoneyText from '../atoms/MoneyText';
import Skeleton from '../atoms/Skeleton';
import InlineError from './InlineError';

/**
 * Kartu "Ringkasan saldo" (frame H1, S1 memuat, S2 gagal).
 * Daya beli ditampilkan terpisah dari ekuitas. Imbal hasil (%) selalu "belum tersedia" (guide §13.6).
 *
 * @param {object} props
 * @param {{ cash: import('../../services/accountService').Cash, performance: import('../../services/accountService').Performance } | null} props.balance
 * @param {any} props.error
 * @param {boolean} props.isLoading
 * @param {boolean} props.hidden Saldo disembunyikan (tombol mata atau guard privasi).
 * @param {() => void} props.onToggleHidden
 * @param {() => void} props.onRetry
 * @param {() => void} [props.onPress] Ketuk kartu → Portofolio (frame H1).
 * @returns {JSX.Element}
 */
export default function BalanceCard({ balance, error, isLoading, hidden, onToggleHidden, onRetry, onPress }) {
  if (!balance && error && !isLoading) {
    return (
      <InlineError title={texts.balanceErrorTitle} body={texts.balanceErrorBody} error={error} onRetry={onRetry} />
    );
  }
  if (!balance) return <BalanceSkeleton />;

  const { cash, performance } = balance;
  const sign = moneySign(performance.netProfitLoss);
  const profitColor = sign === 1 ? colors.simulasi : colors.tealSoft;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityHint={onPress ? texts.openPortfolioHint : undefined}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.titleRow}>
        <View style={styles.flex}>
          <AppText variant="small" color={colors.tealSoft}>
            {texts.totalEquity}
          </AppText>
        </View>
        <Pressable
          onPress={onToggleHidden}
          hitSlop={(minTouchSize - 20) / 2}
          accessibilityRole="button"
          accessibilityLabel={hidden ? texts.showBalance : texts.hideBalance}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Icon name={hidden ? 'eye-slash' : 'eye'} size={20} color={colors.tealSoft} />
        </Pressable>
      </View>

      <MoneyText value={performance.totalEquity} variant="figure" color={colors.onPrimary} hidden={hidden} />

      <View style={styles.profitRow}>
        {sign === 1 || sign === -1 ? (
          <Icon name={sign === 1 ? 'caret-up-fill' : 'caret-down-fill'} size={14} color={profitColor} />
        ) : null}
        <MoneyText value={performance.netProfitLoss} variant="small" color={profitColor} signed hidden={hidden} />
        <AppText variant="small" color={colors.tealSoft}>
          {texts.netProfitRun}
        </AppText>
      </View>

      <AppText variant="caption" color={colors.tealSoft}>
        {texts.returnNotAvailable}
      </AppText>

      <View style={styles.divider} />

      <View style={styles.columns}>
        <View style={styles.column}>
          <AppText variant="caption" color={colors.tealSoft}>
            {texts.buyingPower}
          </AppText>
          <MoneyText value={cash.buyingPower} variant="valueStrong" color={colors.onPrimary} hidden={hidden} />
        </View>
        <View style={styles.column}>
          <AppText variant="caption" color={colors.tealSoft}>
            {texts.stockValue}
          </AppText>
          <MoneyText value={performance.marketValue} variant="valueStrong" color={colors.onPrimary} hidden={hidden} />
        </View>
      </View>

      <AppText variant="caption" color={colors.tealSoft}>
        {texts.asOf(formatDateTimeWib(performance.asOf))}
      </AppText>
      {performance.valuationStale ? (
        <View style={styles.staleRow}>
          <Icon name="clock-counter-clockwise" size={14} color={colors.simulasi} />
          <AppText variant="caption" color={colors.simulasi}>
            {texts.valuationStale}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

/** Frame S1: kerangka + teks "Memuat saldo". */
function BalanceSkeleton() {
  return (
    <View
      style={[styles.card, styles.loading]}
      accessibilityState={{ busy: true }}
      accessibilityLabel={texts.balanceLoading}
    >
      <AppText variant="small" color={colors.tealSoft}>
        {texts.balanceLoading}
      </AppText>
      <Skeleton width={220} height={30} color={colors.tealLine} />
      <Skeleton width={180} height={14} color={colors.tealLine} />
      <View style={styles.columns}>
        <Skeleton width={120} height={14} color={colors.tealLine} />
        <Skeleton width={120} height={14} color={colors.tealLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  staleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
  },
  card: {
    backgroundColor: colors.tealDark,
    borderRadius: radius.r20,
    padding: space.s16,
    gap: space.s8,
  },
  loading: {
    gap: space.s16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flex: {
    flex: 1,
  },
  cardPressed: {
    opacity: 0.92,
  },
  pressed: {
    opacity: 0.6,
  },
  profitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.s4,
  },
  divider: {
    height: 1,
    backgroundColor: colors.tealLine,
  },
  columns: {
    flexDirection: 'row',
    gap: space.s12,
  },
  column: {
    flex: 1,
    gap: space.s4,
  },
});
