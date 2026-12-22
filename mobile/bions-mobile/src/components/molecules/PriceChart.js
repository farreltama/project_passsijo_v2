import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { colors, space } from '../../theme';
import { formatShortDate } from '../../utils/datetime';
import { formatPrice, fromCents } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Icon from '../atoms/Icon';
import Skeleton from '../atoms/Skeleton';
import InlineError from './InlineError';

const HEIGHT = 200;
const PLOT_TOP = 24;
const PLOT_BOTTOM = 174;
const LABEL_WIDTH = 52;
const INFO_HEIGHT = 44;

/**
 * Grafik garis harga penutupan (frame I3) dengan react-native-svg, tanpa library chart (MB-D12 fallback).
 * Kurang dari 2 titik → pesan "Riwayat harga belum tersedia" (frame S5), bukan kurva karangan.
 *
 * Sentuh/geser grafik → garis penanda + keterangan hari itu (tanggal, penutupan, tertinggi, terendah)
 * di baris atas. Pilihan disimpan per tanggal: ganti periode yang tidak memuat tanggal itu → pilihan hilang.
 * Tanpa library gesture: memakai responder bawaan React Native. Pembaca layar: role "adjustable",
 * geser atas/bawah untuk pindah hari.
 *
 * @param {object} props
 * @param {Array<{ date: string, cents: bigint, close: string, high?: string|null, low?: string|null }>|null} props.points Dari chartPoints().
 * @param {boolean} props.isLoading
 * @param {any} props.error
 * @param {() => void} props.onRetry
 * @param {string} props.accessibilityLabel
 * @returns {JSX.Element}
 */
