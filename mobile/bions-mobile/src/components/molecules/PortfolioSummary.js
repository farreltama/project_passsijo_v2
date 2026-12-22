import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { formatTimeWib } from '../../utils/datetime';
import { formatRupiah, moneySign, shareOf } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import MoneyText from '../atoms/MoneyText';
import Skeleton from '../atoms/Skeleton';
import InlineError from './InlineError';
import StaleNotice from './StaleNotice';

/**
 * Ringkasan Portofolio (frame I11): kartu hijau tua seperti Beranda (total ekuitas, chip laba/rugi run,
 * waktu valuasi, chip "harga belum diperbarui") dan bagian putih berisi bar komposisi aset.
 * Rumus ekuitas disembunyikan di balik tombol ⓘ. Komposisi = nilai saham, daya beli, dana ditahan
 * (porsi dihitung BigInt); bar tidak tampil bila data kas belum ada.
 *
 * @param {object} props
 * @param {{ data: import('../../services/accountService').Performance|null, error: any, updatedAt: number|null, refetch: () => void }} props.performance
 * @param {import('../../services/accountService').Cash|null} props.cash
 * @param {boolean} props.hidden Nilai rupiah disembunyikan; porsi (%) komposisi tetap tampil.
 * @param {() => void} props.onToggleHidden
 * @returns {JSX.Element}
 */
export default function PortfolioSummary({ performance, cash, hidden, onToggleHidden }) {
  const [showFormula, setShowFormula] = useState(false);
  const perf = performance.data;

  if (!perf && performance.error) {
    return (
      <View style={styles.wrapper}>
        <InlineError title={texts.portfolioErrorTitle} error={performance.error} onRetry={performance.refetch} />
      </View>
    );
  }
  if (!perf) {
    return (
      <View style={styles.wrapper}>
        <View style={[styles.card, styles.hero, styles.loading]} accessibilityState={{ busy: true }}>
          <Skeleton width={96} height={16} color={colors.tealLine} />
          <Skeleton width={220} height={30} color={colors.tealLine} />
          <Skeleton width={160} height={18} color={colors.tealLine} />
        </View>
      </View>
    );
  }

  const sign = moneySign(perf.netProfitLoss);
  const profitColor = sign === 1 ? colors.simulasi : colors.tealSoft;
  const parts = [
    { key: 'stock', label: texts.stockValue, value: perf.marketValue, color: colors.tealDark },
    { key: 'cash', label: texts.buyingPower, value: cash?.buyingPower ?? null, color: colors.teal },
    { key: 'held', label: texts.heldShort, value: cash?.reservedForBuyOrders ?? null, color: colors.limeDeep },
  ];
  const shares = cash ? shareOf(parts.map((part) => part.value)) : null;

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <View style={styles.hero}>
          <View style={styles.titleRow}>
            <AppText variant="small" color={colors.tealSoft}>
              {texts.totalEquity}
            </AppText>
            <Pressable
              onPress={() => setShowFormula((open) => !open)}
              hitSlop={(minTouchSize - 18) / 2}
              accessibilityRole="button"
              accessibilityLabel={texts.equityInfoLabel}
              accessibilityState={{ expanded: showFormula }}
              style={({ pressed }) => pressed && styles.pressed}
            >
              <Icon name="info" size={18} color={colors.tealSoft} />
            </Pressable>
            <View style={styles.spacer} />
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
          {perf.totalEquity ? (
            <MoneyText value={perf.totalEquity} variant="figure" color={colors.onPrimary} hidden={hidden} />
          ) : (
            <AppText color={colors.tealSoft}>{texts.valuationIncomplete}</AppText>
          )}
          {showFormula ? (
            <AppText variant="caption" color={colors.tealSoft}>
              {texts.equityFormula}
            </AppText>
          ) : null}
          <View style={styles.footer}>
            {sign !== null ? (
              <View style={styles.chip}>
                {sign !== 0 ? (
                  <Icon name={sign === 1 ? 'caret-up-fill' : 'caret-down-fill'} size={14} color={profitColor} />
                ) : null}
                <AppText variant="small" color={colors.tealSoft}>
                  {texts.profitChipLabel(sign)}
                </AppText>
                <MoneyText value={perf.netProfitLoss} variant="small" color={profitColor} signed hidden={hidden} />
              </View>
            ) : null}
            {perf.asOf ? (
              <AppText variant="caption" color={colors.tealSoft}>
                {texts.asOf(formatTimeWib(perf.asOf))}
              </AppText>
            ) : null}
          </View>
          {perf.valuationStale ? (
            <View style={styles.staleChip}>
              <Icon name="clock-counter-clockwise" size={14} color={colors.amber} />
              <AppText variant="caption" color={colors.amber}>
                {texts.valuationStale}
              </AppText>
            </View>
          ) : null}
        </View>

        {shares ? (
          <View style={styles.composition}>
            <AppText variant="label" color={colors.textMuted}>
              {texts.compositionTitle}
            </AppText>
            <View style={styles.bar} accessible={false} importantForAccessibility="no-hide-descendants">
              {parts.map((part, index) =>
                shares[index] > 0 ? (
                  <View key={part.key} style={{ flex: shares[index], backgroundColor: part.color }} />
                ) : null,
              )}
            </View>
            <View style={styles.legend}>
              {parts.map((part, index) => {
                const legend = texts.compositionLegend(part.label, `${Math.round(shares[index] / 10)}%`);
                const amount = formatRupiah(part.value) ?? texts.notAvailable;
                return (
                  <View
                    key={part.key}
                    style={styles.legendItem}
                    accessible
                    accessibilityLabel={hidden ? legend : `${part.label}: ${amount}`}
                  >
                    <View style={[styles.dot, { backgroundColor: part.color }]} />
                    <AppText variant="caption" color={colors.textMuted}>
                      {legend}
                    </AppText>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>
      {performance.error ? (
        <StaleNotice updatedAt={performance.updatedAt} error={performance.error} onRetry={performance.refetch} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s12,
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
  },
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
    gap: space.s8,
  },
  pressed: {
    opacity: 0.6,
  },
  /** Mendorong tombol mata ke tepi kanan, sejajar dengan kartu saldo Beranda. */
  spacer: {
    flex: 1,
  },
  footer: {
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
  staleChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingVertical: space.s4,
    paddingHorizontal: space.s8,
    borderRadius: radius.pill,
    backgroundColor: colors.amberTint,
  },
  composition: {
    padding: space.s16,
    gap: space.s12,
  },
  bar: {
    flexDirection: 'row',
    height: 10,
    gap: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.sunken,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: space.s16,
    rowGap: space.s8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
  },
});
