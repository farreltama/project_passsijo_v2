import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';

/**
 * Pembatas antarbaris (inset 20) atau jeda antarbagian (8, warna kanvas), sesuai file v2.
 *
 * @param {object} props
 * @param {'inset'|'section'|'menu'|'line'} [props.kind='inset'] menu: menjorok 60 di kiri, sejajar teks baris menu (frame A6).
 * @returns {JSX.Element}
 */
export default function Divider({ kind = 'inset' }) {
  return <View style={styles[kind] ?? styles.inset} />;
}

const styles = StyleSheet.create({
  inset: {
    height: 1,
    marginHorizontal: space.s20,
    backgroundColor: colors.line,
  },
  /** Garis penuh untuk daftar di dalam isi yang sudah bermargin (frame A3). */
  line: {
    height: 1,
    backgroundColor: colors.line,
  },
  menu: {
    height: 1,
    marginLeft: 60,
    backgroundColor: colors.line,
  },
  section: {
    height: space.s8,
    backgroundColor: colors.canvas,
  },
});
