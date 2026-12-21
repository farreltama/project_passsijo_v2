import { StyleSheet, Switch, View } from 'react-native';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Baris saklar (frame A9): judul 15, keterangan 13, saklar di kanan. Saklar nonaktif tampil pudar dan
 * keterangannya menjelaskan alasannya (mis. "Belum tersedia.", "Wajib").
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {boolean} props.value
 * @param {(next: boolean) => void} props.onValueChange
 * @param {boolean} [props.disabled=false]
 * @returns {JSX.Element}
 */
export default function SwitchRow({ title, subtitle, value, onValueChange, disabled = false }) {
  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <AppText color={disabled ? colors.textSubtle : colors.text}>{title}</AppText>
        {subtitle ? (
          <AppText variant="small" color={colors.textSubtle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
        trackColor={{ false: colors.lineStrong, true: colors.tealDark }}
        thumbColor={colors.surface}
        ios_backgroundColor={colors.lineStrong}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  /** Frame A9: baris 12/20 (min 56), jarak 16. */
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s16,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
    backgroundColor: colors.surface,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
