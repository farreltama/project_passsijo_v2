import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Judul bagian + tautan (komponen "Teks/Judul bagian"). Padding atas 16, bawah 8, samping 20.
 * Area tekan tautan diperbesar ke 48 lewat hitSlop.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {string} [props.linkLabel]
 * @param {() => void} [props.onPressLink]
 * @param {string} [props.meta] Teks kecil di kanan sebelum tautan (mis. "4 saham", frame I2).
 * @returns {JSX.Element}
 */
export default function SectionHeader({ title, linkLabel, onPressLink, meta }) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.flex}>
        <AppText variant="sectionTitle" numberOfLines={1}>
          {title}
        </AppText>
      </View>
      {meta ? (
        <AppText variant="small" color={colors.textSubtle}>
          {meta}
        </AppText>
      ) : null}
      {linkLabel && onPressLink ? (
        <Pressable
          onPress={onPressLink}
          hitSlop={15}
          accessibilityRole="link"
          accessibilityLabel={`${linkLabel}, ${title}`}
          style={({ pressed }) => pressed && styles.pressed}
        >
          <AppText variant="small" color={colors.link}>
            {linkLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingTop: space.s16,
    paddingBottom: space.s8,
    paddingHorizontal: space.s20,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.6,
  },
});
