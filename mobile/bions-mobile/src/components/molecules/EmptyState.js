import { StyleSheet, View } from 'react-native';
import { colors, space } from '../../theme';
import AppText from '../atoms/AppText';
import Button from '../atoms/Button';
import Icon from '../atoms/Icon';

/**
 * Keadaan kosong (frame S10): ikon 32, judul, penjelasan, aksi opsional.
 *
 * @param {object} props
 * @param {string} props.icon
 * @param {string} props.title
 * @param {string} props.body
 * @param {string} [props.actionLabel]
 * @param {() => void} [props.onAction]
 * @returns {JSX.Element}
 */
export default function EmptyState({ icon, title, body, actionLabel, onAction }) {
  return (
    <View style={styles.box}>
      <Icon name={icon} size={32} color={colors.textSubtle} />
      <AppText variant="headerTitle" align="center">
        {title}
      </AppText>
      <AppText variant="small" color={colors.textMuted} align="center">
        {body}
      </AppText>
      {actionLabel && onAction ? (
        <View style={styles.action}>
          <Button title={actionLabel} variant="secondary" onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s32,
    paddingHorizontal: space.s20,
  },
  action: {
    alignSelf: 'stretch',
  },
});
