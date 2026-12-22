import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatRupiah, HIDDEN_MONEY, moneySign, signedPercent, toCents } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import DetailCard, { DetailRow } from './DetailCard';
import InfoNote from './InfoNote';
import InlineError from './InlineError';
import StaleNotice from './StaleNotice';

/** Nilai uang bukan nol (null dianggap nol). */
function isNonZero(value) {
  const cents = toCents(value);
  return cents !== null && cents !== 0n;
}

/**
 * Bagian bawah Portofolio (frame I11): catatan settle, kartu Kas, kotak Laba/rugi dan imbal hasil, lalu satu
 * baris run aktif. Utang/piutang belum settle hanya tampil bila bukan nol. Imbal hasil dihitung server
 * (`returnPercent`: laba bersih ÷ dana yang disetor); null → "Belum tersedia", bukan 0%.
 *
 * @param {object} props
 * @param {{ data: import('../../services/accountService').Cash|null, error: any, updatedAt: number|null, refetch: () => void }} props.cash
 * @param {import('../../services/accountService').Performance|null} props.perf
 * @param {boolean} props.hidden Nilai rupiah disembunyikan.
 * @param {string|null} props.runLine Mis. "Akun Simulasi Budi, Run 1"; null bila akun belum siap.
 * @returns {JSX.Element}
 */
export default function PortfolioDetails({ cash, perf, hidden, runLine }) {
  const cashData = cash.data;
  return (
    <View style={styles.wrapper}>
      <InfoNote text={texts.portfolioSettleNote} />

      {!cashData && cash.error ? (
        <InlineError title={texts.cashLoadErrorTitle} error={cash.error} onRetry={cash.refetch} />
      ) : (
        <DetailCard title={texts.cashTitle}>
          <DetailRow
            label={texts.settledCash}
            value={formatRupiah(cashData?.settledCash)}
            pending={!cashData}
            hidden={hidden}
          />
          <DetailRow
            label={texts.buyingPower}
            value={formatRupiah(cashData?.buyingPower)}
            pending={!cashData}
            hidden={hidden}
            strong
          />
          <DetailRow
            label={texts.reservedForBuy}
            value={formatRupiah(cashData?.reservedForBuyOrders)}
            pending={!cashData}
            hidden={hidden}
          />
          {isNonZero(perf?.unsettledBuyPayables) ? (
            <DetailRow label={texts.unsettledBuy} value={formatRupiah(perf.unsettledBuyPayables)} hidden={hidden} />
          ) : null}
          {isNonZero(perf?.unsettledSellReceivables) ? (
            <DetailRow
              label={texts.unsettledSell}
              value={formatRupiah(perf.unsettledSellReceivables)}
              hidden={hidden}
            />
          ) : null}
        </DetailCard>
      )}
      {cashData && cash.error ? (
        <StaleNotice updatedAt={cash.updatedAt} error={cash.error} onRetry={cash.refetch} />
      ) : null}

      <View style={styles.section}>
        <View accessibilityRole="header" style={styles.title}>
          <AppText variant="label" color={colors.textMuted}>
            {texts.pnlTitle}
          </AppText>
        </View>
        <View style={styles.tiles}>
          <PnlTile label={texts.unrealizedPnl} {...moneyFigure(perf?.unrealizedProfitLoss)} hidden={hidden} />
          <PnlTile label={texts.realizedPnl} {...moneyFigure(perf?.realizedProfitLoss)} hidden={hidden} />
        </View>
        <View style={styles.tiles}>
          <PnlTile label={texts.returnPercent} {...signedPercent(perf?.returnPercent)} hidden={hidden} />
        </View>
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.returnPercentNote}
        </AppText>
      </View>

      {runLine ? (
        <AppText variant="caption" color={colors.textSubtle} align="center">
          {texts.runFooter(runLine)}
        </AppText>
      ) : null}
    </View>
  );
}

/** Tanda dan teks rupiah untuk PnlTile. */
function moneyFigure(value) {
  return { sign: moneySign(value), text: formatRupiah(value, { signed: true }) };
}

/**
 * Kotak laba/rugi: latar hijau/merah lembut, angka bertanda + ikon arah (tidak hanya warna).
 *
 * @param {{ label: string, sign?: 1|-1|0|null, text?: string|null, hidden: boolean }} props
 * @returns {JSX.Element}
 */
function PnlTile({ label, sign, text, hidden }) {
  const color = sign === 1 ? colors.gain : sign === -1 ? colors.loss : colors.text;
  const tint = sign === 1 ? colors.gainTint : sign === -1 ? colors.lossTint : colors.canvas;
  return (
    <View
      style={[styles.tile, { backgroundColor: tint }]}
      accessible
      accessibilityLabel={`${label}: ${hidden ? texts.balanceHidden : (text ?? texts.notAvailable)}`}
    >
      <AppText variant="caption" color={colors.textMuted}>
        {label}
      </AppText>
      <View style={styles.tileValue}>
        {sign === 1 || sign === -1 ? (
          <Icon name={sign === 1 ? 'caret-up-fill' : 'caret-down-fill'} size={14} color={color} />
        ) : null}
        <AppText variant="valueStrong" color={text ? color : colors.textSubtle} numberOfLines={1} fit>
          {hidden ? HIDDEN_MONEY : (text ?? texts.notAvailable)}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s20,
    paddingTop: space.s12,
    paddingBottom: space.s32,
    paddingHorizontal: space.s20,
  },
  section: {
    gap: space.s8,
  },
  title: {
    paddingHorizontal: space.s4,
  },
  tiles: {
    flexDirection: 'row',
    gap: space.s12,
  },
  tile: {
    flex: 1,
    gap: space.s4,
    padding: space.s12,
    borderRadius: radius.r16,
  },
  tileValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s4,
  },
});
