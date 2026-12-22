import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Satu pilihan radio.
 * - `plain` (frame C3 "Laporkan postingan"): lingkaran + teks, baris setinggi 48.
 * - `card` (frame A4 "Profil risiko"): kotak bergaris; terpilih = garis tebal teal + latar tealTint + radio terisi.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.selected
 * @param {() => void} props.onPress
 * @param {'plain'|'card'} [props.variant='plain']
 * @param {boolean} [props.disabled=false]
 * @returns {JSX.Element}
 */
export default function RadioRow({ label, selected, onPress, variant = 'plain', disabled = false }) {
  const isCard = variant === 'card';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.row,
        isCard && styles.card,
        isCard && selected && styles.cardSelected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.circle, selected && styles.circleSelected]}>
        {selected ? <View style={styles.dot} /> : null}
      </View>
      <View style={styles.text}>
        <AppText color={disabled ? colors.textSubtle : colors.text}>{label}</AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: minTouchSize,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
  },
  card: {
    minHeight: 56,
    paddingVertical: space.s12,
    paddingHorizontal: space.s16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.r12,
    backgroundColor: colors.surface,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: colors.tealDark,
    backgroundColor: colors.tealTint,
  },
  pressed: {
    opacity: 0.7,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.textSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSelected: {
    borderColor: colors.tealDark,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.tealDark,
  },
  text: {
    flex: 1,
  },
});
