import { StyleSheet, TextInput, View } from 'react-native';
import { colors, fontFamily, radius, space, typeScale } from '../../theme';
import { SEARCH_MAX_LENGTH } from '../../utils/market';
import Icon from '../atoms/Icon';

/**
 * Kotak cari saham menurut kode atau nama: latar kanvas, tinggi 48, ikon kaca pembesar.
 *
 * @param {object} props
 * @param {string} props.value
 * @param {(text: string) => void} props.onChangeText
 * @param {string} props.placeholder
 * @param {string} props.label Label pembaca layar.
 * @returns {JSX.Element}
 */
export default function FilterField({ value, onChangeText, placeholder, label }) {
  return (
    <View style={styles.box}>
      <Icon name="magnifying-glass" size={20} color={colors.textSubtle} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textSubtle}
        accessibilityLabel={label}
        autoCapitalize="characters"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={SEARCH_MAX_LENGTH}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingHorizontal: space.s16,
    borderRadius: radius.r12,
    backgroundColor: colors.canvas,
  },
  input: {
    flex: 1,
    fontFamily,
    ...typeScale.body,
    color: colors.text,
    paddingVertical: space.s8,
  },
});
