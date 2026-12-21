import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Pilihan segmen (komponen "Tambah atau tarik", frame I17): latar sunken, padding 4, segmen aktif putih
 * dengan teks tebal. Segmen 40 + bingkai 4 = 48 (file v2: 36; dinaikkan untuk area tekan).
 *
 * @param {object} props
 * @param {string} props.label Label kelompok untuk pembaca layar.
 * @param {Array<{ key: string, label: string }>} props.items
 * @param {string} props.value
 * @param {(key: string) => void} props.onChange
 * @param {boolean} [props.disabled=false]
 * @returns {JSX.Element}
 */
export default function SegmentedControl({ label, items, value, onChange, disabled = false }) {
  return (
    <View style={styles.frame} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {items.map((item) => {
        const isActive = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => onChange(item.key)}
            disabled={disabled || isActive}
            hitSlop={{ top: space.s4, bottom: space.s4 }}
            accessibilityRole="radio"
            accessibilityState={{ selected: isActive, disabled }}
            accessibilityLabel={item.label}
            style={({ pressed }) => [styles.segment, isActive && styles.active, pressed && styles.pressed]}
          >
            <AppText variant={isActive ? 'label' : 'small'} color={isActive ? colors.text : colors.textMuted}>
              {item.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    flexDirection: 'row',
    gap: space.s4,
    padding: space.s4,
    borderRadius: radius.r12,
    backgroundColor: colors.sunken,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.r8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  active: {
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
});
