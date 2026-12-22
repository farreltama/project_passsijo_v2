import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, space } from '../../theme';
import { documentStatus, documentSubtitle, documentTitle } from '../../utils/documents';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import StatusPill from '../atoms/StatusPill';

/**
 * Satu dokumen (frame A7): ikon PDF (merah bila siap, abu-abu bila belum), judul, run + tanggal, status,
 * lalu tombol unduh 48 dp. Unduh nonaktif sampai dokumen siap; app tidak membuat PDF pengganti.
 *
 * @param {object} props
 * @param {import('../../services/documentService').SimDocument} props.document
 * @param {number|null} props.runNumber Nomor run akun untuk dokumen ini, atau null bila belum diketahui.
 * @param {boolean} props.isBusy Sedang mengunduh dokumen ini.
 * @param {() => void} props.onDownload
 * @returns {JSX.Element}
 */
export default function DocumentRow({ document, runNumber, isBusy, onDownload }) {
  const status = documentStatus(document);
  const title = documentTitle(document);
  const subtitle = documentSubtitle(document, runNumber);
  const disabled = !status.ready || isBusy;
  return (
    <Pressable
      onPress={onDownload}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}. ${status.label}`}
      accessibilityHint={status.ready ? texts.docDownloadHint : texts.docNotReadyHint}
      accessibilityState={{ disabled, busy: isBusy }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Icon name="file-pdf" size={24} color={status.ready ? colors.loss : colors.textSubtle} />
      <View style={styles.text}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="small" color={colors.textMuted}>
          {isBusy ? texts.researchDownloading : subtitle}
        </AppText>
        <StatusPill label={status.label} tone={status.tone} icon={status.icon} />
      </View>
      <View style={styles.button}>
        {isBusy ? (
          <ActivityIndicator color={colors.tealDark} />
        ) : (
          <Icon name="download-simple" size={24} color={status.ready ? colors.tealDark : colors.lineStrong} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /** Frame A7 "Dokumen": padding 12/20, jarak 12, tombol unduh di kanan. */
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingLeft: space.s20,
    paddingRight: space.s12,
  },
  text: {
    flex: 1,
    gap: space.s4,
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
