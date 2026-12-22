import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Button from '../components/atoms/Button';
import AppHeader from '../components/molecules/AppHeader';
import BottomActionBar from '../components/molecules/BottomActionBar';
import DetailCard, { DetailRow } from '../components/molecules/DetailCard';
import Notice from '../components/molecules/Notice';
import Screen from '../components/molecules/Screen';
import TransferHero from '../components/molecules/TransferHero';
import { useFocusReload } from '../hooks/useFocusReload';
import { useCash } from '../hooks/useOrderData';
import { submitTransfer } from '../services/transferSubmission';
import { useAccountStore } from '../store/useAccountStore';
import { useAuthStore } from '../store/useAuthStore';
import { space } from '../theme';
import { plainError, transferErrorMessage } from '../utils/errors';
import { formatRupiah } from '../utils/money';
import { texts } from '../utils/texts';
import { cashAfter } from '../utils/transferValidation';

/**
 * Tinjau tambah/tarik dana virtual (frame I17b). Kirim lewat services/transferSubmission: satu Idempotency-Key
 * per niat, disimpan sebelum kirim, tanpa retry otomatis. Selama mengirim, tombol dan navigasi terkunci.
 *
 * Params: { direction: 'TOP_UP'|'WITHDRAW', amount: string uang server }.
 *
 * @returns {JSX.Element}
 */
export default function FundsReviewScreen({ navigation, route }) {
  const { amount } = route.params;
  const direction = route.params.direction === 'WITHDRAW' ? 'WITHDRAW' : 'TOP_UP';
  const accountId = useAccountStore((s) => s.activeAccountId);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const runNumber = useAccountStore((s) => s.activeRunNumber);
  const accountLabel = useAccountStore((s) => s.accountLabel);
  const reloadAccount = useAccountStore((s) => s.load);
  const userId = useAuthStore((s) => s.user?.userId ?? null);
  const reloadKey = useFocusReload();
  const cash = useCash(accountId, reloadKey);
  const [isSubmitting, setSubmitting] = useState(false);
  const [sendError, setSendError] = useState(null);
  const submittingRef = useRef(false);

  // Selama menunggu server, keluar dari layar (tombol kembali, gestur, Android back) ditahan.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (submittingRef.current) event.preventDefault();
      }),
    [navigation],
  );

  const canSend = accountId != null && paperRunId != null && userId != null;

  const send = async () => {
    if (submittingRef.current || !canSend) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSendError(null);
    const transfer = { accountId, paperRunId, direction, amount };
    let outcome;
    try {
      outcome = await submitTransfer({ transfer, userId });
    } catch (error) {
      // Gagal sebelum request terkirim (mis. penyimpanan perangkat): tidak ada transfer yang dibuat.
      outcome = { kind: 'retryable', error };
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
    if (outcome.kind === 'retryable') {
      setSendError(outcome.error);
      return;
    }
    if (outcome.kind === 'rejected' && outcome.error.code === 'PAPER_RUN_CLOSED') reloadAccount();
    navigation.replace('FundsResult', {
      result: outcome.kind,
      pending: outcome.pending ?? { userId, transfer, sentAt: new Date().toISOString() },
      transfer: outcome.transfer ?? null,
      error: outcome.error ? plainError(outcome.error) : null,
    });
  };

  const after = cashAfter(cash.data?.settledCash, amount, direction);
  const accountLine = accountLabel && paperRunId != null ? texts.accountLine(accountLabel, runNumber) : null;

  return (
    <Screen
      header={<AppHeader title={texts.reviewTransfer(direction)} onBack={() => navigation.goBack()} />}
      fullWidth
      noBottomInset
      footer={
        <BottomActionBar stacked reason={isSubmitting ? texts.transferSendingNote : null}>
          <Button
            title={texts.transferSend(direction)}
            loading={isSubmitting}
            loadingTitle={texts.sending}
            disabled={!canSend}
            onPress={send}
          />
          <Button
            variant="secondary"
            title={texts.editAmount}
            disabled={isSubmitting}
            onPress={() => navigation.goBack()}
          />
        </BottomActionBar>
      }
    >
      <View style={styles.hero}>
        <TransferHero direction={direction} amount={amount} runNumber={runNumber} />
      </View>
      {sendError ? (
        <View style={styles.padded}>
          <Notice kind="error" title={texts.transferSendFailedTitle} body={transferErrorMessage(sendError)} />
        </View>
      ) : null}
      <View style={styles.details}>
        <DetailCard title={texts.transferDetailSection}>
          <DetailRow label={texts.amountRow} value={formatRupiah(amount)} strong />
          <DetailRow label={direction === 'TOP_UP' ? texts.toLabel : texts.fromLabel} value={accountLine} />
          <DetailRow
            label={texts.cashNow}
            value={formatRupiah(cash.data?.settledCash ?? null)}
            pending={!cash.data && cash.isLoading}
          />
          <DetailRow
            label={texts.cashAfterRow}
            value={formatRupiah(after)}
            strong
            divided
            pending={!cash.data && cash.isLoading}
          />
        </DetailCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    paddingTop: space.s12,
    paddingHorizontal: space.s20,
  },
  padded: {
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
  },
  details: {
    paddingTop: space.s20,
    paddingBottom: space.s24,
    paddingHorizontal: space.s20,
  },
});
