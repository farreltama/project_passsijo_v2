import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fontFamily, radius, space, typeScale } from '../../theme';
import AppText from './AppText';

/**
 * Kolom teks banyak baris (frame C4 "Postingan baru", A8 pesan bantuan): garis tealLine saat fokus,
 * garis merah bila ada error. Label hanya untuk pembaca layar kecuali `showLabel`.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string} props.value
 * @param {(text: string) => void} props.onChangeText
 * @param {string} [props.placeholder]
 * @param {string|null} [props.error]
 * @param {boolean} [props.editable=true]
 * @param {number} [props.minHeight=140]
 * @param {boolean} [props.showLabel=false]
 * @param {boolean} [props.autoFocus=false]
 * @returns {JSX.Element}
 */
export default function TextArea({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  editable = true,
  minHeight = 140,
  showLabel = false,
  autoFocus = false,
}) {
  const [isFocused, setFocused] = useState(false);
  return (
    <View style={styles.wrapper}>
      {showLabel ? (
        <AppText variant="small" color={colors.textMuted}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        multiline
        textAlignVertical="top"
        editable={editable}
        autoFocus={autoFocus}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        accessibilityLabel={label}
        style={[
          styles.input,
          { minHeight },
          isFocused && styles.focused,
          error ? styles.error : null,
          !editable && styles.disabled,
        ]}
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
  wrapper: {
    gap: space.s8,
  },
  input: {
    paddingVertical: space.s12,
    paddingHorizontal: space.s16,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.r12,
    backgroundColor: colors.surface,
    color: colors.text,
    fontFamily,
    fontSize: typeScale.body.fontSize,
    lineHeight: typeScale.body.lineHeight,
  },
  focused: {
    borderWidth: 2,
    borderColor: colors.tealLine,
  },
  error: {
    borderColor: colors.loss,
  },
  disabled: {
    backgroundColor: colors.canvas,
  },
});
