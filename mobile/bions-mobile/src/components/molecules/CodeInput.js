import { StyleSheet, TextInput, View } from 'react-native';
import { codeBoxHeight, colors, radius, space } from '../../theme';
import AppText from '../atoms/AppText';

const LENGTH = 6;

/**
 * Enam kotak kode (frame A2). Satu TextInput transparan di atasnya menerima ketikan dan tempel.
 *
 * @param {object} props
 * @param {string} props.value Angka yang sudah diketik.
 * @param {(digits: string) => void} props.onChangeText Hanya berisi angka, maksimal 6.
 * @param {string} props.accessibilityLabel
 * @returns {JSX.Element}
 */
export default function CodeInput({ value, onChangeText, accessibilityLabel }) {
  return (
    <View>
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {Array.from({ length: LENGTH }, (_, position) => (
          <View key={position} style={[styles.box, position === value.length && styles.active]}>
            <AppText variant="title" align="center">
              {value[position] ?? ''}
            </AppText>
          </View>
        ))}
      </View>
      <TextInput
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, '').slice(0, LENGTH))}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        autoFocus
        caretHidden
        accessibilityLabel={accessibilityLabel}
        style={styles.hidden}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.s12,
  },
  box: {
    flex: 1,
    minHeight: codeBoxHeight,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.r8,
    justifyContent: 'center',
  },
  active: {
    borderColor: colors.text,
  },
  hidden: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0,
  },
});