export default function PriceChart({ points, isLoading, error, onRetry, accessibilityLabel }) {
  const [width, setWidth] = useState(0);
  const [selectedDate, setSelectedDate] = useState(/** @type {string|null} */ (null));

  if (!points && isLoading) {
    return (
      <View style={styles.box} accessibilityState={{ busy: true }}>
        <Skeleton width="100%" height={HEIGHT} />
      </View>
    );
  }
  if (!points && error) {
    return <InlineError title={texts.chartErrorTitle} error={error} onRetry={onRetry} />;
  }
  if (!points || points.length < 2) {
    return (
      <View style={[styles.box, styles.empty]}>
        <Icon name="chart-line-up" size={28} color={colors.lineStrong} />
        <AppText variant="label" color={colors.textMuted} align="center">
          {texts.chartEmptyTitle}
        </AppText>
        <AppText variant="caption" color={colors.textSubtle} align="center">
          {texts.chartEmptyBody}
        </AppText>
      </View>
    );
  }

  const plotWidth = Math.max(0, width - LABEL_WIDTH);
  let min = points[0].cents;
  let max = points[0].cents;
  for (const point of points) {
    if (point.cents < min) min = point.cents;
    if (point.cents > max) max = point.cents;
  }
  const range = max - min;
  // Posisi piksel adalah rasio, bukan perhitungan uang: BigInt dipakai sampai menjadi rasio.
  const yOf = (cents) => {
    const ratio = range === 0n ? 0.5 : Number(((cents - min) * 10000n) / range) / 10000;
    return PLOT_BOTTOM - ratio * (PLOT_BOTTOM - PLOT_TOP);
  };
  const xOf = (index) => (plotWidth * index) / (points.length - 1);
  const coords = points.map((point, index) => [xOf(index), yOf(point.cents)]);
  const line = coords.map(([x, y], index) => `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const area = `${line}L${plotWidth.toFixed(1)} ${PLOT_BOTTOM}L0 ${PLOT_BOTTOM}Z`;
  const mid = min + range / 2n;
  const gridValues = [max, mid, min];
  const [lastX, lastY] = coords[coords.length - 1];

  const foundIndex = selectedDate ? points.findIndex((point) => point.date === selectedDate) : -1;
  const selectedIndex = foundIndex >= 0 ? foundIndex : null;
  const selected = selectedIndex !== null ? points[selectedIndex] : null;

  /** Titik terdekat dari posisi jari (x relatif ke area plot). */
  const selectAt = (x) => {
    if (plotWidth <= 0) return;
    const ratio = Math.min(1, Math.max(0, x / plotWidth));
    const index = Math.round(ratio * (points.length - 1));
    const date = points[index].date;
    if (date !== selectedDate) setSelectedDate(date);
  };

  /** Pembaca layar: geser atas/bawah pindah satu hari; mulai dari hari terakhir. */
  const stepBy = (delta) => {
    const from = selectedIndex ?? points.length;
    const index = Math.min(points.length - 1, Math.max(0, from + delta));
    setSelectedDate(points[index].date);
  };

  const dayText = selected ? `${formatShortDate(selected.date)} ${selected.date.slice(0, 4)}` : '';
  const closeText = selected ? (formatPrice(selected.close) ?? texts.notAvailable) : '';
  const highText = selected?.high ? formatPrice(selected.high) : null;
  const lowText = selected?.low ? formatPrice(selected.low) : null;

  return (
    <View>
      <View style={styles.info} accessibilityLiveRegion="polite">
        {selected ? (
          <>
            <View style={styles.infoMain}>
              <AppText variant="caption" color={colors.textSubtle}>
                {dayText}
              </AppText>
              <AppText variant="bodyStrong">{`${texts.chartClose} ${closeText}`}</AppText>
            </View>
            {highText || lowText ? (
              <View style={styles.infoSide}>
                {highText ? (
                  <AppText variant="caption" color={colors.textSubtle} align="right">
                    {`${texts.chartHigh} ${highText}`}
                  </AppText>
                ) : null}
                {lowText ? (
                  <AppText variant="caption" color={colors.textSubtle} align="right">
                    {`${texts.chartLow} ${lowText}`}
                  </AppText>
                ) : null}
              </View>
            ) : null}
          </>
        ) : (
          <AppText variant="caption" color={colors.textSubtle}>
            {texts.chartTouchPrompt}
          </AppText>
        )}
      </View>

      <View
        style={styles.box}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={texts.chartAdjustHint}
        accessibilityValue={
          selected ? { text: texts.chartDayLabel(dayText, closeText, highText, lowText) } : { text: texts.chartHint }
        }
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(event) => stepBy(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        {width > 0 ? (
          <>
            {/* Area sentuh hanya selebar plot; Svg tidak menerima sentuhan supaya locationX relatif ke area ini. */}
            <View
              style={[styles.touch, { width: plotWidth }]}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderGrant={(event) => selectAt(event.nativeEvent.locationX)}
              onResponderMove={(event) => selectAt(event.nativeEvent.locationX)}
              // Gulir vertikal halaman tetap boleh mengambil alih sentuhan.
              onResponderTerminationRequest={() => true}
            >
              <Svg width={plotWidth} height={HEIGHT} pointerEvents="none">
                {gridValues.map((value, position) => (
                  <Line
                    key={['top', 'middle', 'bottom'][position]}
                    x1={0}
                    x2={plotWidth}
                    y1={yOf(value)}
                    y2={yOf(value)}
                    stroke={colors.line}
                    strokeWidth={1}
                  />
                ))}
                <Path d={area} fill={colors.tealTint} />
                <Path
                  d={line}
                  fill="none"
                  stroke={colors.tealLine}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {selectedIndex !== null ? (
                  <>
                    <Line
                      x1={coords[selectedIndex][0]}
                      x2={coords[selectedIndex][0]}
                      y1={PLOT_TOP - space.s8}
                      y2={PLOT_BOTTOM}
                      stroke={colors.textSubtle}
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />
                    <Circle
                      cx={coords[selectedIndex][0]}
                      cy={coords[selectedIndex][1]}
                      r={6}
                      fill={colors.tealDark}
                      stroke={colors.surface}
                      strokeWidth={2}
                    />
                  </>
                ) : (
                  <Circle cx={lastX} cy={lastY} r={5} fill={colors.tealDark} stroke={colors.surface} strokeWidth={2} />
                )}
              </Svg>
            </View>
            {gridValues.map((value, position) => (
              <View
                key={['top', 'middle', 'bottom'][position]}
                style={[styles.axisLabel, { top: yOf(value) - 8 }]}
                pointerEvents="none"
              >
                <AppText variant="caption" color={colors.textSubtle}>
                  {formatPrice(fromCents(value - (value % 100n)), { cents: false })}
                </AppText>
              </View>
            ))}
            <View style={[styles.dates, { width: plotWidth }]} pointerEvents="none">
              <AppText variant="caption" color={colors.textSubtle}>
                {formatShortDate(points[0].date)}
              </AppText>
              <AppText variant="caption" color={colors.textSubtle}>
                {formatShortDate(points[points.length - 1].date)}
              </AppText>
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    height: HEIGHT,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s8,
    paddingHorizontal: space.s32,
  },
  /** Baris keterangan hari terpilih: tinggi tetap supaya grafik tidak melompat saat disentuh. */
  info: {
    minHeight: INFO_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s12,
    marginBottom: space.s4,
  },
  infoMain: {
    flexShrink: 1,
  },
  infoSide: {
    alignItems: 'flex-end',
  },
  touch: {
    height: HEIGHT,
  },
  axisLabel: {
    position: 'absolute',
    right: 0,
    width: LABEL_WIDTH - space.s8,
  },
  dates: {
    position: 'absolute',
    top: PLOT_BOTTOM + space.s8,
    left: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
