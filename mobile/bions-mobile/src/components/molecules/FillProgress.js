import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';

/**
 * Progres isian (frame I13): "2 dari 8 lot terisi", persen, bilah 8, lalu keterangan sisa.
 * Persen selalu ditulis sebagai teks, tidak hanya panjang bilah.
 *
 * @param {object} props
 * @param {{ filledLots: number, totalLots: number, percent: number }} props.progress
 * @param {string|null} [props.note] Keterangan sisa, mis. "Sisa 6 lot menunggu …".
 * @returns {JSX.Element}
 */
export default function FillProgress({ progress, note }) {
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <AppText variant="bodyStrong">{texts.fillProgress(progress.filledLots, progress.totalLots)}</AppText>
        </View>
        <AppText variant="small" color={colors.textSubtle}>
          {texts.fillPercent(progress.percent)}
        </AppText>
      </View>
      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={texts.fillProgressLabel(progress.percent)}
        accessibilityValue={{ min: 0, max: 100, now: progress.percent }}
      >
        <View style={[styles.fill, { width: `${progress.percent}%` }]} />
      </View>
      {note ? (
        <AppText variant="small" color={colors.textMuted}>
          {note}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Tanpa padding: diletakkan di dalam kartu ringkasan Detail order. */
  box: {
    gap: space.s8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  flex: {
    flex: 1,
  },
  track: {
    height: space.s8,
    borderRadius: radius.pill,
    backgroundColor: colors.line,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: colors.tealDark,
  },
});
