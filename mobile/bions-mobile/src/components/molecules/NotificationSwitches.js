import { Fragment, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { updateNotificationPreferences } from '../../services/meService';
import { space } from '../../theme';
import { errorMessage } from '../../utils/errors';
import { texts } from '../../utils/texts';
import Skeleton from '../atoms/Skeleton';
import Divider from './Divider';
import InlineError from './InlineError';
import Notice from './Notice';
import SwitchRow from './SwitchRow';

/** Urutan kategori di layar (frame A9 dimulai dari "Order dan settlement", lalu "Komunitas"). */
const ORDER = ['ORDER', 'CASH', 'COMMUNITY', 'RESEARCH', 'SUPPORT', 'ACCOUNT', 'SECURITY', 'MARKETING'];

/**
 * Saklar notifikasi satu saluran (frame A9 "Notifikasi di aplikasi"). Setiap perubahan langsung disimpan
 * (PUT, aman diulang); saklar terkunci sampai server menjawab, lalu daftar dari jawaban server dipakai.
 * Pemberitahuan wajib (`locked`) tidak bisa dimatikan.
 *
 * @param {object} props
 * @param {{ data: import('../../services/meService').NotificationPreference[]|null, error: any, refetch: () => void }} props.query
 * @param {'IN_APP'|'EMAIL'} props.channel
 * @returns {JSX.Element | null}
 */
export default function NotificationSwitches({ query, channel }) {
  const [list, setList] = useState(null);
  const [savingKey, setSavingKey] = useState(null);
  const [failure, setFailure] = useState(null);

  useEffect(() => setList(query.data), [query.data]);

  if (!list && query.error) {
    return (
      <View style={styles.padded}>
        <InlineError title={texts.settingsNotifError} error={query.error} onRetry={query.refetch} />
      </View>
    );
  }
  if (!list) {
    return (
      <View style={styles.padded}>
        <Skeleton width="70%" height={18} />
      </View>
    );
  }

  const rows = list
    .filter((item) => item.channel === channel && (channel === 'IN_APP' || item.deliveryAvailable))
    .sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));
  if (!rows.length) return null;

  async function change(item, enabled) {
    if (savingKey) return;
    setSavingKey(item.category);
    setFailure(null);
    try {
      setList(await updateNotificationPreferences([{ category: item.category, channel, enabled }]));
    } catch (error) {
      setFailure(error);
    } finally {
      setSavingKey(null);
    }
  }

  return (
    <View>
      {failure ? (
        <View style={styles.padded}>
          <Notice kind="error" title={texts.settingsSaveFailed} body={errorMessage(failure)} />
        </View>
      ) : null}
      {rows.map((item, index) => {
        let subtitle = texts.notifCategoryHelp[item.category];
        if (item.locked) subtitle = texts.settingsLocked;
        else if (item.requiresConsent && !item.consentGiven) subtitle = texts.settingsNeedsConsent;
        return (
          <Fragment key={`${item.category}:${item.channel}`}>
            {index > 0 ? <Divider kind="inset" /> : null}
            <SwitchRow
              title={texts.notifCategories[item.category] ?? item.category}
              subtitle={subtitle}
              value={item.enabled}
              onValueChange={(next) => change(item, next)}
              disabled={item.locked || savingKey !== null}
            />
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  padded: {
    paddingHorizontal: space.s20,
    paddingVertical: space.s12,
  },
});
