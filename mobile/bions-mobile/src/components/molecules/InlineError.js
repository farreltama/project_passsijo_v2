import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { errorMessage } from '../../utils/errors';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';
import Icon from '../atoms/Icon';

/**
 * Galat tanpa data (frame S2/S3): judul, pesan tenang, kode rujukan, tombol Coba lagi.
 * Bukan daftar kosong dan bukan angka 0.
 *
 * @param {object} props
 * @param {string} props.title Mis. "Saldo tidak dapat dimuat".
 * @param {any} props.error ApiError dari service.
 * @param {() => void} props.onRetry
 * @param {string} [props.body] Pesan pengganti; default dari errorMessage().
 * @returns {JSX.Element}
 */
export default function InlineError({ title, error, onRetry, body }) {
  return (
    <View style={styles.box} accessibilityRole="alert">
      <View style={styles.titleRow}>
        <Icon name="warning-circle" size={24} color={colors.loss} />
        <View style={styles.flex}>
          <AppText variant="headerTitle">{title}</AppText>
        </View>
      </View>
      <AppText variant="small" color={colors.textMuted}>
        {body ?? errorMessage(error, { includeReference: false })}
      </AppText>
      {error?.requestId ? (
        <AppText variant="caption" color={colors.textSubtle}>
          {texts.requestId(error.requestId)}
        </AppText>
      ) : null}
      <Button title={texts.retry} variant="secondary" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.lossTint,
    borderRadius: radius.r20,
    padding: space.s16,
    gap: space.s12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
  },
  flex: {
    flex: 1,
  },
});
