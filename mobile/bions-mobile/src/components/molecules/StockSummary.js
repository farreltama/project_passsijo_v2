import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatPriceTimeWib } from '../../utils/datetime';
import { formatPrice } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

const CHANGE_STYLE = {
  1: { color: colors.gain, icon: 'caret-up-fill' },
  [-1]: { color: colors.loss, icon: 'caret-down-fill' },
  0: { color: colors.textMuted, icon: null },
};

/**
 * Ringkasan harga (frame I3): nama, harga terakhir 28, perubahan di hari bursa terakhir, jam data.
 * Saat data lama (offline/terlambat), jam ditulis "Data 14.05 WIB" dengan warna amber (frame S4).
 *
 * @param {object} props
 * @param {string} props.name
 * @param {string|null} props.lastPrice
 * @param {{ sign: 1|-1|0, absolute: string, percent: string } | null} props.change Dari dayChange().
 * @param {string} props.changeDay "hari ini", atau tanggal hari bursa terakhir.
 * @param {string|null} props.observedAt
 * @param {boolean} props.isOld Data lama: harga terlambat (isPriceDelayed) atau muat ulang gagal.
 * @returns {JSX.Element}
 */
export default function StockSummary({ name, lastPrice, change, changeDay, observedAt, isOld }) {
  const time = observedAt ? formatPriceTimeWib(observedAt) : '';
  const style = change ? CHANGE_STYLE[change.sign] : null;
  return (
    <View style={styles.wrapper}>
      <AppText variant="small" color={colors.textSubtle} numberOfLines={1}>
        {name}
      </AppText>
      <AppText variant="figure">{formatPrice(lastPrice) ?? texts.notAvailable}</AppText>
      <View style={styles.changeRow}>
        {change ? (
          <View style={styles.change}>
            {style.icon ? <Icon name={style.icon} size={14} color={style.color} /> : null}
            <AppText variant="small" color={style.color}>
              {`${change.absolute} (${change.percent})`}
            </AppText>
            <AppText variant="small" color={colors.textSubtle}>
              {changeDay}
            </AppText>
          </View>
        ) : (
          <View style={styles.change}>
            <AppText variant="small" color={colors.textSubtle}>
              {texts.changeNotAvailable}
            </AppText>
          </View>
        )}
        {time ? (
          <View style={styles.time}>
            <Icon name="clock" size={12} color={isOld ? colors.amber : colors.textSubtle} />
            <AppText variant="caption" color={isOld ? colors.amber : colors.textSubtle}>
              {isOld ? texts.dataAt(time) : time}
            </AppText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s4,
    paddingTop: space.s16,
    paddingBottom: space.s8,
    paddingHorizontal: space.s20,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.s8,
  },
  change: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: space.s4,
  },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
  },
});
