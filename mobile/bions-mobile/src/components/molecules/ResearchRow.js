import { Pressable, StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import { formatDateWib } from '../../utils/datetime';
import { researchByline, researchTypeLabel } from '../../utils/research';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Avatar from '../atoms/Avatar';

/** Baris kedua: jenis riset dan saham yang dibahas (pengganti ringkasan; API tidak mengirim ringkasan). */
function topicLine(item) {
  const symbols = item.symbols?.length ? item.symbols.join(', ') : null;
  return [researchTypeLabel(item.documentType), symbols].filter(Boolean).join(' · ');
}

/**
 * Satu riset di daftar (frame L1 "Riset lainnya"): judul tebal, topik, lalu penerbit, tanggal, versi.
 *
 * @param {object} props
 * @param {import('../../services/researchService').ResearchListItem} props.item
 * @param {(item: any) => void} props.onPress
 * @returns {JSX.Element}
 */
export default function ResearchRow({ item, onPress }) {
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <AppText variant="bodyStrong">{item.title}</AppText>
      <AppText variant="small" color={colors.textMuted}>
        {topicLine(item)}
      </AppText>
      <AppText variant="caption" color={colors.textSubtle}>
        {researchByline(item)}
      </AppText>
    </Pressable>
  );
}

/**
 * Riset utama di atas daftar (frame L1 "Riset utama"): latar teal muda, tanggal + versi, judul besar, topik,
 * lalu penerbit dengan avatar dan jumlah lampiran.
 *
 * @param {object} props
 * @param {import('../../services/researchService').ResearchListItem} props.item
 * @param {(item: any) => void} props.onPress
 * @returns {JSX.Element}
 */
export function ResearchFeature({ item, onPress }) {
  const version = item.currentVersion;
  const hasFile = Boolean(version?.file?.available);
  return (
    <Pressable
      onPress={() => onPress(item)}
      accessibilityRole="button"
      style={({ pressed }) => [styles.feature, pressed && styles.pressed]}
    >
      {version?.publishedAt ? (
        <AppText variant="caption" color={colors.tealDark}>
          {texts.researchFeaturedLine(formatDateWib(version.publishedAt), version.versionNo)}
        </AppText>
      ) : null}
      <AppText variant="title">{item.title}</AppText>
      <AppText color={colors.textMuted}>{topicLine(item)}</AppText>
      <View style={styles.author}>
        <Avatar name={item.publisher} />
        <View style={styles.flex}>
          <AppText variant="small">{item.publisher}</AppText>
          <AppText variant="caption" color={colors.textSubtle}>
            {hasFile ? texts.researchAttachments(1) : texts.researchNoAttachment}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: space.s4,
    paddingVertical: space.s16,
    paddingHorizontal: space.s20,
  },
  feature: {
    gap: space.s8,
    padding: space.s20,
    backgroundColor: colors.tealTint,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingTop: space.s4,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
});
