import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, space } from '../../theme';
import { formatPrice } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Baris saham (komponen "Pantau=Tanpa/Ya", tinggi 68). Dipakai di Pantauan Beranda dan Pasar.
 * Tanpa persen harian: keputusan 6C, persen hanya di Detail saham (guide §13.5).
 * Ditekan membuka Detail saham. Bila `watch` diisi, ada tombol bintang 44 di kanan (frame I1).
 *
 * @param {object} props
 * @param {{ instrumentId: number, symbol: string, name: string, quote: { lastPrice: string|null }|null }} props.item
 * @param {(item: any) => void} props.onPress
 * @param {{ isSaved: boolean, isBusy: boolean, onToggle: () => void }} [props.watch]
 * @returns {JSX.Element}
 */
export default function StockRow({ item, onPress, watch }) {
  const price = formatPrice(item.quote?.lastPrice);
  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`${item.symbol}, ${item.name}, ${price ?? texts.priceNotAvailable}`}
        style={({ pressed }) => [styles.row, watch && styles.rowWithWatch, pressed && styles.pressed]}
      >
        <View style={styles.identity}>
          <AppText variant="label" numberOfLines={1}>
            {item.symbol}
          </AppText>
          <AppText variant="small" color={colors.textSubtle} numberOfLines={1}>
            {item.name}
          </AppText>
        </View>
        {price ? (
          <AppText align="right">{price}</AppText>
        ) : (
          <AppText variant="small" color={colors.textSubtle} align="right">
            {texts.priceNotAvailable}
          </AppText>
        )}
      </Pressable>
      {watch ? (
        <Pressable
          onPress={watch.onToggle}
          disabled={watch.isBusy}
          accessibilityRole="button"
          accessibilityLabel={texts.watchToggle(watch.isSaved, item.symbol)}
          accessibilityState={{ selected: watch.isSaved, busy: watch.isBusy }}
          style={({ pressed }) => [styles.star, pressed && styles.starPressed]}
        >
          {watch.isBusy ? (
            <ActivityIndicator color={colors.tealDark} />
          ) : (
            <Icon
              name={watch.isSaved ? 'star-fill' : 'star'}
              size={24}
              color={watch.isSaved ? colors.primary : colors.textMuted}
            />
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  row: {
    flex: 1,
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  rowWithWatch: {
    paddingRight: space.s4,
  },
  pressed: {
    backgroundColor: colors.canvas,
  },
  identity: {
    flex: 1,
    gap: space.s4,
  },
  star: {
    width: minTouchSize,
    height: minTouchSize,
    marginRight: space.s8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starPressed: {
    opacity: 0.5,
  },
});
