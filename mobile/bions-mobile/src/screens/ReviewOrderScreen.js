import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import AppHeader from '../components/molecules/AppHeader';
import BottomActionBar from '../components/molecules/BottomActionBar';
import Disclosure from '../components/molecules/Disclosure';
import Divider from '../components/molecules/Divider';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import OrderReviewDetails from '../components/molecules/OrderReviewDetails';
import ReviewHero from '../components/molecules/ReviewHero';
import Screen from '../components/molecules/Screen';
import WhatNextSheet from '../components/molecules/WhatNextSheet';
import { useFocusReload } from '../hooks/useFocusReload';
import { useCash, useOrderEstimate } from '../hooks/useOrderData';
import { usePosition } from '../hooks/useStockData';
import { submitOrder } from '../services/orderSubmission';
import { useAccountStore } from '../store/useAccountStore';
import { useAuthStore } from '../store/useAuthStore';
import { colors, space } from '../theme';
import { formatDateTimeWib, formatShortDate, formatTimeWib } from '../utils/datetime';
import { isOrderRefusal, orderErrorMessage, plainError } from '../utils/errors';
import { formatInteger, formatRupiah } from '../utils/money';
import { LOT_SIZE } from '../utils/orders';
import { texts } from '../utils/texts';

/**
 * Tinjau order beli dan jual (frame I7, I12b, guide §12.4), mengikuti review web. Semua angka dari
 * GET /orders/estimate: tidak ada tarif di app. Order hanya bisa dikirim bila estimasi ada; penolakan server
 * (400/404/409) tampil sebagai alasan yang bisa diperbaiki, gangguan lain (503, jaringan) bisa dicoba lagi.
 * Kirim mengikuti guide §12.1/12.3 lewat services/orderSubmission (Idempotency-Key per niat,
 * disimpan sebelum kirim, tanpa retry otomatis). Selama mengirim, tombol dan navigasi terkunci (frame I8).
 *
 * Params: { side ('BUY'|'SELL'), instrumentId, symbol, name, quantity (lembar), limitPrice (string uang), lotSize }.
 *
 * @returns {JSX.Element}
 */
