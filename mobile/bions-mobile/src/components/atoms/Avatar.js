import { StyleSheet, View } from 'react-native';
import { colors } from '../../theme';
import { toInitials } from '../../utils/user';
import AppText from './AppText';

/**
 * Avatar inisial (komponen "Avatar" di file v2): lingkaran 36, latar tealSoft, inisial 12 tebal tealDark.
 * Dekoratif: pembaca layar membaca label dari elemen induknya.
 *
 * @param {object} props
 * @param {string|null|undefined} props.name
 * @returns {JSX.Element}
 */
export default function Avatar({ name }) {
  return (
    <View style={styles.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <AppText variant="captionStrong" color={colors.tealDark}>
        {toInitials(name)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.tealSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
