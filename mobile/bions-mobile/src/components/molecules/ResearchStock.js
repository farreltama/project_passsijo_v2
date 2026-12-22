import { StyleSheet, View } from 'react-native';
import { useQuote } from '../../hooks/useStockData';
import { colors, space } from '../../theme';
import { formatPrice } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';

/**
 * Satu saham yang disebut riset (frame L2 "Saham di tulisan ini"): kode, nama + harga terakhir, lalu tombol
 * sekunder "Buka halaman <kode>". Tidak ada tombol beli langsung: order dibuat dari Detail saham.
 *
 * @param {object} props
 * @param {string} props.symbol
 * @param {{ instrumentId: number, name: string } | null | undefined} props.instrument Null bila kode tidak ada di pasar.
 * @param {number} props.reloadKey
 * @param {(instrument: any) => void} props.onOpen
 * @returns {JSX.Element}
 */
export default function ResearchStock({ symbol, instrument, reloadKey, onOpen }) {
  if (!instrument) return <StockText symbol={symbol} detail={texts.researchStockUnknown} />;
  return <KnownStock symbol={symbol} instrument={instrument} reloadKey={reloadKey} onOpen={onOpen} />;
}

/** Saham yang ada di pasar simulasi: harga terakhir dimuat dari /quote. */
function KnownStock({ symbol, instrument, reloadKey, onOpen }) {
  const quote = useQuote(instrument.instrumentId, reloadKey);
  const last = formatPrice(quote.data?.lastPrice ?? null);
  return (
    <View style={styles.wrapper}>
      <StockText symbol={symbol} detail={last ? texts.researchStockLine(instrument.name, last) : instrument.name} />
      <Button variant="secondary" title={texts.researchOpenStock(symbol)} onPress={() => onOpen(instrument)} />
    </View>
  );
}

function StockText({ symbol, detail }) {
  return (
    <View>
      <AppText variant="label">{symbol}</AppText>
      <AppText variant="small" color={colors.textSubtle}>
        {detail}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: space.s12,
  },
});
