import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatRupiah } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';

/**
 * Ringkasan form order (frame I5/I12a "Ringkasan", S6): daya beli (Beli) atau saham yang bisa dijual
 * (Jual), nilai order, estimasi biaya.
 * Biaya tidak dihitung di app (tarif tidak boleh di-hardcode, guide §13.4); angkanya ada di Tinjau.
 *
 * @param {object} props
 * @param {'BUY'|'SELL'} [props.side='BUY']
 * @param {string|null} [props.buyingPower] Beli.
 * @param {string|null} [props.sellableText] Jual: mis. "10 lot (settled)"; null bila belum dimuat.
 * @param {string|null} props.value Nilai order = lembar × harga limit.
 * @param {boolean} props.isOverLimit Nilai melebihi daya beli atau batas: angka merah + pesan di isian Jumlah.
 * @returns {JSX.Element}
 */
export default function OrderSummary({ side = 'BUY', buyingPower, sellableText, value, isOverLimit }) {
  const isSell = side === 'SELL';
  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        {isSell ? (
          <Row label={texts.sellableLabel} value={sellableText ?? texts.notAvailable} />
        ) : (
          <Row label={texts.buyingPower} value={formatRupiah(buyingPower) ?? texts.notAvailable} />
        )}
        <View style={styles.valueRow}>
          <Row
            label={texts.orderValue}
            value={formatRupiah(value) ?? formatRupiah('0.00')}
            strong
            color={isOverLimit ? colors.loss : colors.text}
          />
        </View>
        <Row label={texts.feeEstimate} value={texts.feeAtReview} color={colors.textSubtle} />
      </View>
      <View style={styles.note}>
        <AppText variant="caption" color={colors.textSubtle}>
          {isSell ? texts.sellHoldNote : texts.holdNote}
        </AppText>
      </View>
    </View>
  );
}

function Row({ label, value, strong = false, color = colors.text }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={styles.label}>
        <AppText color={colors.textSubtle}>{label}</AppText>
      </View>
      <AppText variant={strong ? 'bodyStrong' : 'body'} align="right" color={color}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s8,
  },
  /** Ringkasan dibedakan dari isian dengan latar abu muda (canvas), tanpa garis luar. */
  card: {
    paddingHorizontal: space.s16,
    paddingVertical: space.s4,
    borderRadius: radius.r16,
    backgroundColor: colors.canvas,
  },
  note: {
    paddingHorizontal: space.s4,
  },
  valueRow: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.line,
    paddingVertical: space.s8,
  },
  row: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s8,
  },
  label: {
    flex: 1,
  },
});
