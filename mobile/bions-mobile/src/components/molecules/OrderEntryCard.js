import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatInteger, formatPrice, priceChange } from '../../utils/money';
import { texts } from '../../utils/texts';
import StepperField from './StepperField';

/** Pilihan cepat jumlah lot; "Maks" ditambahkan bila bisa dihitung. */
const LOT_PRESETS = ['1', '5', '10'];

/** "5500" → "5.500" untuk tampilan isian. */
const priceDisplay = (digits) => (digits ? formatPrice(`${digits}.00`, { cents: false }) : '');

/**
 * Kartu isian harga limit dan jumlah lot di form order (frame I5). Dipisah dari layar supaya layar tetap
 * ringkas; semua nilai tetap string dan validasi tetap di layar (utils/orderValidation).
 *
 * @param {object} props
 * @param {'BUY'|'SELL'} props.side
 * @param {string} props.priceDigits Harga limit dalam rupiah bulat, mis. "5600".
 * @param {string} props.lotsDigits
 * @param {number} props.lotSize
 * @param {string|null} props.lastPrice Harga terakhir (string uang server).
 * @param {string|null} props.maxLots Lot terbanyak untuk "Maks", atau null.
 * @param {string|null} props.tickText Kelipatan harga terformat, mis. "25".
 * @param {string|null} props.range Rentang harga yang berlaku, dari texts.priceRangeFor().
 * @param {string|null} props.priceError
 * @param {string|null} props.lotsError
 * @param {(text: string) => void} props.onChangePrice
 * @param {(direction: 1|-1) => void} props.onStepPrice
 * @param {(text: string) => void} props.onChangeLots
 * @param {(direction: 1|-1) => void} props.onStepLots
 * @returns {JSX.Element}
 */
export default function OrderEntryCard({
  side,
  priceDigits,
  lotsDigits,
  lotSize,
  lastPrice,
  maxLots,
  tickText,
  range,
  priceError,
  lotsError,
  onChangePrice,
  onStepPrice,
  onChangeLots,
  onStepLots,
}) {
  const lastDigits = lastPrice ? String(lastPrice).split('.')[0] : null;
  const versusLast = priceDigits && lastPrice ? priceChange(`${priceDigits}.00`, lastPrice) : null;
  let priceAside = null;
  if (versusLast) priceAside = versusLast.sign === 0 ? texts.limitAtLast : texts.limitVsLast(versusLast.percent);

  const lots = lotsDigits ? Number(lotsDigits) : 0;
  const lotPresets = LOT_PRESETS.map((value) => ({ key: value, label: value, value }));
  if (maxLots && !LOT_PRESETS.includes(maxLots)) {
    lotPresets.push({ key: 'max', label: texts.maxLotsChip(formatInteger(Number(maxLots))), value: maxLots });
  }

  let lotsHelp = texts.lotsHelpEmpty(lotSize);
  if (maxLots) {
    const shown = formatInteger(Number(maxLots));
    lotsHelp = side === 'SELL' ? texts.sellMaxHelp(shown) : texts.buyMaxHelp(shown);
  }

  return (
    <View style={styles.card}>
      <StepperField
        label={texts.limitPriceLabel}
        aside={priceAside}
        value={priceDisplay(priceDigits)}
        onChangeText={onChangePrice}
        onDecrease={() => onStepPrice(-1)}
        onIncrease={() => onStepPrice(1)}
        unit={texts.perShare}
        presets={
          lastDigits && lastDigits !== '0'
            ? [
                {
                  key: 'last',
                  label: texts.lastPriceChip,
                  isActive: priceDigits === lastDigits,
                  onPress: () => onChangePrice(lastDigits),
                },
              ]
            : []
        }
        presetsLabel={texts.pricePresets}
        help={texts.priceRuleHelp(tickText, range)}
        error={priceError}
      />

      <View style={styles.rule} />

      <StepperField
        label={texts.quantityLabel}
        aside={lots > 0 ? texts.lotsInShares(formatInteger(lots * lotSize)) : null}
        value={lotsDigits}
        onChangeText={onChangeLots}
        onDecrease={() => onStepLots(-1)}
        onIncrease={() => onStepLots(1)}
        unit={texts.lotUnit}
        presets={lotPresets.map((preset) => ({
          key: preset.key,
          label: preset.label,
          isActive: lotsDigits === preset.value,
          onPress: () => onChangeLots(preset.value),
        }))}
        presetsLabel={texts.lotPresets}
        help={lotsHelp}
        error={lotsError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.s16,
    padding: space.s16,
    borderRadius: radius.r16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  rule: {
    height: 1,
    backgroundColor: colors.line,
  },
});
