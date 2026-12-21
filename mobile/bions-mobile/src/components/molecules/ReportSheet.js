import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { reportPost } from '../../services/communityService';
import { colors, space } from '../../theme';
import { REPORT_REASONS } from '../../utils/community';
import { errorMessage } from '../../utils/errors';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';
import BottomSheet from './BottomSheet';
import RadioRow from './RadioRow';

/**
 * Lembar "Laporkan postingan" (frame C3): pilih alasan, catatan versi yang dilaporkan, "Kirim laporan".
 * Laporan mengikat `revisionNo` yang sedang dilihat. Satu ketukan = satu laporan (tombol terkunci);
 * laporan ganda ditolak server dengan ALREADY_REPORTED, yang ditampilkan sebagai pesan biasa.
 *
 * @param {object} props
 * @param {{ postId: number, revisionNo: number, isReply?: boolean } | null} props.target Null menyembunyikan lembar.
 * @param {() => void} props.onClose
 * @param {(message: string) => void} props.onReported Dipanggil setelah server menerima (frame C3b, toast).
 * @returns {JSX.Element}
 */
export default function ReportSheet({ target, onClose, onReported }) {
  const [reasonKey, setReasonKey] = useState(null);
  const [isSending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const lock = useRef(false);
  const controller = useRef(null);

  useEffect(() => {
    setReasonKey(null);
    setError(null);
  }, [target?.postId, target?.revisionNo]);

  useEffect(() => () => controller.current?.abort(), []);

  async function send() {
    const reason = REPORT_REASONS.find((item) => item.key === reasonKey);
    if (!target || !reason || lock.current) return;
    lock.current = true;
    controller.current = new AbortController();
    setSending(true);
    setError(null);
    try {
      await reportPost(
        target.postId,
        { revisionNo: target.revisionNo, reasonCode: reason.code, detail: reason.detail ?? null },
        controller.current.signal,
      );
      onReported(texts.reportSent);
    } catch (failure) {
      if (failure.name === 'AbortError') return;
      if (failure.code === 'ALREADY_REPORTED') onReported(errorMessage(failure, { includeReference: false }));
      else setError(errorMessage(failure));
    } finally {
      lock.current = false;
      setSending(false);
    }
  }

  return (
    <BottomSheet
      visible={Boolean(target)}
      onClose={isSending ? () => {} : onClose}
      title={target?.isReply ? texts.reportReplyTitle : texts.reportTitle}
      closeLabel={texts.cancel}
    >
      <View accessibilityRole="radiogroup" accessibilityLabel={texts.reportReasonLabel}>
        {REPORT_REASONS.map((reason) => (
          <RadioRow
            key={reason.key}
            label={reason.label}
            selected={reason.key === reasonKey}
            onPress={() => setReasonKey(reason.key)}
            disabled={isSending}
          />
        ))}
      </View>
      {target ? (
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.reportRevisionNote(target.revisionNo)}
        </AppText>
      ) : null}
      {error ? (
        <View accessibilityRole="alert">
          <AppText variant="small" color={colors.loss}>
            {error}
          </AppText>
        </View>
      ) : null}
      <View style={styles.send}>
        <Button
          title={texts.reportSend}
          onPress={send}
          disabled={!reasonKey}
          loading={isSending}
          loadingTitle={texts.composeSending}
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  send: {
    paddingTop: space.s4,
  },
});
