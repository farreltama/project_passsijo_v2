import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Pilihan periode grafik (frame I3): kontrol segmen di latar kanvas, segmen aktif putih dengan bayangan.
 * Tinggi segmen 40 di dalam bingkai; hitSlop 4 atas-bawah membuat area tekan 48.
 *
 * @param {object} props
 * @param {Array<{ key: string, label: string }>} props.options
 * @param {string} props.value
 * @param {(key: string) => void} props.onChange
 * @param {string} props.accessibilityLabel
 * @returns {JSX.Element}
 */
export default function PeriodSelector({ options, value, onChange, accessibilityLabel }) {
  return (
    <View style={styles.frame} accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {options.map((option) => {
        const isActive = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            hitSlop={{ top: space.s4, bottom: space.s4 }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={[styles.segment, isActive && styles.active]}
          >
            <AppText variant={isActive ? 'label' : 'small'} color={isActive ? colors.text : colors.textSubtle}>
              {option.label}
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
    backgroundColor: colors.canvas,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.r8,
  },
  active: {
    backgroundColor: colors.surface,
    ...Platform.select({
      ios: { shadowColor: colors.text, shadowOpacity: 0.1, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 1 },
    }),
  },
});
