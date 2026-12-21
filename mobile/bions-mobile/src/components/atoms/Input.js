import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fontFamily, inputHeight, radius, space, typeScale } from '../../theme';
import AppText from './AppText';

/**
 * Kolom isian dengan label dan pesan error. Tinggi minimal 52 dp.
 * Nilai disimpan sebagai string (harga dan lot diparse di utils, bukan di sini).
 *
 * @param {object} props
 * @param {string} props.label Label di atas kolom.
 * @param {string} props.value Nilai saat ini (string).
 * @param {(text: string) => void} props.onChangeText Dipanggil saat teks berubah.
 * @param {'default'|'numeric'} [props.keyboardType='default'] Gunakan numeric untuk harga dan lot.
 * @param {string} [props.placeholder] Teks petunjuk.
 * @param {boolean} [props.secureTextEntry=false] Sembunyikan isi (password).
 * @param {'none'|'sentences'} [props.autoCapitalize='sentences'] Huruf besar otomatis.
 * @param {boolean} [props.editable=true] Matikan isian saat mengirim.
 * @param {() => void} [props.onSubmitEditing] Tombol selesai di keyboard.
 * @param {string} [props.error] Pesan error. Bila ada, ditampilkan dengan role alert.
 * @returns {JSX.Element}
 */
export default function Input({
  label,
  value,
  onChangeText,
  keyboardType = 'default',
  placeholder,
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  editable = true,
  onSubmitEditing,
  error,
}) {
  return (
    <View style={styles.wrapper}>
      <AppText variant="small" color={colors.textMuted}>
        {label}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        secureTextEntry={secureTextEntry}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        editable={editable}
        onSubmitEditing={onSubmitEditing}
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={label}
        style={[styles.input, error ? styles.inputError : null]}
      />
      {error ? (
        <View accessibilityRole="alert">
          <AppText variant="caption" color={colors.loss}>
            {error}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Frame A1: jarak label ke kotak 8. */
  wrapper: {
    gap: space.s8,
  },
  input: {
    minHeight: inputHeight,
    paddingHorizontal: space.s16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.r12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily,
    fontSize: typeScale.body.fontSize,
  },
  inputError: {
    borderColor: colors.loss,
  },
});
