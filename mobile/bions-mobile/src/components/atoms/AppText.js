import { Text } from 'react-native';
import { colors, fontFamily, typeScale } from '../../theme';

/**
 * Teks dengan preset tipografi. Setiap Text memakai style sendiri (tanpa cascade).
 *
 * @param {object} props
 * @param {keyof typeof typeScale} [props.variant='body'] Preset dari theme/typography.
 * @param {string} [props.color=colors.text] Warna teks dari theme/colors.
 * @param {'left'|'center'|'right'} [props.align='left'] Perataan teks.
 * @param {number} [props.numberOfLines] Batasi jumlah baris untuk teks panjang.
 * @param {boolean} [props.fit=false] Satu baris yang mengecil (sampai 70%) bila tidak muat, bukan terpotong "…".
 *   Untuk angka uang: digit tidak boleh hilang di layar sempit (frame R1, 360 dp).
 * @param {boolean} [props.tabular=false] Angka berlebar sama (tabular), supaya kolom harga lurus.
 * @param {string} [props.accessibilityLabel] Label pembaca layar bila berbeda dari teks.
 * @param {import('react').ReactNode} props.children Isi teks.
 * @returns {JSX.Element}
 */
export default function AppText({
  variant = 'body',
  color = colors.text,
  align = 'left',
  numberOfLines,
  fit = false,
  tabular = false,
  accessibilityLabel,
  children,
}) {
  const preset = typeScale[variant];
  return (
    <Text
      numberOfLines={fit ? 1 : numberOfLines}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? 0.7 : undefined}
      accessibilityLabel={accessibilityLabel}
      style={{
        fontFamily,
        fontSize: preset.fontSize,
        lineHeight: preset.lineHeight,
        fontWeight: preset.fontWeight,
        color,
        textAlign: align,
        fontVariant: tabular ? ['tabular-nums'] : undefined,
      }}
    >
      {children}
    </Text>
  );
}
