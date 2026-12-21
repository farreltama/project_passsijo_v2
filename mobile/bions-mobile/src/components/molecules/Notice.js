import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';
import Icon from '../atoms/Icon';

const KINDS = {
  info: { bg: colors.tealTint, fg: colors.tealDark, icon: 'info', titleColor: colors.text },
  warning: { bg: colors.amberTint, fg: colors.amber, icon: 'warning', titleColor: colors.amber },
  error: { bg: colors.lossTint, fg: colors.loss, icon: 'warning-circle', titleColor: colors.text },
  stale: { bg: colors.amberTint, fg: colors.amber, icon: 'clock-counter-clockwise', titleColor: colors.text },
  offline: { bg: colors.sunken, fg: colors.textMuted, icon: 'wifi-slash', titleColor: colors.text },
};

/**
 * Pemberitahuan (komponen "Jenis=Info/Peringatan/Galat/Basi/Offline" di file v2):
 * ikon 20, judul 13 tebal, isi 13. Diumumkan ke pembaca layar sebagai alert.
 *
 * @param {object} props
 * @param {'info'|'warning'|'error'|'stale'|'offline'} props.kind
 * @param {string} props.title
 * @param {string} [props.body]
 * @param {{ label: string, onPress: () => void }} [props.action] Mis. "Coba lagi" pada pemberitahuan basi.
 * @returns {JSX.Element}
 */
export default function Notice({ kind, title, body, action }) {
  const style = KINDS[kind] ?? KINDS.info;
  return (
    <View style={[styles.box, { backgroundColor: style.bg }]} accessibilityRole="alert">
      <Icon name={style.icon} size={20} color={style.fg} />
      <View style={styles.text}>
        <AppText variant="label" color={style.titleColor}>
          {title}
        </AppText>
        {body ? (
          <AppText variant="small" color={colors.textMuted}>
            {body}
          </AppText>
        ) : null}
        {action ? (
          <View style={styles.action}>
            <Button title={action.label} variant="link" onPress={action.onPress} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: space.s12,
    paddingVertical: space.s16,
    paddingHorizontal: space.s16,
    borderRadius: radius.r12,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
  /** Tombol tautan rata kiri dengan teks; tinggi sentuhnya tetap 48 dari Button. */
  action: {
    alignItems: 'flex-start',
    marginLeft: -space.s12,
    marginBottom: -space.s12,
  },
});
