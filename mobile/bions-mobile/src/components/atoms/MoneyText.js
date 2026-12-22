import { formatRupiah, HIDDEN_MONEY } from '../../utils/money';
import { texts } from '../../utils/texts';
import AppText from './AppText';

/**
 * Satu-satunya tempat format Rupiah di UI (guide §4.3). Nilai tidak sah → "Belum tersedia",
 * tidak pernah Rp0 palsu (guide §11.3).
 *
 * @param {object} props
 * @param {string|null|undefined} props.value String uang dari server, mis. "15293822.00".
 * @param {string} [props.variant="body"] Preset tipografi.
 * @param {string} [props.color]
 * @param {boolean} [props.signed=false] Tampilkan + untuk nilai positif.
 * @param {boolean} [props.hidden=false] Sembunyikan angka (guard privasi).
 * @returns {JSX.Element}
 */
export default function MoneyText({ value, variant = 'body', color, signed = false, hidden = false }) {
  if (hidden) {
    return (
      <AppText variant={variant} color={color} accessibilityLabel={texts.balanceHidden}>
        {HIDDEN_MONEY}
      </AppText>
    );
  }
  const formatted = formatRupiah(value, { signed });
  return (
    <AppText variant={variant} color={color} fit>
      {formatted ?? texts.notAvailable}
    </AppText>
  );
}
