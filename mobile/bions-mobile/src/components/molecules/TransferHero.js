import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatRupiah } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Ringkasan teratas Tinjau dana (frame I17b), sejajar dengan ringkasan Tinjau order: ikon + jenis transfer,
 * nominal besar, lalu penjelasan bahwa ini uang virtual. Judul berbentuk pertanyaan dibacakan pembaca layar.
 *
 * @param {object} props
 * @param {'TOP_UP'|'WITHDRAW'} props.direction
 * @param {string} props.amount String uang server, mis. "1000000.00".
 * @param {number|null} props.runNumber Nomor run milik akun, bukan ID run.
 * @returns {JSX.Element}
 */
export default function TransferHero({ direction, amount, runNumber }) {
  const isTopUp = direction === 'TOP_UP';
  const amountText = formatRupiah(amount);

  return (
    <View style={styles.card}>
      <View
        style={styles.titleRow}
        accessible
        accessibilityRole="header"
        accessibilityLabel={texts.transferConfirmTitle(direction, amountText)}
      >
        <View style={styles.circle}>
          <Icon name={isTopUp ? 'plus' : 'minus'} size={20} color={colors.tealDark} />
        </View>
        <AppText variant="label" color={colors.textMuted}>
          {isTopUp ? texts.topUpLabel : texts.withdrawLabel}
        </AppText>
      </View>
      <AppText variant="figure" fit>
        {amountText}
      </AppText>
      <View style={styles.rule} />
      <AppText variant="small" color={colors.textMuted}>
        {texts.transferConfirmBody(direction, runNumber)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.s8,
    padding: space.s16,
    borderRadius: radius.r16,
    backgroundColor: colors.canvas,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.tealTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rule: {
    height: 1,
    marginVertical: space.s4,
    backgroundColor: colors.line,
  },
});
