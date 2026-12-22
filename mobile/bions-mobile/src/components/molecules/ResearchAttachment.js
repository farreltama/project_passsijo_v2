import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, space } from '../../theme';
import { formatFileSize } from '../../utils/research';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';

/**
 * Lampiran PDF satu versi riset (frame L2 "Lampiran"): ikon PDF, nama, status pemeriksaan file, tombol unduh 44.
 * Seluruh baris bisa ditekan. Berkas yang belum lolos pemeriksaan tampil nonaktif dengan alasan tertulis.
 *
 * @param {object} props
 * @param {number} props.versionNo
 * @param {{ available: boolean, sizeBytes: number|null } | null | undefined} props.file
 * @param {boolean} props.isBusy Sedang mengunduh.
 * @param {() => void} props.onOpen
 * @returns {JSX.Element}
 */
export default function ResearchAttachment({ versionNo, file, isBusy, onOpen }) {
  const isReady = Boolean(file?.available);
  const status = isReady ? texts.researchFileReady(formatFileSize(file.sizeBytes)) : texts.researchFileNotReady;
  return (
    <Pressable
      onPress={onOpen}
      disabled={!isReady || isBusy}
      accessibilityRole="button"
      accessibilityLabel={`${texts.researchDownload}, ${texts.researchPdfName(versionNo)}`}
      accessibilityHint={status}
      accessibilityState={{ disabled: !isReady || isBusy, busy: isBusy }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name="file-pdf" size={24} color={isReady ? colors.text : colors.textSubtle} />
      <View style={styles.text}>
        <AppText variant="bodyStrong" color={isReady ? colors.text : colors.textSubtle}>
          {texts.researchPdfName(versionNo)}
        </AppText>
        <AppText variant="caption" color={colors.textSubtle}>
          {isBusy ? texts.researchDownloading : status}
        </AppText>
      </View>
      <View style={styles.button}>
        {isBusy ? (
          <ActivityIndicator color={colors.tealDark} />
        ) : (
          <Icon name="download-simple" size={24} color={isReady ? colors.tealDark : colors.textSubtle} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s8,
    paddingLeft: space.s20,
    paddingRight: space.s12,
  },
  text: {
    flex: 1,
  },
  button: {
    width: minTouchSize,
    height: minTouchSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
});
