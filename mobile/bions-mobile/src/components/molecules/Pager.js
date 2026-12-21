import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';

/**
 * Navigasi halaman (frame I1 "Sebelumnya / Berikutnya"). Disembunyikan bila hanya satu halaman.
 *
 * @param {object} props
 * @param {number} props.page Halaman sekarang, mulai 1.
 * @param {number} props.pageSize
 * @param {number} props.total Jumlah data di server.
 * @param {(page: number) => void} props.onChange
 * @returns {JSX.Element | null}
 */
export default function Pager({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <View style={styles.wrapper}>
      <AppText variant="caption" color={colors.textSubtle} align="center">
        {texts.pageOf(page, pages)}
      </AppText>
      <View style={styles.row}>
        <Button
          flex
          variant="secondary"
          title={texts.prevPage}
          disabled={page <= 1}
          onPress={() => onChange(page - 1)}
        />
        <Button
          flex
          variant="secondary"
          title={texts.nextPage}
          disabled={page >= pages}
          onPress={() => onChange(page + 1)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s8,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  row: {
    flexDirection: 'row',
    gap: space.s12,
  },
});
