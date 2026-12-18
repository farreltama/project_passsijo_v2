import { useLanguage, useT } from '../../i18n/index.js';
import { formatBusinessDate, formatInstant, formatTime } from '../../utils/dates.js';
import { COMPONENT_MESSAGES } from '../messages.js';

const FORMATTERS = {
  datetime: (value, withSeconds, language) => formatInstant(value, { withSeconds, language }), // 10 Des 2026, 14.06 WIB (en: 10 Dec 2026, 14:06 WIB)
  time: (value, withSeconds, language) => formatTime(value, { withSeconds, language }), // 14.06 WIB
  date: (value, withSeconds, language) => formatBusinessDate(value, { language }), // 1 Des 2026 (no time-zone shift)
};

/**
 * Displays a time value. The source value is never changed; it is also written to `dateTime`.
 * - kind "datetime" / "time": UTC instant ending in Z, shown in Asia/Jakarta ("14.06 WIB").
 * - kind "date": business date "YYYY-MM-DD", shown as text only.
 * - `null`/`undefined` shows `placeholder`; an invalid value shows "Waktu tidak valid" ("Invalid time").
 *
 * @param {object} props
 * @param {string | null | undefined} props.value
 * @param {'datetime' | 'time' | 'date'} [props.kind='datetime']
 * @param {boolean} [props.withSeconds=false]
 * @param {string} [props.placeholder] "Belum tersedia" ("Not available yet") when left out
 * @param {string} [props.className]
 */
export function Timestamp({
  value,
  kind = 'datetime',
  withSeconds = false,
  placeholder,
  className,
}) {
  const language = useLanguage();
  const t = useT(COMPONENT_MESSAGES);
  if (value === null || value === undefined) {
    return <span className={className}>{placeholder ?? t('time.none')}</span>;
  }

  let text;
  try {
    const format = FORMATTERS[kind];
    if (!format) throw new Error('INVALID_KIND');
    text = format(value, withSeconds, language);
  } catch {
    if (import.meta.env.DEV) console.error('Timestamp: invalid value or kind');
    return <span className={className}>{t('time.invalid')}</span>;
  }

  return (
    <time dateTime={value} className={className}>
      {text}
    </time>
  );
}
