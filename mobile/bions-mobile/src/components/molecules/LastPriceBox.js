import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatPriceTimeWib } from '../../utils/datetime';
import { formatPrice } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';

/**
 * Kotak "Harga terakhir" di form order (frame I5). Persen harian tidak ditampilkan di sini:
 * guide §13.5 membatasinya ke layar Detail saham. Data lama ditandai teks "Data <jam>", tidak hanya warna.
 *
 * @param {object} props
 * @param {string|null} props.lastPrice
 * @param {string|null} props.observedAt
 * @param {boolean} props.isOld Harga terlambat (isPriceDelayed) atau muat ulang gagal.
 * @returns {JSX.Element}
 */
export default function LastPriceBox({ lastPrice, observedAt, isOld }) {
  const time = observedAt ? formatPriceTimeWib(observedAt) : null;
  return (
    <View style={styles.box}>
      <View style={styles.left}>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.lastPrice}
        </AppText>
        <AppText variant="bodyStrong">{formatPrice(lastPrice) ?? texts.notAvailable}</AppText>
      </View>
      {time ? (
        <AppText variant="caption" color={isOld ? colors.amber : colors.textSubtle}>
          {isOld ? texts.dataAt(time) : time}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    padding: space.s12,
    borderRadius: radius.r12,
    backgroundColor: colors.canvas,
  },
  left: {
    flex: 1,
    gap: space.s4,
  },
});
