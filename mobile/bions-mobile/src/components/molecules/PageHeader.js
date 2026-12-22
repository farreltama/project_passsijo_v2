import { Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Header layar akar tab (frame I1/I11/I14): judul 18 tebal rata kiri, lonceng dengan jumlah belum dibaca.
 * Tinggi 56, padding 4/12/4/20.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {number} [props.unreadCount] 0 menyembunyikan penanda.
 * @param {() => void} [props.onPressNotifications] Tanpa ini lonceng tidak tampil (frame A6 Profil).
 * @param {{ icon: string, label: string, onPress: () => void }} [props.action] Ikon sebelum lonceng
 *   (frame C1: pensil "Tulis postingan").
 * @returns {JSX.Element}
 */
export default function PageHeader({ title, unreadCount, onPressNotifications, action }) {
  return (
    <View style={styles.bar}>
      <View style={styles.title}>
        <AppText variant="heading" numberOfLines={1} accessibilityLabel={title}>
          {title}
        </AppText>
      </View>
      {action ? (
        <Pressable
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Icon name={action.icon} size={24} />
        </Pressable>
      ) : null}
      {onPressNotifications ? (
        <Pressable
          onPress={onPressNotifications}
          accessibilityRole="button"
          accessibilityLabel={texts.notificationsLabel(unreadCount)}
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
        >
          <Icon name="bell" size={24} />
          {unreadCount > 0 ? (
            <View style={styles.count}>
              <AppText variant="captionStrong" color={colors.onPrimary}>
                {unreadCount > 99 ? '99+' : String(unreadCount)}
              </AppText>
            </View>
          ) : null}
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingVertical: space.s4,
    paddingLeft: space.s20,
    paddingRight: space.s12,
    backgroundColor: colors.surface,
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
  pressed: {
    opacity: 0.5,
  },
  count: {
    position: 'absolute',
    top: space.s4,
    right: space.s4,
    minWidth: 17,
    minHeight: 18,
    paddingHorizontal: space.s4,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.badge,
  },
});
