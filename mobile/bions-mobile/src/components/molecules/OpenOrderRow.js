import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatPrice } from '../../utils/money';
import { formatLots } from '../../utils/orders';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import OrderStatusBadge from '../atoms/OrderStatusBadge';

/**
 * Baris order terbuka (frame H1): "Beli BNSA", "1 lot, limit 5.350,00", badge status.
 * Ditekan membuka Detail order.
 *
 * @param {object} props
 * @param {import('../../services/orderService').OrderSummary} props.order
 * @param {(order: import('../../services/orderService').OrderSummary) => void} props.onPress
 * @returns {JSX.Element}
 */
export default function OpenOrderRow({ order, onPress }) {
  const title = `${texts.orderSide(order.side)} ${order.symbol}`;
  const line = texts.orderLine(formatLots(order.quantity), formatPrice(order.limitPrice) ?? texts.notAvailable);
  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${line}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="small" color={colors.textSubtle} numberOfLines={1}>
          {line}
        </AppText>
      </View>
      <OrderStatusBadge status={order.status} />
      <Icon name="caret-right" size={16} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  pressed: {
    backgroundColor: colors.canvas,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
