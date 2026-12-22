import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from './AppText';

/**
 * Badge status. Teks selalu tampil, jadi status tidak hanya dibedakan warna.
 *
 * Jebakan: jangan tulis `{count && <Badge />}`. Bila count = 0, React Native
 * akan menampilkan angka 0 di luar Text. Pakai `count > 0 ? <Badge /> : null`.
 *
 * @param {object} props
 * @param {string} props.label Teks badge, mis. "Simulasi" atau "Antre".
 * @param {'neutral'|'simulasi'|'gain'|'loss'|'amber'|'buy'|'sell'} [props.tone='neutral'] Warna latar dan teks.
 * @returns {JSX.Element}
 */
export default function Badge({ label, tone = 'neutral' }) {
  const palette = TONES[tone];
  return (
    <View style={[styles.base, { backgroundColor: palette.bg }]}>
      <AppText variant="label" color={palette.fg}>
        {label}
      </AppText>
    </View>
  );
}

const TONES = {
  neutral: { bg: colors.sunken, fg: colors.textMuted },
  simulasi: { bg: colors.simulasi, fg: colors.text },
  gain: { bg: colors.gain, fg: colors.onPrimary },
  loss: { bg: colors.loss, fg: colors.onPrimary },
  amber: { bg: colors.amber, fg: colors.onPrimary },
  /** Sisi Beli di Tinjau order (frame I7). */
  buy: { bg: colors.tealDark, fg: colors.onPrimary },
  sell: { bg: colors.loss, fg: colors.onPrimary },
};

const styles = StyleSheet.create({
  base: {
    alignSelf: 'flex-start',
    paddingHorizontal: space.s8,
    paddingVertical: space.s4,
    borderRadius: radius.pill,
  },
});
