import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Baris yang membuka layar atau lembar lain (mis. "Aturan perdagangan", frame I3b): judul 15,
 * keterangan 13, panah kanan 20. Tinggi minimal 76.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.subtitle]
 * @param {() => void} props.onPress
 * @returns {JSX.Element}
 */
export default function LinkRow({ title, subtitle, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText>{title}</AppText>
        {subtitle ? (
          <AppText variant="small" color={colors.textSubtle}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <Icon name="caret-right" size={20} color={colors.textSubtle} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  pressed: {
    backgroundColor: colors.canvas,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
