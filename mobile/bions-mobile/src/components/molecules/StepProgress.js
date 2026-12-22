import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';

/**
 * Penanda langkah onboarding (frame A3/A4): "Langkah 1 dari 3" teal, lalu bilah 4 dp.
 *
 * @param {object} props
 * @param {number} props.step Mulai 1.
 * @param {number} props.total
 * @returns {JSX.Element}
 */
export default function StepProgress({ step, total }) {
  const label = texts.stepOf(step, total);
  return (
    <View
      style={styles.wrapper}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: total, now: step }}
    >
      <AppText variant="small" color={colors.link}>
        {label}
      </AppText>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(step / total) * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s8,
  },
  track: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.sunken,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.tealDark,
  },
});
