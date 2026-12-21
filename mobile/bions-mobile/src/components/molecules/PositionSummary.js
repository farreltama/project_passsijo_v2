import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { moneySign } from '../../utils/money';
import { formatLots } from '../../utils/orders';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import MoneyText from '../atoms/MoneyText';

/**
 * "Posisi Anda" di Detail saham (frame I3): jumlah lot, yang bisa dijual, nilai pasar, laba belum terealisasi.
 * Belum bisa ditekan: Portofolio dikerjakan di langkah 8.
 *
 * @param {object} props
 * @param {{ totalQuantity: number, sellableQuantity: number }} props.position
 * @param {{ marketValue: string, unrealizedProfitLoss: string } | null} props.holding Dari /performance.
 * @returns {JSX.Element}
 */
export default function PositionSummary({ position, holding }) {
  const sign = moneySign(holding?.unrealizedProfitLoss);
  const color = sign === 1 ? colors.gain : sign === -1 ? colors.loss : colors.textMuted;
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText variant="small" color={colors.textMuted}>
          {texts.yourPosition}
        </AppText>
        <AppText variant="small" color={colors.textSubtle}>
          {texts.positionLine(formatLots(position.totalQuantity), formatLots(position.sellableQuantity))}
        </AppText>
      </View>
      <View style={styles.value}>
        <MoneyText value={holding?.marketValue} variant="bodyStrong" />
        {holding ? (
          <View style={styles.pnl}>
            {sign === 1 || sign === -1 ? (
              <Icon name={sign === 1 ? 'caret-up-fill' : 'caret-down-fill'} size={14} color={color} />
            ) : null}
            <MoneyText value={holding.unrealizedProfitLoss} variant="small" color={color} signed />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
  value: {
    alignItems: 'flex-end',
    gap: space.s4,
  },
  pnl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
  },
});
