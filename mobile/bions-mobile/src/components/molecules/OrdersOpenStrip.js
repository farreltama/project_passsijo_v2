import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { formatRupiah, toCents } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Strip ringkasan di atas daftar order: "8 order terbuka · Dana ditahan Rp…". Ketuk → saringan Terbuka.
 * Jumlah untuk seluruh run dari `counts` GET /orders; dana ditahan dari GET /accounts/{id}/cash (tidak tampil
 * bila nol, belum dimuat, atau saldo sedang disembunyikan).
 *
 * @param {object} props
 * @param {number} props.openCount
 * @param {string|null} props.held `reservedForBuyOrders`
 * @param {() => void} props.onPress
 * @returns {JSX.Element}
 */
export default function OrdersOpenStrip({ openCount, held, onPress }) {
  const heldCents = toCents(held);
  const heldText = heldCents !== null && heldCents > 0n ? formatRupiah(held) : null;
  const label = [texts.ordersOpenSummary(openCount), heldText ? `${texts.heldShort} ${heldText}` : null]
    .filter(Boolean)
    .join(', ');

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={texts.ordersOpenSummaryHint}
      style={({ pressed }) => [styles.strip, pressed && styles.pressed]}
    >
      <Icon name="hourglass-medium" size={18} color={colors.tealDark} />
      <View style={styles.flex}>
        <AppText variant="label">{texts.ordersOpenSummary(openCount)}</AppText>
        {heldText ? (
          <AppText variant="caption" color={colors.textMuted}>
            {`${texts.heldShort} ${heldText}`}
          </AppText>
        ) : null}
      </View>
      <Icon name="caret-right" size={16} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  strip: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingHorizontal: space.s16,
    borderRadius: radius.r16,
    backgroundColor: colors.tealTint,
  },
  pressed: {
    opacity: 0.85,
  },
  flex: {
    flex: 1,
    gap: 2,
  },
});
