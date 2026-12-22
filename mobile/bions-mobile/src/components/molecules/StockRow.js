import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import { TRADING_STATUS_LABEL } from '../../utils/market';
import { formatPrice } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Baris saham (komponen "Pantau=Tanpa/Ya", tinggi 68). Dipakai di Pantauan Beranda dan Pasar.
 * Tanpa persen harian: keputusan 6C, persen hanya di Detail saham (guide §13.5).
 * Ditekan membuka Detail saham. Bila `watch` diisi, ada tombol bintang 44 di kanan (frame I1).
 * Mode Pasar (`market`): harga berangka tabular, persen harian di bawah harga (keputusan pemilik
 * 22 Des 2026), label kuning untuk saham disuspensi/dihentikan, dan ikon jam bila harga basi.
 *
 * @param {object} props
 * @param {{ instrumentId: number, symbol: string, name: string, quote: { lastPrice: string|null }|null }} props.item
 * @param {(item: any) => void} props.onPress
 * @param {{ isSaved: boolean, isBusy: boolean, onToggle: () => void }} [props.watch]
 * @param {boolean} [props.market=false]
 * @param {{ sign: 1|-1|0, percent: string }|null} [props.change] Dari priceChange(); null = tidak tampil.
 * @returns {JSX.Element}
 */
export default function StockRow({ item, onPress, watch, market = false, change = null }) {
  const price = formatPrice(item.quote?.lastPrice);
  const tradingStatus = item.quote?.tradingStatus;
  const isPaused =
    market && (item.status === 'SUSPENDED' || tradingStatus === 'SUSPENDED' || tradingStatus === 'HALTED');
  const pausedLabel = isPaused ? TRADING_STATUS_LABEL[tradingStatus === 'HALTED' ? 'HALTED' : 'SUSPENDED'] : null;
  const isStale = market && Boolean(item.quote?.isStale);
  const changeColor = change?.sign === 1 ? colors.gain : change?.sign === -1 ? colors.loss : colors.textSubtle;
  const label = [
    item.symbol,
    item.name,
    price ?? texts.priceNotAvailable,
    change?.percent,
    pausedLabel,
    isStale ? texts.marketPriceStale : null,
  ]
    .filter(Boolean)
    .join(', ');
  return (
    <View style={styles.wrapper}>
      <Pressable
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={label}
        style={({ pressed }) => [styles.row, watch && styles.rowWithWatch, pressed && styles.pressed]}
      >
        <View style={styles.identity}>
          <View style={styles.symbolRow}>
            <AppText variant="label" numberOfLines={1}>
              {item.symbol}
            </AppText>
            {pausedLabel ? (
              <View style={styles.paused}>
                <AppText variant="captionStrong" color={colors.amber}>
                  {pausedLabel}
                </AppText>
              </View>
            ) : null}
          </View>
          <AppText variant="small" color={colors.textSubtle} numberOfLines={1}>
            {item.name}
          </AppText>
        </View>
        <View style={styles.priceCol}>
          {price ? (
            <View style={styles.priceRow}>
              {isStale ? <Icon name="clock-counter-clockwise" size={14} color={colors.amber} /> : null}
              <AppText align="right" tabular={market} color={isPaused ? colors.textSubtle : colors.text}>
                {price}
              </AppText>
            </View>
          ) : (
            <AppText variant="small" color={colors.textSubtle} align="right">
              {texts.priceNotAvailable}
            </AppText>
          )}
          {change ? (
            <AppText variant="captionStrong" color={changeColor} align="right" tabular>
              {change.percent}
            </AppText>
          ) : null}
        </View>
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
  symbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  paused: {
    paddingVertical: 1,
    paddingHorizontal: space.s8,
    borderRadius: radius.r8,
    backgroundColor: colors.amberTint,
  },
  priceCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
