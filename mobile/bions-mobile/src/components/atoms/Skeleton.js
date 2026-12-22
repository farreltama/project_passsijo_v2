import { View } from 'react-native';
import { colors, radius } from '../../theme';

/**
 * Kerangka pemuat (komponen "Umpan balik/Kerangka" di file v2). Hanya bentuk; teks
 * "Memuat ..." dan accessibilityState busy diberikan oleh wadahnya.
 *
 * @param {object} props
 * @param {number|`${number}%`} props.width
 * @param {number} props.height
 * @param {string} [props.color=colors.sunken]
 * @returns {JSX.Element}
 */
export default function Skeleton({ width, height, color = colors.sunken }) {
  return <View style={{ width, height, borderRadius: radius.r8 / 2, backgroundColor: color }} />;
}
