import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatTimeWib } from '../../utils/datetime';
import { formatDuration, sessionState } from '../../utils/market';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Skeleton from '../atoms/Skeleton';

/** Warna titik per keadaan sesi. Keadaan selalu juga tertulis. */
const DOT = {
  open: colors.gain,
  before: colors.amber,
  break: colors.amber,
  after: colors.textSubtle,
  holiday: colors.textSubtle,
};

/**
 * Papan sesi bursa di atas daftar Pasar: keadaan pasar sekarang (buka/istirahat/belum buka/selesai/libur) dan,
 * pada hari bursa, garis waktu sesi dari jam buka ke jam tutup dengan penanda "sekarang".
 * Jam dari GET /market/sessions/today; papan menghitung ulang tiap 30 detik tanpa request baru.
 *
 * @param {object} props
 * @param {{ data: import('../../services/instrumentService').MarketSession|null, error: any, isLoading: boolean }} props.session
 * @returns {JSX.Element}
 */
export default function MarketSessionBoard({ session }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  if (!session.data && session.isLoading) {
    return (
      <View style={styles.board} accessibilityState={{ busy: true }}>
        <Skeleton width={140} height={18} />
        <Skeleton width={260} height={8} />
      </View>
    );
  }

  const state = sessionState(session.data, now);
  const opens = state.opensAt ? formatTimeWib(state.opensAt) : '';
  const closes = state.closesAt ? formatTimeWib(state.closesAt) : '';
  const hasDay = ['before', 'open', 'break', 'after'].includes(state.kind);

  let title = texts.sessionUnknown;
  let side = null;
  let caption = null;
  if (state.kind === 'open') {
    title = texts.sessionOpen;
    side = texts.sessionClosesAt(closes);
    caption = texts.sessionTimeLeft(formatDuration(state.minutesLeft));
  } else if (state.kind === 'break') {
    title = texts.sessionBreak;
    side = texts.sessionResumesAt(formatTimeWib(state.resumesAt));
    caption = texts.sessionResumesIn(formatDuration(state.minutesLeft));
  } else if (state.kind === 'before') {
    title = texts.sessionBefore;
    side = texts.sessionOpensAt(opens);
    caption = texts.sessionStartsIn(formatDuration(state.minutesLeft));
  } else if (state.kind === 'after') {
    title = texts.sessionAfter;
    side = texts.sessionClosedAt(closes);
  } else if (state.kind === 'holiday') {
    title = texts.sessionHoliday;
    caption = texts.sessionHolidayBody;
  }
  const percent = Math.round(state.progress / 10);

  return (
    <View style={styles.board} accessible accessibilityLabel={[title, side, caption].filter(Boolean).join(', ')}>
      <View style={styles.top}>
        <View style={[styles.dot, { backgroundColor: DOT[state.kind] ?? colors.lineStrong }]} />
        <View style={styles.flex}>
          <AppText variant="sectionTitle">{title}</AppText>
        </View>
        {side ? (
          <AppText variant="small" color={colors.textMuted}>
            {side}
          </AppText>
        ) : null}
      </View>

      {hasDay ? (
        <View style={styles.timeline}>
          <View
            style={styles.track}
            accessibilityRole="progressbar"
            accessibilityLabel={texts.sessionProgressLabel(percent)}
            accessibilityValue={{ min: 0, max: 100, now: percent }}
          >
            <View style={[styles.fill, { flex: state.progress }, state.kind === 'after' && styles.fillDone]} />
            <View style={{ flex: 1000 - state.progress }} />
          </View>
          <View style={styles.ends}>
            <AppText variant="caption" color={colors.textSubtle} tabular>
              {opens}
            </AppText>
            {caption ? (
              <AppText variant="captionStrong" color={state.kind === 'open' ? colors.gain : colors.amber}>
                {caption}
              </AppText>
            ) : null}
            <AppText variant="caption" color={colors.textSubtle} tabular>
              {closes}
            </AppText>
          </View>
        </View>
      ) : caption ? (
        <AppText variant="small" color={colors.textMuted}>
          {caption}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    gap: space.s12,
    padding: space.s16,
    borderRadius: radius.r16,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: radius.pill,
  },
  flex: {
    flex: 1,
  },
  timeline: {
    gap: space.s8,
  },
  track: {
    flexDirection: 'row',
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
    backgroundColor: colors.sunken,
  },
  fill: {
    backgroundColor: colors.tealDark,
  },
  fillDone: {
    backgroundColor: colors.lineStrong,
  },
  ends: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s8,
  },
});
