import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatDateWib } from '../../utils/datetime';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Skeleton from '../atoms/Skeleton';
import InlineError from './InlineError';
import SectionHeader from './SectionHeader';

/**
 * Bagian "Riset terbaru" di Beranda (frame H1): judul bagian + "Semua riset", lalu satu riset terbaru
 * (judul tebal, penerbit dan tanggal terbit). Urutan state: memuat → error → kosong → isi.
 *
 * @param {object} props
 * @param {{ data: any, error: any, isLoading: boolean, refetch: () => void }} props.query Hasil useLatestResearch.
 * @param {(item: any) => void} props.onOpen
 * @param {() => void} props.onSeeAll
 * @returns {JSX.Element}
 */
export default function LatestResearch({ query, onOpen, onSeeAll }) {
  const item = query.data;
  let body;
  if (!item && query.isLoading) {
    body = (
      <View style={styles.item}>
        <Skeleton width="85%" height={20} />
        <Skeleton width="50%" height={14} />
      </View>
    );
  } else if (!item && query.error) {
    body = (
      <View style={styles.item}>
        <InlineError title={texts.researchErrorTitle} error={query.error} onRetry={query.refetch} />
      </View>
    );
  } else if (!item) {
    body = (
      <View style={styles.item}>
        <AppText variant="small" color={colors.textSubtle}>
          {texts.researchEmptyBody}
        </AppText>
      </View>
    );
  } else {
    const published = item.currentVersion?.publishedAt ? formatDateWib(item.currentVersion.publishedAt) : null;
    body = (
      <Pressable
        onPress={() => onOpen(item)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      >
        <AppText variant="bodyStrong">{item.title}</AppText>
        <AppText variant="caption" color={colors.textSubtle}>
          {[item.publisher, published].filter(Boolean).join(', ')}
        </AppText>
      </Pressable>
    );
  }

  return (
    <View>
      <SectionHeader title={texts.researchLatest} linkLabel={texts.researchAll} onPressLink={onSeeAll} />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Frame H1 "Riset": padding 4/20/12, jarak 4. */
  item: {
    gap: space.s4,
    paddingTop: space.s4,
    paddingBottom: space.s12,
    paddingHorizontal: space.s20,
  },
  pressed: {
    opacity: 0.7,
  },
});
