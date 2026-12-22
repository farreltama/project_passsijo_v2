import { useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Avatar from '../components/atoms/Avatar';
import Skeleton from '../components/atoms/Skeleton';
import AppHeader from '../components/molecules/AppHeader';
import Divider from '../components/molecules/Divider';
import InfoRow from '../components/molecules/InfoRow';
import InlineError from '../components/molecules/InlineError';
import Notice from '../components/molecules/Notice';
import ResearchAttachment from '../components/molecules/ResearchAttachment';
import ResearchAuthors from '../components/molecules/ResearchAuthors';
import ResearchStock from '../components/molecules/ResearchStock';
import Screen from '../components/molecules/Screen';
import SectionHeader from '../components/molecules/SectionHeader';
import StaleNotice from '../components/molecules/StaleNotice';
import { useFocusReload } from '../hooks/useFocusReload';
import { useInstrumentsBySymbol, useResearch } from '../hooks/useResearchData';
import { openResearchPdf } from '../services/researchFile';
import { colors, space } from '../theme';
import { errorMessage } from '../utils/errors';
import { researchTypeLabel, researchVersionLine } from '../utils/research';
import { texts } from '../utils/texts';

const NO_SYMBOLS = [];

/**
 * Detail riset (frame L2). API tidak mengirim ringkasan atau isi per bagian: isi lengkap ada di lampiran PDF,
 * jadi layar ini menampilkan penulis, versi, jenis, lampiran, dan saham yang dibahas. Trading idea dari server
 * sengaja tidak ditampilkan (keputusan pemilik 17 Des 2026: riset untuk belajar, bukan ajakan membeli/menjual).
 *
 * Params: { documentId, title? } (title dipakai selama data dimuat).
 *
 * @returns {JSX.Element}
 */
export default function ResearchDetailScreen({ navigation, route }) {
  const { documentId } = route.params;
  const reloadKey = useFocusReload();
  const research = useResearch(documentId, reloadKey);
  const doc = research.data;
  const version = doc?.currentVersion ?? null;
  const stocks = useInstrumentsBySymbol(doc?.symbols ?? NO_SYMBOLS);
  const [isDownloading, setDownloading] = useState(false);
  const downloadingRef = useRef(false);

  const openPdf = async () => {
    if (downloadingRef.current || !version) return;
    downloadingRef.current = true;
    setDownloading(true);
    try {
      await openResearchPdf({
        documentId,
        versionNo: version.versionNo,
        sha256: version.sha256,
        dialogTitle: doc.title,
      });
    } catch (error) {
      Alert.alert(texts.researchDownloadFailed, errorMessage(error), [{ text: texts.understood }]);
    } finally {
      downloadingRef.current = false;
      setDownloading(false);
    }
  };

  const header = <AppHeader title={texts.researchTitle} onBack={() => navigation.goBack()} />;

  if (!doc) {
    return (
      <Screen header={header} fullWidth>
        <View style={styles.group}>
          {research.error ? (
            <InlineError title={texts.researchErrorTitle} error={research.error} onRetry={research.refetch} />
          ) : (
            <>
              <Skeleton width="60%" height={16} />
              <Skeleton width="90%" height={26} />
              <Skeleton width="70%" height={18} />
            </>
          )}
        </View>
      </Screen>
    );
  }

  return (
    <Screen header={header} fullWidth>
      <View style={styles.group}>
        {research.error ? (
          <StaleNotice updatedAt={research.updatedAt} error={research.error} onRetry={research.refetch} />
        ) : null}
        <View style={styles.author}>
          <Avatar name={doc.publisher} />
          <View style={styles.flex}>
            <AppText variant="small">{doc.publisher}</AppText>
            <AppText variant="caption" color={colors.textSubtle}>
              {researchVersionLine(doc)}
            </AppText>
          </View>
        </View>
        <View accessibilityRole="header">
          <AppText variant="title">{doc.title}</AppText>
        </View>
        <Notice kind="info" title={texts.researchAttachmentTitle} body={texts.researchContentNote} />
      </View>
      <Divider />
      <View style={styles.rows}>
        <InfoRow label={texts.researchType} value={researchTypeLabel(doc.documentType)} />
        {version?.reportingPeriod ? <InfoRow label={texts.researchPeriod} value={version.reportingPeriod} /> : null}
        {doc.licenseReference ? <InfoRow label={texts.researchLicense} value={doc.licenseReference} /> : null}
      </View>

      {version ? (
        <>
          <Divider kind="section" />
          <SectionHeader title={texts.researchAttachmentTitle} />
          <ResearchAttachment
            versionNo={version.versionNo}
            file={version.file}
            isBusy={isDownloading}
            onOpen={openPdf}
          />
        </>
      ) : null}

      {version?.authors?.length ? (
        <>
          <Divider kind="section" />
          <ResearchAuthors authors={version.authors} />
        </>
      ) : null}

      {doc.symbols?.length ? (
        <>
          <Divider kind="section" />
          <SectionHeader title={texts.researchStocksTitle} />
          <View style={styles.stocks}>
            {stocks.error && !stocks.data ? (
              <InlineError title={texts.stockErrorTitle} error={stocks.error} onRetry={stocks.refetch} />
            ) : null}
            {stocks.data
              ? doc.symbols.map((symbol) => (
                  <ResearchStock
                    key={symbol}
                    symbol={symbol}
                    instrument={stocks.data[symbol] ?? null}
                    reloadKey={reloadKey}
                    onOpen={(item) =>
                      navigation.navigate('StockDetail', { instrumentId: item.instrumentId, symbol: item.symbol })
                    }
                  />
                ))
              : null}
            {stocks.isLoading && !stocks.data ? <Skeleton width="100%" height={84} /> : null}
            <AppText variant="caption" color={colors.textSubtle}>
              {texts.researchStockNote}
            </AppText>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  /** Frame L2 "Grup": padding 16/20/8, jarak 12. */
  group: {
    paddingTop: space.s16,
    paddingBottom: space.s16,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
  author: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
  },
  flex: {
    flex: 1,
  },
  rows: {
    paddingVertical: space.s8,
    paddingHorizontal: space.s20,
  },
  stocks: {
    paddingBottom: space.s16,
    paddingHorizontal: space.s20,
    gap: space.s12,
  },
});
