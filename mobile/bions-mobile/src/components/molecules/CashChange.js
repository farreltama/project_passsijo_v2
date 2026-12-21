import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatRupiah } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import Skeleton from '../atoms/Skeleton';

/**
 * Kas sebelum → sesudah (komponen "Sebelum sesudah", frame I17): kotak canvas, dua kolom, panah di tengah.
 *
 * @param {object} props
 * @param {string} props.beforeLabel
 * @param {string|null} props.before String uang dari server.
 * @param {string} props.afterLabel
 * @param {string|null} props.after Null: belum ada jumlah, tampil "—".
 * @param {boolean} [props.isLoading=false]
 * @returns {JSX.Element}
 */
export default function CashChange({ beforeLabel, before, afterLabel, after, isLoading = false }) {
  return (
    <View style={styles.box}>
      <Column label={beforeLabel} value={formatRupiah(before)} isLoading={isLoading} />
      <Icon name="caret-right" size={16} color={colors.textSubtle} />
      <Column label={afterLabel} value={formatRupiah(after)} isLoading={isLoading} />
    </View>
  );
}

function Column({ label, value, isLoading }) {
  return (
    <View style={styles.column} accessible accessibilityLabel={`${label}: ${value ?? texts.notAvailable}`}>
      <AppText variant="caption" color={colors.textSubtle}>
        {label}
      </AppText>
      {isLoading ? (
        <Skeleton width="90%" height={22} />
      ) : (
        <AppText variant="bodyStrong" fit>
          {value ?? '—'}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    padding: space.s16,
    borderRadius: radius.r12,
    backgroundColor: colors.canvas,
  },
  column: {
    flex: 1,
    gap: space.s4,
  },
});
