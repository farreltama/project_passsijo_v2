import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { supportStatus } from '../../utils/support';
import AppText from '../atoms/AppText';
import StatusPill from '../atoms/StatusPill';

/**
 * Satu kasus bantuan (frame A8 "Kasus Anda"): subjek tebal, baris status bertanggal, label status di kanan.
 *
 * @param {object} props
 * @param {import('../../services/supportService').SupportCase} props.item
 * @param {() => void} props.onPress
 * @returns {JSX.Element}
 */
export default function SupportCaseRow({ item, onPress }) {
  const status = supportStatus(item);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${item.subject}. ${status.line}. ${status.label}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {item.subject}
        </AppText>
        <AppText variant="small" color={colors.textMuted}>
          {status.line}
        </AppText>
      </View>
      <StatusPill label={status.label} tone={status.tone} icon={status.icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** Frame A8: baris 16/20, jarak 12, status rata tengah vertikal. */
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
    backgroundColor: colors.surface,
  },
  pressed: {
    backgroundColor: colors.canvas,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
