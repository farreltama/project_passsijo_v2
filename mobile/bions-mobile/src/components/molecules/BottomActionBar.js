import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Bilah aksi bawah (frame I3): garis atas, padding 12/20/8/20, alasan nonaktif di atas tombol (frame S4/S5).
 *
 * @param {object} props
 * @param {string|null} [props.reason] Mengapa aksi nonaktif. Teks, tidak hanya warna.
 * @param {boolean} [props.stacked=false] Tombol bertumpuk (frame I9/S7: aksi utama di atas).
 * @param {import('react').ReactNode} props.children Tombol aksi.
 * @returns {JSX.Element}
 */
export default function BottomActionBar({ reason, stacked = false, children }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom + space.s8 }]}>
      {reason ? (
        <AppText variant="caption" color={colors.textSubtle}>
          {reason}
        </AppText>
      ) : null}
      <View style={stacked ? styles.stacked : styles.actions}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
    paddingTop: space.s12,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
  actions: {
    flexDirection: 'row',
    gap: space.s12,
  },
  stacked: {
    gap: space.s8,
  },
});
