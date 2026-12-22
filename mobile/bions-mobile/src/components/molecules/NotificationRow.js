import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatNotificationTime, notificationIcon } from '../../utils/notifications';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Satu baris notifikasi (frame H2). Belum dibaca: latar teal muda + judul tebal; sudah dibaca: latar putih.
 * Judul dan isi dari server (sudah dalam bahasa pengguna); app tidak menyusun ulang teksnya.
 *
 * @param {object} props
 * @param {import('../../services/notificationService').AppNotification} props.notification
 * @param {boolean} props.isRead Sudah dibaca menurut server (readAt atau dikonfirmasi barusan).
 * @param {boolean} props.canOpen Tautan menuju halaman yang ada di app.
 * @param {(notification: any) => void} props.onPress
 * @returns {JSX.Element}
 */
export default function NotificationRow({ notification, isRead, canOpen, onPress }) {
  const when = formatNotificationTime(notification.createdAt, texts.yesterday);
  const label = [isRead ? null : texts.unreadPrefix, notification.title, notification.body, when]
    .filter(Boolean)
    .join('. ');
  return (
    <Pressable
      onPress={() => onPress(notification)}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={canOpen ? texts.notificationOpenHint : texts.notificationReadHint}
      style={({ pressed }) => [styles.row, !isRead && styles.unread, pressed && styles.pressed]}
    >
      <View style={styles.icon}>
        <Icon name={notificationIcon(notification)} size={22} color={colors.tealDark} />
      </View>
      <View style={styles.text}>
        <AppText variant={isRead ? 'body' : 'bodyStrong'}>{notification.title}</AppText>
        {notification.body ? (
          <AppText variant="small" color={colors.textMuted} numberOfLines={3}>
            {notification.body}
          </AppText>
        ) : null}
        <AppText variant="caption" color={colors.textSubtle}>
          {when}
        </AppText>
      </View>
      {canOpen ? (
        <View style={styles.caret}>
          <Icon name="caret-right" size={16} color={colors.textSubtle} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** Frame H2: padding 16/20, jarak ikon–teks 12, tinggi minimal di atas 48 dp. */
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
    backgroundColor: colors.surface,
  },
  unread: {
    backgroundColor: colors.tealTint,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    paddingTop: 1,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
  caret: {
    alignSelf: 'center',
  },
});
