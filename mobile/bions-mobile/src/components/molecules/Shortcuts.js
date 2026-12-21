import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Baris pintasan (frame H1): lingkaran 52 dengan ikon 24, label 12 di bawahnya.
 * Lebar tiap item 88; pada 360 dp label boleh dua baris (frame R1).
 *
 * @param {object} props
 * @param {Array<{ key: string, label: string, icon: string, onPress: () => void }>} props.items
 * @returns {JSX.Element}
 */
export default function Shortcuts({ items }) {
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <Pressable
          key={item.key}
          onPress={item.onPress}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          style={({ pressed }) => [styles.item, pressed && styles.pressed]}
        >
          <View style={styles.circle}>
            <Icon name={item.icon} size={24} color={colors.tealDark} />
          </View>
          <AppText variant="caption" align="center" numberOfLines={2}>
            {item.label}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.s8,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  item: {
    flex: 1,
    maxWidth: 88,
    alignItems: 'center',
    gap: space.s8,
  },
  pressed: {
    opacity: 0.6,
  },
  circle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.tealTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