export default function ReviewOrderScreen({ navigation, route }) {
  const { instrumentId, symbol, name, quantity, limitPrice, lotSize = LOT_SIZE } = route.params;
  const side = route.params.side === 'SELL' ? 'SELL' : 'BUY';
  const isSell = side === 'SELL';
  const accountId = useAccountStore((s) => s.activeAccountId);
  const paperRunId = useAccountStore((s) => s.activePaperRunId);
  const runNumber = useAccountStore((s) => s.activeRunNumber);
  const accountLabel = useAccountStore((s) => s.accountLabel);
  const reloadAccount = useAccountStore((s) => s.load);
  const reloadKey = useFocusReload();
  const userId = useAuthStore((s) => s.user?.userId ?? null);
  const [isSubmitting, setSubmitting] = useState(false);
  const [sendError, setSendError] = useState(null);
  const [isWhatNextOpen, setWhatNextOpen] = useState(false);
  const submittingRef = useRef(false);

  const order = useMemo(
    () =>
      accountId != null && paperRunId != null
        ? { accountId, paperRunId, instrumentId, side, orderType: 'LIMIT', quantity, limitPrice, timeInForce: 'DAY' }
        : null,
    [accountId, paperRunId, instrumentId, side, quantity, limitPrice],
  );
  const estimate = useOrderEstimate(order, reloadKey);
  // Jawaban terbaru yang menentukan: estimasi lama tidak dipakai bila pengecekan terakhir menolak order.
  const data = estimate.error ? null : estimate.data;
  const isRunClosed = estimate.error?.code === 'PAPER_RUN_CLOSED';
  const isRefused = isOrderRefusal(estimate.error) && !isRunClosed;
  const canSend = data != null;

  // Dana yang tersedia sekarang (seperti web): daya beli untuk Beli, saham yang bisa dijual untuk Jual.
  const cash = useCash(isSell ? null : accountId, reloadKey);
  const holding = usePosition(isSell ? accountId : null, instrumentId, reloadKey);
  let funds = null;
  if (isSell && holding.updatedAt != null) {
    funds = texts.sellableValue(formatInteger(Math.floor((holding.data?.position.sellableQuantity ?? 0) / lotSize)));
  } else if (!isSell) {
    funds = formatRupiah(cash.data?.buyingPower ?? null);
  }

  // Frame I8: selama menunggu server, keluar dari layar (tombol kembali, gestur, Android back) ditahan.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (submittingRef.current) event.preventDefault();
      }),
    [navigation],
  );

  const send = async () => {
    if (submittingRef.current || !order || !canSend || userId == null) return;
    submittingRef.current = true;
    setSubmitting(true);
    setSendError(null);
    const intent = { order, userId, symbol, name: name ?? null, lotSize };
    let outcome;
    try {
      outcome = await submitOrder(intent);
    } catch (error) {
      // Gagal sebelum request terkirim (mis. penyimpanan perangkat): tidak ada order yang dibuat.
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
    navigation.replace('OrderResult', {
      result: outcome.kind,
      intent: outcome.pending ?? { ...intent, sentAt: new Date().toISOString() },
      order: outcome.order ?? null,
      error: outcome.error ? plainError(outcome.error) : null,
    });
  };

  let blockedReason = null;
  if (isSubmitting) blockedReason = texts.sendingNote;
  else if (isRefused) blockedReason = texts.issuesReason;
  else if (!data) blockedReason = estimate.error ? null : texts.previewLoading;

  const lots = Math.floor(quantity / lotSize);
  const accountLine = accountLabel && paperRunId != null ? texts.accountLine(accountLabel, runNumber) : null;
  const expires = data?.expiresAt ? formatDateTimeWib(data.expiresAt) : '';

  const header = (
    <AppHeader
      variant="stack"
      title={texts.orderTitle(side, symbol)}
      onBack={() => navigation.goBack()}
      rightAction={{
        text: texts.edit,
        label: texts.editOrder,
        onPress: () => navigation.goBack(),
        disabled: isSubmitting,
      }}
    />
  );

  return (
    <Screen
      header={header}
      fullWidth
      noBottomInset
      footer={
        <BottomActionBar reason={blockedReason}>
          <Button
            flex
            variant={isSell ? 'sell' : 'buy'}
            title={isSell ? texts.sendSell : texts.sendBuy}
            loading={isSubmitting}
            loadingTitle={texts.sending}
            disabled={!canSend || userId == null}
            onPress={send}
          />
        </BottomActionBar>
      }
    >
      <View style={styles.hero}>
        <ReviewHero
          side={side}
          symbol={symbol}
          name={name ?? null}
          lots={lots}
          limitPrice={limitPrice}
          total={data?.estimatedTotal ?? null}
          isLoading={estimate.isLoading}
        />
      </View>

      {estimate.error && !isRefused ? (
        <View style={styles.padded}>
          <InlineError
            title={texts.previewErrorTitle}
            error={estimate.error}
            onRetry={isRunClosed ? reloadAccount : estimate.refetch}
          />
        </View>
      ) : null}

      {sendError ? (
        <View style={styles.padded}>
          <Notice kind="error" title={texts.sendFailedTitle} body={orderErrorMessage(sendError)} />
        </View>
      ) : null}

      {isRefused ? (
        <View style={styles.padded}>
          <Notice kind="error" title={texts.issuesTitle} body={orderErrorMessage(estimate.error)} />
        </View>
      ) : null}

      <OrderReviewDetails
        side={side}
        limitPrice={limitPrice}
        quantity={quantity}
        lotSize={lotSize}
        accountLine={accountLine}
        estimate={data}
        isLoading={estimate.isLoading}
        funds={funds}
      />

      <Divider kind="section" />
      <View style={styles.notices}>
        {data?.firstStatus === 'QUEUED' ? (
          <Notice kind="info" title={texts.queuedTitle} body={texts.queuedBody(formatShortDate(data.sessionDate))} />
        ) : null}
        <Notice kind="info" title={texts.simOrderTitle} body={texts.simOrderBody} />
        {data?.asOf ? (
          <View style={styles.asOf}>
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.previewAsOf(formatTimeWib(data.asOf))}
            </AppText>
          </View>
        ) : null}
      </View>

      {data ? (
        <>
          <Divider />
          <Disclosure title={texts.whatNextTitle} onPress={() => setWhatNextOpen(true)} />
          <WhatNextSheet
            visible={isWhatNextOpen}
            onClose={() => setWhatNextOpen(false)}
            steps={isSell ? texts.whatNextSellSteps(expires) : texts.whatNextSteps(expires)}
          />
        </>
      ) : null}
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
  /** Pemberitahuan dipisah dari rincian angka oleh jeda bagian, lalu diberi ruang 20. */
  notices: {
    paddingTop: space.s20,
    paddingBottom: space.s20,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
  asOf: {
    paddingHorizontal: space.s4,
  },
});
