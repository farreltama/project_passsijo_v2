import Svg, { Path } from 'react-native-svg';
import { colors } from '../../theme';
import { iconPaths } from './iconPaths';

/**
 * Ikon Phosphor dari file desain (lihat iconPaths.js). Hanya gambar: tidak bisa ditekan dan
 * disembunyikan dari pembaca layar. Untuk ikon yang bisa ditekan, bungkus dengan Pressable
 * berlabel dan area tekan 48 (guide §5.1).
 *
 * @param {object} props
 * @param {keyof typeof iconPaths} props.name
 * @param {number} [props.size=24] Ukuran gambar sesuai FigCraft.
 * @param {string} [props.color=colors.text]
 * @returns {JSX.Element | null}
 */
export default function Icon({ name, size = 24, color = colors.text }) {
  const icon = iconPaths[name];
  if (!icon) return null;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false} importantForAccessibility="no">
      <Path d={icon.d} fill={color} fillRule={icon.evenOdd ? 'evenodd' : 'nonzero'} />
    </Svg>
  );
}
