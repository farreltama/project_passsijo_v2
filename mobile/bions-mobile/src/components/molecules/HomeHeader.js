import { Image, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Avatar from '../atoms/Avatar';
import Icon from '../atoms/Icon';

const logoMark = require('../../../assets/bions-logo-mark.png');

/**
 * Header Beranda (frame H1): logo, sapaan, akun dan run aktif, lonceng, avatar.
 * Tinggi 60, padding 8/12/8/20, jarak 12.
 *
 * @param {object} props
 * @param {string} props.name Nama yang disapa.
 * @param {string|null} props.accountLine Mis. "Akun Simulasi Budi, Run 1". Null saat belum dimuat.
 * @param {number} props.unreadCount Jumlah notifikasi belum dibaca; 0 menyembunyikan penanda.
 * @param {() => void} props.onPressNotifications
 * @param {() => void} props.onPressProfile
 * @returns {JSX.Element}
 */
export default function HomeHeader({ name, accountLine, unreadCount, onPressNotifications, onPressProfile }) {
  return (
    <View style={styles.bar}>
      <Image source={logoMark} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={styles.greeting}>
        <AppText variant="headerTitle" numberOfLines={1}>
          {texts.homeGreeting(name)}
        </AppText>
        {accountLine ? (
          <AppText variant="caption" color={colors.textSubtle} numberOfLines={1}>
            {accountLine}
          </AppText>
        ) : null}
      </View>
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
      <Pressable
        onPress={onPressProfile}
        accessibilityRole="button"
        accessibilityLabel={texts.profileLabel}
        style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
      >
        <Avatar name={name} />
      </Pressable>
    </View>
  );
}

/** "sim.budi" → "SB", "Raka Dewi" → "RD". */

const styles = StyleSheet.create({
  bar: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingTop: space.s8,
    paddingBottom: space.s8,
    paddingLeft: space.s20,
    paddingRight: space.s12,
    backgroundColor: colors.surface,
  },
  logo: {
    width: 17,
    height: 30,
  },
  greeting: {
    flex: 1,
  },
  iconButton: {
    width: minTouchSize,
    height: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
  count: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 17,
    minHeight: 18,
    paddingHorizontal: space.s4,
    borderRadius: 999,
    backgroundColor: colors.badge,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
