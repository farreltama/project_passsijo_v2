import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { orderStatusInfo } from '../../utils/orders';
import AppText from './AppText';
import Icon from './Icon';

const TONES = {
  success: { bg: colors.gainTint, fg: colors.gain },
  process: { bg: colors.tealTint, fg: colors.tealDark },
  partial: { bg: colors.amberTint, fg: colors.amber },
  failed: { bg: colors.lossTint, fg: colors.loss },
  neutral: { bg: colors.sunken, fg: colors.textMuted },
  confirming: { bg: colors.amberTint, fg: colors.amber },
};

/**
 * Badge status order (komponen "Nada=*" di file v2). Status selalu dengan ikon dan teks,
 * tidak hanya warna (guide §5.3).
 *
 * @param {object} props
 * @param {string} props.status Status order dari server, mis. "PARTIALLY_FILLED".
 * @returns {JSX.Element}
 */
export default function OrderStatusBadge({ status }) {
  const info = orderStatusInfo(status);
  const tone = TONES[info.tone] ?? TONES.neutral;
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]} accessibilityLabel={`Status: ${info.label}`}>
      <Icon name={info.icon} size={14} color={tone.fg} />
      <AppText variant="caption" color={tone.fg}>
        {info.label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
    paddingVertical: space.s4,
    paddingHorizontal: space.s8,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
});
