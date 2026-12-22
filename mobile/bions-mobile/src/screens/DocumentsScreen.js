import { useEffect, useRef, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Skeleton from '../components/atoms/Skeleton';
import AppHeader from '../components/molecules/AppHeader';
import ChipGroup from '../components/molecules/ChipGroup';
import Divider from '../components/molecules/Divider';
import DocumentRow from '../components/molecules/DocumentRow';
import EmptyState from '../components/molecules/EmptyState';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import Pager from '../components/molecules/Pager';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import Toast from '../components/molecules/Toast';
import { DOCUMENT_PAGE_SIZE, useAccountRuns, useDocument, useDocuments } from '../hooks/useAccountData';
import { useFocusReload } from '../hooks/useFocusReload';
import { openDocumentPdf, requestStatement } from '../services/documentService';
import { useAccountStore } from '../store/useAccountStore';
import { colors, space } from '../theme';
import { DOCUMENT_FILTERS, documentTitle, lastFinishedMonth, monthLabel, runNumberOf } from '../utils/documents';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/** Dokumen PENDING dicek ulang tiap 5 detik, paling banyak 12 kali (1 menit), selama layar terbuka. */
const POLL_MS = 5000;
const POLL_MAX = 12;

/**
 * Dokumen (frame A7): konfirmasi order dan laporan bulanan dari server, dengan status pembuatan.
 * Unduhan aktif setelah dokumen siap. Laporan bulan lalu bisa diminta (POST /statements, aman diulang).
 * Params: { filter?, page?, documentId? } — documentId dari tautan notifikasi, ditampilkan paling atas.
 *
 * @returns {JSX.Element}
 */
export default function DocumentsScreen({ navigation, route }) {
  const filterKey = route.params?.filter ?? 'all';
  const page = route.params?.page ?? 1;
  const focusId = route.params?.documentId ?? null;
  const accountId = useAccountStore((s) => s.activeAccountId);
  const activeRunId = useAccountStore((s) => s.activePaperRunId);
  const activeRunNumber = useAccountStore((s) => s.activeRunNumber);
  const accountStatus = useAccountStore((s) => s.status);
  const accountError = useAccountStore((s) => s.error);
  const loadAccount = useAccountStore((s) => s.load);
  const focusTick = useFocusReload();
  const [tick, setTick] = useState(0);
  const reloadKey = focusTick + tick;
  const type = DOCUMENT_FILTERS.find((item) => item.key === filterKey)?.type ?? null;
  const list = useDocuments(accountId, type, page, reloadKey);
  const focused = useDocument(focusId, reloadKey);
  const accountRuns = useAccountRuns(accountId, focusTick);
  const runs = [...(accountRuns.data ?? []), { paperRunId: activeRunId, runNumber: activeRunNumber }];
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);
  const [failure, setFailure] = useState(null);
  const [isRequesting, setRequesting] = useState(false);
  const polls = useRef(0);
  const month = lastFinishedMonth();

  useEffect(() => {
    if (accountStatus === 'idle') loadAccount();
  }, [accountStatus, loadAccount]);

  const hasPending = [...(list.data?.data ?? []), focused.data].some((doc) => doc?.status === 'PENDING');
  useEffect(() => {
    if (!hasPending || list.isLoading || polls.current >= POLL_MAX) return undefined;
    const timer = setTimeout(() => {
      polls.current += 1;
      setTick((value) => value + 1);
    }, POLL_MS);
    return () => clearTimeout(timer);
  }, [hasPending, list.isLoading, list.updatedAt]);

  async function download(doc) {
    if (busyId) return;
    setBusyId(doc.documentId);
    try {
      await openDocumentPdf(doc, documentTitle(doc));
    } catch (error) {
      Alert.alert(texts.researchDownloadFailed, errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  async function askStatement() {
    if (isRequesting || !accountId) return;
    setRequesting(true);
    setFailure(null);
    try {
      const doc = await requestStatement(accountId, month);
      setToast(
        doc.status === 'GENERATED'
          ? texts.docStatementExists(monthLabel(month))
          : texts.docStatementQueued(monthLabel(month)),
      );
      polls.current = 0;
      setTick((value) => value + 1);
    } catch (error) {
      setFailure(error);
    } finally {
      setRequesting(false);
    }
  }

  const header = <AppHeader title={texts.docTitle} onBack={() => navigation.goBack()} />;
  if (accountStatus !== 'ready') {
    return (
      <Screen header={header}>
        {accountStatus === 'error' ? (
          <InlineError title={texts.accountErrorTitle} error={accountError} onRetry={loadAccount} />
        ) : accountStatus === 'empty' ? (
          <Notice kind="info" title={texts.accountEmpty} />
        ) : (
          <Skeleton width="80%" height={20} />
        )}
      </Screen>
    );
  }

  const data = list.data;
  const renderRow = (doc) => (
    <DocumentRow
      document={doc}
      runNumber={runNumberOf(runs, doc.paperRunId)}
      isBusy={busyId === doc.documentId}
      onDownload={() => download(doc)}
    />
  );
  const listHeader = (
    <View style={styles.top}>
      {toast ? <Toast message={toast} onHide={() => setToast(null)} /> : null}
      <ChipGroup
        label={texts.docFilterLabel}
        items={DOCUMENT_FILTERS.map((item) => ({ key: item.key, label: texts.docFilters[item.key] }))}
        value={filterKey}
        onChange={(next) => navigation.setParams({ filter: next, page: 1 })}
      />
      {data && list.error ? <StaleNotice updatedAt={list.updatedAt} error={list.error} onRetry={list.refetch} /> : null}
      {focused.data ? (
        <View style={styles.focused}>
          <View style={styles.focusedLabel}>
            <AppText variant="label" color={colors.textSubtle}>
              {texts.docFromNotification}
            </AppText>
          </View>
          {renderRow(focused.data)}
        </View>
      ) : null}
    </View>
  );

  let empty = null;
  if (!data && list.error) {
    empty = <InlineError title={texts.docErrorTitle} error={list.error} onRetry={list.refetch} />;
  } else if (!data) {
    empty = <Skeleton width="80%" height={20} />;
  } else {
    empty = <EmptyState icon="file-text" title={texts.docEmptyTitle} body={texts.docEmptyBody} />;
  }

  return (
    <Screen header={header} scroll={false}>
      <FlatList
        data={data?.data ?? []}
        keyExtractor={(doc) => String(doc.documentId)}
        renderItem={({ item }) => renderRow(item)}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={<View style={styles.padded}>{empty}</View>}
        ListFooterComponent={
          <View style={styles.footer}>
            {data ? (
              <Pager
                page={data.page}
                pageSize={data.pageSize ?? DOCUMENT_PAGE_SIZE}
                total={data.total}
                onChange={(next) => navigation.setParams({ page: next })}
              />
            ) : null}
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.docNote}
            </AppText>
            {failure ? <Notice kind="error" title={texts.docStatementFailed} body={errorMessage(failure)} /> : null}
            <Button
              variant="secondary"
              title={texts.docAskStatement(monthLabel(month))}
              onPress={askStatement}
              loading={isRequesting}
            />
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={tick > 0 && list.isLoading && polls.current === 0}
            onRefresh={() => {
              polls.current = 0;
              setTick((value) => value + 1);
            }}
            tintColor={colors.tealDark}
          />
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
    paddingBottom: space.s8,
    gap: space.s12,
  },
  focused: {
    marginHorizontal: -space.s20,
    paddingTop: space.s8,
    backgroundColor: colors.tealTint,
  },
  focusedLabel: {
    paddingHorizontal: space.s20,
  },
  padded: {
    padding: space.s20,
  },
  footer: {
    paddingTop: space.s16,
    paddingHorizontal: space.s20,
    paddingBottom: space.s32,
    gap: space.s16,
  },
});
