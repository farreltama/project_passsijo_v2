import { StyleSheet, View } from 'react-native';
import { colors, radius, space } from '../../theme';
import { formatDateTimeWib } from '../../utils/datetime';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';

/**
 * Satu pesan kasus bantuan: pesan saya di kanan (tealTint), balasan tim di kiri (canvas).
 * Nama staf tidak pernah dikirim API; ditulis "Tim BIONS".
 *
 * @param {object} props
 * @param {import('../../services/supportService').SupportMessage} props.message
 * @returns {JSX.Element}
 */
export default function MessageBubble({ message }) {
  const mine = message.authorType === 'CUSTOMER';
  const who = mine ? texts.postYou : texts.supportTeam;
  const when = formatDateTimeWib(message.createdAt);
  return (
    <View
      style={[styles.bubble, mine ? styles.mine : styles.theirs]}
      accessible
      accessibilityLabel={`${who}, ${when}. ${message.body}`}
    >
      <AppText variant="label" color={mine ? colors.tealDark : colors.textMuted}>
        {who}
      </AppText>
      <AppText>{message.body}</AppText>
      <AppText variant="caption" color={colors.textSubtle}>
        {when}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '85%',
    gap: space.s4,
    paddingVertical: space.s12,
    paddingHorizontal: space.s16,
    borderRadius: radius.r16,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.tealTint,
    borderBottomRightRadius: radius.r8,
  },
  theirs: {
    alignSelf: 'flex-start',
    backgroundColor: colors.canvas,
    borderBottomLeftRadius: radius.r8,
  },
});
