import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';

/**
 * Wadah kartu putih dengan garis tipis. Tidak bisa ditekan.
 *
 * @param {object} props
 * @param {import('react').ReactNode} props.children Isi kartu.
 * @returns {JSX.Element}
 */
export default function Card({ children }) {
  return <View style={styles.card}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.r16,
    padding: space.s16,
    gap: space.s8,
  },
});
