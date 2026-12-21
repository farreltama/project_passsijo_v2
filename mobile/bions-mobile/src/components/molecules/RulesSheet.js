import { View } from 'react-native';
import { colors } from '../../theme';
import { texts } from '../../utils/texts';
import AppText from '../atoms/AppText';
import BottomSheet from './BottomSheet';
import InfoRow from './InfoRow';

/**
 * Lembar bawah "Aturan perdagangan" (frame I3c). Semua nilai dari server; tidak ada tarif hardcode.
 *
 * @param {object} props
 * @param {boolean} props.visible
 * @param {() => void} props.onClose
 * @param {string} props.title
 * @param {Array<{ label: string, value: string|null }>} props.rows
 * @returns {JSX.Element}
 */
export default function RulesSheet({ visible, onClose, title, rows }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <View>
        {rows.map((row) => (
          <InfoRow key={row.label} label={row.label} value={row.value} />
        ))}
      </View>
      <AppText variant="caption" color={colors.textSubtle}>
        {texts.rulesNote}
      </AppText>
    </BottomSheet>
  );
}
