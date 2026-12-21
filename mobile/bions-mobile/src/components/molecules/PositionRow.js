import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatDateWib } from '../../utils/datetime';
import { formatPrice, formatRupiah, moneySign } from '../../utils/money';
import { formatLots } from '../../utils/orders';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';
import Icon from '../atoms/Icon';

/**
 * Baris posisi (frame I11 "Posisi"): kode, lot dan yang bisa dijual, rata-rata; nilai pasar, laba/rugi
 * belum terealisasi (tanda + ikon arah, tidak hanya warna), harga terakhir. Aksi: Lihat saham.
 * Tombol Jual tidak ditampilkan: Jual ditunda di MVP (guide §1.1).
 *
 * @param {object} props
 * @param {import('../../services/accountService').Position} props.position
 * @param {import('../../services/accountService').Holding|null} props.holding Nilai dari /performance.
 * @param {() => void} props.onViewStock
 * @param {() => void} props.onSell Ke form Jual (frame I11 tombol "Jual").
 * @returns {JSX.Element}
 */
export default function PositionRow({ position, holding, onViewStock, onSell }) {
  const pnl = holding?.unrealizedProfitLoss ?? null;
  const sign = moneySign(pnl);
  const pnlColor = sign === 1 ? colors.gain : sign === -1 ? colors.loss : colors.textMuted;
  const pnlIcon = sign === 1 ? 'caret-up-fill' : sign === -1 ? 'caret-down-fill' : null;
  const average = formatPrice(position.averageCost);
  const price = formatPrice(holding?.price);
  const pendingBuys = (position.pendingSettlements ?? []).filter((item) => item.side === 'BUY');

  return (
    <View style={styles.row}>
      <View style={styles.top}>
        <View style={styles.left}>
          <AppText variant="label">{position.symbol}</AppText>
          <AppText variant="small" color={colors.textSubtle}>
            {texts.positionLine(formatLots(position.totalQuantity), formatLots(position.sellableQuantity))}
          </AppText>
          {average ? (
            <AppText variant="small" color={colors.textSubtle}>
              {texts.averagePrice(average)}
            </AppText>
          ) : null}
        </View>
        <View style={styles.right}>
          <AppText variant="bodyStrong" align="right">
            {formatRupiah(holding?.marketValue) ?? texts.notAvailable}
          </AppText>
          {sign !== null ? (
            <View style={styles.change}>
              {pnlIcon ? <Icon name={pnlIcon} size={14} color={pnlColor} /> : null}
              <AppText variant="small" color={pnlColor}>
                {formatRupiah(pnl, { signed: true })}
              </AppText>
            </View>
          ) : null}
          {price ? (
            <AppText variant="caption" color={colors.textSubtle} align="right">
              {texts.priceLine(price)}
            </AppText>
          ) : null}
        </View>
      </View>
      {pendingBuys.map((item) => (
        <AppText key={`${item.dueAt}-${item.quantity}`} variant="caption" color={colors.amber}>
          {texts.pendingSettle(formatLots(item.quantity), formatDateWib(item.dueAt))}
        </AppText>
      ))}
      {/* Frame I11: Jual (garis merah) dan Lihat saham (garis teal) berdampingan, jarak 12. */}
      <View style={styles.actions}>
        <Button
          flex
          variant="danger"
          title={texts.sell}
          accessibilityLabel={`${texts.sell} ${position.symbol}`}
          onPress={onSell}
        />
        <Button
          flex
          variant="secondary"
          title={texts.viewStock}
          accessibilityLabel={`${texts.viewStock} ${position.symbol}`}
          onPress={onViewStock}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space.s12,
    paddingTop: space.s12,
    paddingBottom: space.s16,
    paddingHorizontal: space.s20,
  },
  top: {
    flexDirection: 'row',
    gap: space.s12,
  },
  left: {
    flex: 1,
    gap: space.s4,
  },
  right: {
    alignItems: 'flex-end',
    gap: space.s4,
  },
  actions: {
    flexDirection: 'row',
    gap: space.s12,
  },
  change: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
  },
});
