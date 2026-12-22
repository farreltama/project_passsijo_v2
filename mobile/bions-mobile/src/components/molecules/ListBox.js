import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

/**
 * Wadah putih bersudut lengkung untuk daftar FlatList yang panjang (Pasar): baris tetap item FlatList
 * terpisah (virtualisasi jalan), tiap potongan memakai garis kiri-kanan, kepala dan kaki menutup sudut.
 * Pakai: ListBoxTop di ListHeaderComponent, ListBoxRow di renderItem, ListBoxLine sebagai pemisah,
 * ListBoxBottom di ListFooterComponent.
 */

/**
 * @param {{ title?: string|null, meta?: string|null }} props Judul opsional di kepala wadah.
 * @returns {JSX.Element}
 */
export function ListBoxTop({ title = null, meta = null }) {
  return (
    <View style={[styles.box, styles.top]}>
      {title ? (
        <View style={styles.head} accessibilityRole="header">
          <AppText variant="label">{title}</AppText>
          {meta ? (
            <AppText variant="caption" color={colors.textSubtle}>
              {meta}
            </AppText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

/** @param {{ children: import('react').ReactNode }} props */
export function ListBoxRow({ children }) {
  return <View style={styles.box}>{children}</View>;
}

/** Garis antarbaris, menjorok 20 dari kiri. */
export function ListBoxLine() {
  return (
    <View style={styles.box}>
      <View style={styles.line} />
    </View>
  );
}

export function ListBoxBottom() {
  return <View style={[styles.box, styles.bottom]} />;
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: space.s20,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  top: {
    minHeight: space.s4,
    borderTopWidth: 1,
    borderTopLeftRadius: radius.r16,
    borderTopRightRadius: radius.r16,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: space.s12,
    paddingBottom: space.s4,
    paddingHorizontal: space.s20,
  },
  line: {
    height: 1,
    marginLeft: space.s20,
    backgroundColor: colors.line,
  },
  bottom: {
    height: space.s4,
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.r16,
    borderBottomRightRadius: radius.r16,
    marginBottom: space.s8,
  },
});
