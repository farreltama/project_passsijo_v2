import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Button from '../components/atoms/Button';
import AmountField from '../components/molecules/AmountField';
import AppHeader from '../components/molecules/AppHeader';
import BottomActionBar from '../components/molecules/BottomActionBar';
import CashChange from '../components/molecules/CashChange';
import Divider from '../components/molecules/Divider';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import Screen from '../components/molecules/Screen';
import SegmentedControl from '../components/molecules/SegmentedControl';
import StaleNotice from '../components/molecules/StaleNotice';
import TransferHistory from '../components/molecules/TransferHistory';
import { useFocusReload } from '../hooks/useFocusReload';
import { usePendingTransfer, useTransfers } from '../hooks/useFundsData';
import { useCash } from '../hooks/useOrderData';
import { useAccountStore } from '../store/useAccountStore';
import { useAuthStore } from '../store/useAuthStore';
import { colors, radius, space } from '../theme';
import { transferIssueMessage } from '../utils/errors';
import { formatRupiah, toCents } from '../utils/money';
import { onlyDigits } from '../utils/orderValidation';
import { texts } from '../utils/texts';
import { AMOUNT_MAX_DIGITS, cashAfter, checkTransfer, QUICK_AMOUNTS } from '../utils/transferValidation';

const DIRECTIONS = [
  { key: 'TOP_UP', label: texts.topUpLabel },
  { key: 'WITHDRAW', label: texts.withdrawLabel },
];

/**
 * Dana virtual (frame I17): tambah atau tarik uang virtual di run aktif. Jumlah disimpan sebagai string angka;
 * kas sesudahnya dihitung BigInt dari kas server. Form ini tidak mengirim apa pun: Tinjau (I17b) yang mengirim.
 *
 * Params: { direction?: 'TOP_UP'|'WITHDRAW' }. Segmen mengganti `direction` lewat setParams; jumlah tetap.
 *
 * @returns {JSX.Element}
 */
export default function FundsScreen({ navigation, route }) {
  const direction = route.params?.direction === 'WITHDRAW' ? 'WITHDRAW' : 'TOP_UP';
  const isTopUp = direction === 'TOP_UP';
  const accountId = useAccountStore((s) => s.activeAccountId);
  const accountStatus = useAccountStore((s) => s.status);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);
  const userId = useAuthStore((s) => s.user?.userId ?? null);

  const reloadKey = useFocusReload();
  const cash = useCash(accountId, reloadKey);
  const history = useTransfers(accountId, reloadKey);
  const pending = usePendingTransfer(userId, reloadKey);

  const [amountDigits, setAmountDigits] = useState('');
  const [touched, setTouched] = useState(false);

  const withdrawable = cash.data?.withdrawableCash ?? null;
  const check = checkTransfer({ direction, amountDigits, withdrawableCash: withdrawable });
  const showIssue = check.issue && (check.issue.code !== 'AMOUNT_REQUIRED' || touched);
  const after = check.amount ? cashAfter(cash.data?.settledCash, check.amount, direction) : null;

  const changeAmount = (text) => {
    setTouched(true);
    setAmountDigits(onlyDigits(text, AMOUNT_MAX_DIGITS));
  };

  // Pilihan cepat Rp1/5/10 juta; tarik dana menambah "Semua" (kas yang bisa ditarik, dibulatkan ke bawah).
  const withdrawableCents = toCents(withdrawable);
  const allDigits =
    !isTopUp && withdrawableCents !== null && withdrawableCents >= 100n ? String(withdrawableCents / 100n) : null;
  const quick = QUICK_AMOUNTS.map((digits) => ({ key: digits, label: texts.quickAmount(digits), digits }));
  if (allDigits) quick.push({ key: 'all', label: texts.withdrawAllChip, digits: allDigits });
  const presets = quick.map((item) => ({
    key: item.key,
    label: item.label,
    isActive: amountDigits === item.digits,
    onPress: () => changeAmount(item.digits),
  }));

  let blockedReason = null;
  if (accountStatus !== 'ready') blockedReason = texts.accountNotReadyReason;
  else if (pending.data) blockedReason = texts.transferPendingReason;
  else if (showIssue) blockedReason = texts.fixAmountReason;
  else if (!check.isValid) blockedReason = texts.fillAmountReason;

  const header = <AppHeader title={texts.fundsTitle} onBack={() => navigation.goBack()} />;
  const footer = (
    <BottomActionBar reason={blockedReason}>
      <Button
        flex
        title={texts.reviewTransfer(direction)}
        disabled={Boolean(blockedReason)}
        onPress={() => navigation.navigate('FundsReview', { direction, amount: check.amount })}
      />
    </BottomActionBar>
  );

  return (
    <Screen header={header} fullWidth noBottomInset footer={footer}>
      <View style={styles.group}>
        {pending.data ? (
          <Notice
            kind="warning"
            title={texts.transferPendingTitle}
            body={texts.transferPendingBody}
            action={{
              label: texts.pendingBannerAction,
              onPress: () => navigation.navigate('FundsResult', { result: 'uncertain', pending: pending.data }),
            }}
          />
        ) : null}
        {accountStatus === 'error' ? (
          <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
        ) : null}
        {accountStatus === 'empty' ? <Notice kind="info" title={texts.accountEmpty} /> : null}

        <SegmentedControl
          label={texts.fundsDirectionLabel}
          items={DIRECTIONS}
          value={direction}
          onChange={(next) => navigation.setParams({ direction: next })}
        />
        <View style={styles.card}>
          <AmountField
            label={texts.amountLabel}
            aside={!isTopUp && withdrawable ? texts.withdrawableAside(formatRupiah(withdrawable)) : null}
            value={amountDigits}
            onChangeText={changeAmount}
            presets={presets}
            presetsLabel={texts.quickAmountsLabel}
            error={showIssue ? transferIssueMessage(check.issue) : null}
          />
        </View>

        {cash.error && !cash.data ? (
          <InlineError title={texts.fundsCashErrorTitle} error={cash.error} onRetry={cash.refetch} />
        ) : (
          <CashChange
            beforeLabel={texts.cashNow}
            before={cash.data?.settledCash ?? null}
            afterLabel={texts.cashAfterLabel(direction)}
            after={after}
            isLoading={!cash.data}
          />
        )}
        {cash.data && cash.error ? (
          <StaleNotice updatedAt={cash.updatedAt} error={cash.error} onRetry={cash.refetch} />
        ) : null}
        <Notice kind="info" title={texts.virtualMoneyTitle} body={texts.virtualMoneyBody} />
      </View>

      <Divider kind="section" />
      <TransferHistory query={history} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Frame I17 "Grup": padding 12/20, jarak 16. */
  group: {
    paddingTop: space.s12,
    paddingBottom: space.s20,
    paddingHorizontal: space.s20,
    gap: space.s16,
  },
  /** Kartu isian, sama dengan kartu harga dan jumlah di form order. */
  card: {
    padding: space.s16,
    borderRadius: radius.r16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
});
