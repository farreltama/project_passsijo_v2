import { Pressable, StyleSheet, View } from 'react-native';
import { colors, headerHeight, minTouchSize, radius, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Header layar. Dua gaya dari file v2:
 * - `center` (frame A2): judul tebal di tengah.
 * - `stack` ("Navigasi/Header tumpuk", frame I3): judul semi-bold rata kiri setelah tombol kembali,
 *   dengan aksi ikon di kanan (mis. bintang pantauan).
 * Dipakai sebagai pengganti header bawaan navigator supaya label Simulasi berada di atas header.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {() => void} [props.onBack] Bila ada, tampilkan tombol kembali.
 * @param {'caret-left'|'x'} [props.backIcon='caret-left'] `x` untuk layar tugas seperti form order (frame I5).
 * @param {string} [props.backLabel=texts.back] Label pembaca layar tombol kembali.
 * @param {'center'|'stack'} [props.variant='center']
 * @param {{ icon?: string, text?: string, label: string, onPress: () => void, disabled?: boolean, primary?: boolean }} [props.rightAction]
 *   Ikon, atau teks tautan (mis. "Ubah" di frame I7). `primary`: kapsul oranye kecil (frame C4 "Posting").
 * @returns {JSX.Element}
 */
export default function AppHeader({
  title,
  onBack,
  backIcon = 'caret-left',
  backLabel = texts.back,
  variant = 'center',
  rightAction,
}) {
  const isStack = variant === 'stack';
  return (
    <View style={[styles.bar, isStack && styles.stackBar]}>
      <View style={isStack ? null : styles.side}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          >
            <Icon name={backIcon} size={24} />
          </Pressable>
        ) : null}
      </View>
      <View style={styles.title}>
        <AppText
          variant={isStack ? 'sectionTitle' : 'headerTitle'}
          align={isStack ? 'left' : 'center'}
          numberOfLines={1}
        >
          {title}
        </AppText>
      </View>
      <View style={isStack ? null : [styles.side, styles.sideRight]}>
        {rightAction ? (
          <Pressable
            onPress={rightAction.onPress}
            disabled={rightAction.disabled}
            accessibilityRole="button"
            accessibilityLabel={rightAction.label}
            accessibilityState={{ disabled: Boolean(rightAction.disabled) }}
            style={({ pressed }) => [
              rightAction.text ? styles.textButton : styles.iconButton,
              (pressed || rightAction.disabled) && styles.pressed,
            ]}
          >
            {rightAction.text && rightAction.primary ? (
              <View style={styles.pill}>
                <AppText variant="label" color={colors.onPrimary}>
                  {rightAction.text}
                </AppText>
              </View>
            ) : rightAction.text ? (
              <AppText color={colors.link}>{rightAction.text}</AppText>
            ) : (
              <Icon name={rightAction.icon} size={24} />
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: space.s4,
  },
  stackBar: {
    gap: space.s4,
  },
  /** Lebar minimum sama di kiri dan kanan supaya judul di tengah; kapsul "Posting" boleh lebih lebar. */
  side: {
    minWidth: minTouchSize + space.s4,
    alignItems: 'flex-start',
  },
  sideRight: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
  },
  iconButton: {
    width: minTouchSize,
    height: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textButton: {
    minWidth: minTouchSize,
    height: minTouchSize,
    paddingHorizontal: space.s12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: space.s16,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
  },
  pressed: {
    opacity: 0.5,
  },
});
