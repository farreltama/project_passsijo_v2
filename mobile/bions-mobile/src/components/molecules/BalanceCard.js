import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { formatWhenWib } from '../../utils/datetime';
import { formatRupiah, moneySign, toCents } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import MoneyText from '../atoms/MoneyText';
import Skeleton from '../atoms/Skeleton';
import InlineError from './InlineError';

/**
 * Ringkasan saldo Beranda (frame H1, S1 memuat, S2 gagal): satu kartu dengan dua bagian.
 * Atas (hijau tua) "berapa nilaiku": total ekuitas, chip laba/rugi run, waktu valuasi.
 * Bawah (putih) "uangku di mana": daya beli dan nilai saham, lalu baris dana yang ditahan untuk
 * order beli (tanpa baris itu, daya beli + nilai saham tampak tidak cocok dengan ekuitas).
 * Daya beli tetap terpisah dari ekuitas. Imbal hasil (%) dan status valuasi ada di Portofolio (guide §13.6).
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
  // Hari ini cukup jamnya ("Per 20.48 WIB"); hari lain lengkap dengan tanggal.
  const when = formatWhenWib(performance.asOf, (time) => time);
  const held = cash.reservedForBuyOrders;
  const hasHeld = (toCents(held) ?? 0n) > 0n;

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityHint={onPress ? texts.openPortfolioHint : undefined}
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
    >
      <View style={styles.hero}>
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

        <View style={styles.heroFooter}>
          <View style={styles.chip}>
            {sign === 1 || sign === -1 ? (
              <Icon name={sign === 1 ? 'caret-up-fill' : 'caret-down-fill'} size={14} color={profitColor} />
            ) : null}
            <AppText variant="small" color={colors.tealSoft}>
              {texts.profitChipLabel(sign)}
            </AppText>
            <MoneyText value={performance.netProfitLoss} variant="small" color={profitColor} signed hidden={hidden} />
          </View>
          <AppText variant="caption" color={colors.tealSoft}>
            {texts.asOf(when)}
          </AppText>
        </View>
      </View>

      <View style={styles.funds}>
        <View style={styles.columns}>
          <View style={styles.column}>
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.buyingPower}
            </AppText>
            <MoneyText value={cash.buyingPower} variant="valueStrong" hidden={hidden} />
          </View>
          <View style={[styles.column, styles.columnEnd]}>
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.stockValue}
            </AppText>
            <MoneyText value={performance.marketValue} variant="valueStrong" hidden={hidden} />
          </View>
        </View>
        {hasHeld ? (
          <View
            style={styles.held}
            accessible
            accessibilityLabel={`${texts.heldShortLabel}: ${hidden ? texts.balanceHidden : formatRupiah(held)}`}
          >
            <Icon name="hourglass-medium" size={16} color={colors.textMuted} />
            <View style={styles.flex}>
              <AppText variant="small" color={colors.textMuted} numberOfLines={1}>
                {texts.heldShort}
              </AppText>
            </View>
            <MoneyText value={held} variant="body" hidden={hidden} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Frame S1: kerangka + teks "Memuat saldo". */
function BalanceSkeleton() {
  return (
    <View
      style={[styles.card, styles.hero, styles.loading]}
      accessibilityState={{ busy: true }}
      accessibilityLabel={texts.balanceLoading}
    >
      <AppText variant="small" color={colors.tealSoft}>
        {texts.balanceLoading}
      </AppText>
      <Skeleton width={220} height={30} color={colors.tealLine} />
      <Skeleton width={180} height={14} color={colors.tealLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  /** Satu kartu: bagian hijau di atas, bagian putih di bawah, dibungkus satu garis tepi. */
  card: {
    borderRadius: radius.r20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  hero: {
    backgroundColor: colors.tealDark,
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
  /** Chip laba/rugi di kiri, waktu valuasi di kanan: satu baris, tidak menumpuk. */
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: space.s8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingVertical: space.s4,
    paddingHorizontal: space.s12,
    borderRadius: radius.pill,
    backgroundColor: colors.tealLine,
  },
  funds: {
    padding: space.s16,
    gap: space.s16,
  },
  columns: {
    flexDirection: 'row',
    gap: space.s12,
  },
  column: {
    flex: 1,
    gap: space.s4,
  },
  /** Nilai saham rata kanan: daya beli menempel margin kiri, nilai saham menempel margin kanan. */
  columnEnd: {
    alignItems: 'flex-end',
  },
  /** Dana ditahan: baris berlatar lembut, label kiri dan angka kanan, seperti baris rincian. */
  held: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
    paddingVertical: space.s12,
    paddingHorizontal: space.s12,
    borderRadius: radius.r12,
    backgroundColor: colors.canvas,
  },
});
