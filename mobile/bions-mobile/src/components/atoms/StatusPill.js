import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from './AppText';
import Icon from './Icon';

const TONES = {
  /** Proses berjalan, mis. "Sedang dibuat", "Perlu dibaca" (frame A7, A8). */
  process: { bg: colors.tealTint, fg: colors.tealDark },
  /** Selesai baik, mis. "Siap". */
  done: { bg: colors.gainTint, fg: colors.gain },
  /** Selesai netral, mis. "Selesai", "Ditutup". */
  neutral: { bg: colors.sunken, fg: colors.textMuted },
  /** Menunggu orang lain, mis. "Menunggu tinjauan" (frame C1). */
  waiting: { bg: colors.amberTint, fg: colors.amber },
  /** Gagal. */
  error: { bg: colors.lossTint, fg: colors.loss },
};

/**
 * Label status kecil dengan ikon (frame A7 "Sedang dibuat"/"Siap", A8 "Perlu dibaca"/"Selesai",
 * C1 "Menunggu tinjauan"). Status selalu berupa teks + ikon, tidak hanya warna.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {keyof typeof TONES} [props.tone='neutral']
 * @param {string} [props.icon] Nama ikon 14 dp.
 * @returns {JSX.Element}
 */
export default function StatusPill({ label, tone = 'neutral', icon }) {
  const palette = TONES[tone];
  return (
    <View style={[styles.pill, { backgroundColor: palette.bg }]}>
      {icon ? <Icon name={icon} size={14} color={palette.fg} /> : null}
      <AppText variant="caption" color={palette.fg}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingVertical: space.s4,
    paddingHorizontal: space.s8,
    borderRadius: radius.pill,
  },
});
