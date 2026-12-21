import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatWhenWib } from '../../utils/datetime';
import { formatPrice } from '../../utils/money';
import { formatLots } from '../../utils/orders';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import OrderStatusBadge from '../atoms/OrderStatusBadge';

/**
 * Baris daftar order (frame I14): sisi + kode, "8 lot, limit 5.500,00. Terisi 2 lot", waktu, badge status.
 * Status selalu ikon + teks. Ditekan membuka Detail order.
 *
 * @param {object} props
 * @param {import('../../services/orderService').OrderSummary & { queuedAt?: string|null, terminalReasonCode?: string|null }} props.order
 * @param {(order: any) => void} props.onPress
 * @returns {JSX.Element}
 */
export default function OrderRow({ order, onPress }) {
  const title = `${texts.orderSide(order.side)} ${order.symbol}`;
  const parts = [texts.orderLine(formatLots(order.quantity), formatPrice(order.limitPrice) ?? texts.notAvailable)];
  if (order.status === 'PARTIALLY_FILLED' && order.filledQuantity > 0) {
    parts.push(texts.orderFilledPart(formatLots(order.filledQuantity)));
  }
  const reason = order.status === 'REJECTED' ? texts.orderReason[order.terminalReasonCode] : null;
  if (reason) parts.push(reason);
  const line = parts.join('. ');
  const sentIso = order.submittedAt ?? order.queuedAt ?? null;
  const when = sentIso ? formatWhenWib(sentIso, texts.todayAt) : '';

  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={[title, line, when].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="small" color={colors.textSubtle}>
          {line}
        </AppText>
        {when ? (
          <AppText variant="caption" color={colors.textSubtle}>
            {when}
          </AppText>
        ) : null}
      </View>
      <OrderStatusBadge status={order.status} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.canvas,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
