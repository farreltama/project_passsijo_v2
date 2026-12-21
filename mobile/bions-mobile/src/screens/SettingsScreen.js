import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Divider from '../components/molecules/Divider';
import InlineError from '../components/molecules/InlineError';
import MenuRow from '../components/molecules/MenuRow';
import Notice from '../components/molecules/Notice';
import NotificationSwitches from '../components/molecules/NotificationSwitches';
import Screen from '../components/molecules/Screen';
import SwitchRow from '../components/molecules/SwitchRow';
import { useDevices, useNotificationPreferences } from '../hooks/useAccountData';
import { useFocusReload } from '../hooks/useFocusReload';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { colors, space } from '../theme';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Pengaturan (frame A9). Hanya pengaturan yang benar-benar ada di server; keterbatasan ditulis jujur
 * (push belum tersedia). Sembunyikan saldo disimpan di akun (PUT /me/preferences), bukan hanya di perangkat.
 *
 * @returns {JSX.Element}
 */
export default function SettingsScreen({ navigation }) {
  const reloadKey = useFocusReload();
  const prefStatus = usePreferencesStore((s) => s.status);
  const hideBalances = usePreferencesStore((s) => s.hideBalances);
  const prefError = usePreferencesStore((s) => s.error);
  const loadPrefs = usePreferencesStore((s) => s.load);
  const saveHideBalances = usePreferencesStore((s) => s.saveHideBalances);
  const notif = useNotificationPreferences(reloadKey);
  const devices = useDevices(reloadKey);
  const [isSaving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    loadPrefs();
  }, [loadPrefs, reloadKey]);

  async function toggleHide(next) {
    if (isSaving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveHideBalances(next);
    } catch (error) {
      setSaveError(error);
    } finally {
      setSaving(false);
    }
  }

  const hasEmail = (notif.data ?? []).some((item) => item.channel === 'EMAIL' && item.deliveryAvailable);
  const deviceCount = devices.data?.length ?? 0;
  const deviceLine = devices.data
    ? texts.settingsDevicesLine(deviceCount)
    : devices.error
      ? texts.settingsDevicesError
      : texts.loadingShort;

  return (
    <Screen title={texts.menuSettings} onBack={() => navigation.goBack()} fullWidth>
      <Group title={texts.settingsDisplay} />
      {prefStatus === 'error' ? (
        <View style={styles.padded}>
          <InlineError title={texts.settingsPrefsError} error={prefError} onRetry={loadPrefs} />
        </View>
      ) : (
        <SwitchRow
          title={texts.settingsHideBalance}
          subtitle={texts.settingsHideBalanceHelp}
          value={hideBalances}
          onValueChange={toggleHide}
          disabled={isSaving || prefStatus !== 'ready'}
        />
      )}
      {saveError ? (
        <View style={styles.padded}>
          <Notice kind="error" title={texts.settingsSaveFailed} body={errorMessage(saveError)} />
        </View>
      ) : null}

      <Group title={texts.settingsInApp} />
      <NotificationSwitches query={notif} channel="IN_APP" />
      <Divider kind="inset" />
      <SwitchRow
        title={texts.settingsPush}
        subtitle={texts.settingsPushUnavailable}
        value={false}
        onValueChange={() => {}}
        disabled
      />

      {hasEmail ? (
        <>
          <Group title={texts.settingsEmail} />
          <NotificationSwitches query={notif} channel="EMAIL" />
        </>
      ) : null}

      <Group title={texts.settingsSecurity} />
      <MenuRow
        icon="device-mobile"
        title={texts.settingsDevices}
        subtitle={deviceLine}
        onPress={() => navigation.navigate('Devices')}
      />

      <Group title={texts.settingsPrivacy} />
      <MenuRow
        icon="shield-check"
        title={texts.menuConsents}
        subtitle={texts.settingsConsentsSub}
        onPress={() => navigation.navigate('Consents')}
      />
    </Screen>
  );
}

/** Judul grup (frame A9 "Tampilan", "Notifikasi di aplikasi", "Keamanan"): latar canvas, 13 abu-abu. */
function Group({ title }) {
  return (
    <View style={styles.group} accessibilityRole="header">
      <AppText variant="small" color={colors.textSubtle}>
        {title}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.canvas,
    paddingTop: space.s20,
    paddingBottom: space.s8,
    paddingHorizontal: space.s20,
  },
  padded: {
    paddingHorizontal: space.s20,
    paddingVertical: space.s12,
  },
});
