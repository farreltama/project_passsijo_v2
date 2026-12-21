import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, minTouchSize, radius, space } from '../../theme';
import AppText from './AppText';

/**
 * Tombol aksi. Area tekan minimal 48 dp (keputusan 9A).
 * Keadaan disabled dan loading juga ditandai teks, tidak hanya warna.
 *
 * @param {object} props
 * @param {string} props.title Teks tombol.
 * @param {() => void} props.onPress Dipanggil saat ditekan.
 * @param {'primary'|'secondary'|'link'|'buy'|'sell'|'danger'} [props.variant='primary'] Gaya tombol. Satu primary per layar. link = teks tanpa latar. buy = tombol Beli (teal/900). sell = tombol Jual (merah loss). danger = garis dan teks merah untuk tindakan yang memengaruhi order (frame I13 "Batalkan sisa").
 * @param {boolean} [props.disabled=false] Matikan tombol.
 * @param {boolean} [props.loading=false] Tampilkan indikator dan matikan tombol.
 * @param {string} [props.loadingTitle] Teks di samping indikator saat loading, mis. "Mengirim..." (frame I8).
 * @param {string} [props.accessibilityLabel] Label untuk pembaca layar. Default: title.
 * @param {boolean} [props.flex=false] Isi ruang yang tersisa di baris (bilah aksi).
 * @returns {JSX.Element}
 */
export default function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  loadingTitle,
  accessibilityLabel,
  flex = false,
}) {
  const isInactive = disabled || loading;
  const isPrimary = variant === 'primary';
  const isSide = variant === 'buy' || variant === 'sell';
  const isFilled = isPrimary || isSide;
  let textColor = colors.tealDark;
  if (isFilled) textColor = disabled && !loading && isSide ? colors.textSubtle : colors.onPrimary;
  else if (variant === 'link') textColor = colors.link;
  else if (variant === 'danger') textColor = colors.loss;

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        flex && styles.flex,
        styles[variant],
        pressed && !isInactive && styles.pressed,
        // Saat loading warna tetap (frame I8 "Mengirim..."), hanya disabled yang memudar.
        disabled && !loading && (isSide ? styles.buyInactive : styles.inactive),
      ]}
    >
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator color={textColor} />
          {loadingTitle ? (
            <AppText variant="bodyStrong" color={textColor}>
              {loadingTitle}
            </AppText>
          ) : null}
        </View>
      ) : (
        <AppText variant={variant === 'link' ? 'body' : 'bodyStrong'} align="center" color={textColor}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTouchSize,
    minWidth: minTouchSize,
    paddingHorizontal: space.s20,
    borderRadius: radius.r12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s8,
  },
  primary: {
    backgroundColor: colors.primary,
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    /** Tombol sekunder file v2: garis teal/700, teks teal/900. */
    borderColor: colors.link,
  },
  buy: {
    backgroundColor: colors.tealDark,
  },
  /** Tombol Jual (frame I3, I12a): latar merah loss, teks putih. */
  sell: {
    backgroundColor: colors.loss,
  },
  /** Tombol Beli/Jual nonaktif di file v2: latar abu (sunken), bukan transparan. */
  buyInactive: {
    backgroundColor: colors.sunken,
  },
  link: {
    backgroundColor: colors.surface,
  },
  danger: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.loss,
  },
  pressed: {
    opacity: 0.85,
  },
  inactive: {
    opacity: 0.5,
  },
});
