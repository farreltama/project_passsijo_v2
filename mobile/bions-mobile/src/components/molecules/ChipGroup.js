import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Chip pilihan tunggal (komponen "Chip", frame I1/I14): tinggi 36, aktif teal/900 dengan teks putih tebal,
 * tidak aktif bergaris. Area tekan diperbesar ke 48 lewat hitSlop.
 *
 * @param {object} props
 * @param {string} props.label Label kelompok untuk pembaca layar.
 * @param {Array<{ key: string, label: string }>} props.items
 * @param {string} props.value
 * @param {(key: string) => void} props.onChange
 * @returns {JSX.Element}
 */
export default function ChipGroup({ label, items, value, onChange }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {items.map((item) => {
        const isActive = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            hitSlop={6}
            accessibilityRole="radio"
            accessibilityState={{ checked: isActive }}
            style={({ pressed }) => [
              styles.chip,
              isActive ? styles.active : styles.inactive,
              pressed && styles.pressed,
            ]}
          >
            <AppText variant={isActive ? 'label' : 'small'} color={isActive ? colors.onPrimary : colors.textMuted}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.s8,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.s16,
    borderRadius: radius.pill,
  },
  active: {
    backgroundColor: colors.tealDark,
  },
  inactive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.lineStrong,
  },
  pressed: {
    opacity: 0.7,
  },
});
