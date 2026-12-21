import { formatTimeWib } from '../../utils/datetime';
import { texts } from '../../utils/texts';
import Notice from './Notice';

/** Kode galat yang berarti server tidak terjangkau (bukan server menolak). */
const OFFLINE_CODES = new Set(['NETWORK_ERROR', 'TIMEOUT']);

/**
 * Muat ulang gagal tetapi data lama masih ada (guide §10.2, frame S4): data lama tetap tampil dengan
 * "per <jam>", tidak diganti 0. Tanpa jaringan → "Anda sedang offline" (abu-abu, wifi-slash);
 * galat lain → "Gagal memuat ulang" (amber, jam). Keduanya dengan tombol Coba lagi.
 *
 * @param {object} props
 * @param {number|null} props.updatedAt Waktu data lama dimuat (ms).
 * @param {any} [props.error] ApiError muat ulang; menentukan offline atau basi.
 * @param {() => void} props.onRetry
 * @returns {JSX.Element}
 */
export default function StaleNotice({ updatedAt, error, onRetry }) {
  const time = updatedAt ? formatTimeWib(new Date(updatedAt).toISOString()) : '';
  const isOffline = OFFLINE_CODES.has(error?.code);
  return (
    <Notice
      kind={isOffline ? 'offline' : 'stale'}
      title={isOffline ? texts.offlineTitle : texts.staleTitle}
      body={texts.staleBody(time)}
      action={{ label: texts.retry, onPress: onRetry }}
    />
  );
}
