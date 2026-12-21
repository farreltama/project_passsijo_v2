import { useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import AppText from '../components/atoms/AppText';
import Button from '../components/atoms/Button';
import Icon from '../components/atoms/Icon';
import Skeleton from '../components/atoms/Skeleton';
import StatusPill from '../components/atoms/StatusPill';
import AppHeader from '../components/molecules/AppHeader';
import Divider from '../components/molecules/Divider';
import InlineError from '../components/molecules/InlineError';
import Screen from '../components/molecules/Screen';
import StaleNotice from '../components/molecules/StaleNotice';
import Toast from '../components/molecules/Toast';
import { useDevices } from '../hooks/useAccountData';
import { useFocusReload } from '../hooks/useFocusReload';
import { revokeDevice } from '../services/meService';
import { useAuthStore } from '../store/useAuthStore';
import { colors, space } from '../theme';
import { formatDateTimeWib } from '../utils/datetime';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Perangkat tepercaya (frame A9 "Keamanan"; tautan notifikasi /settings/devices). Hapus perangkat yang bukan
 * milik Anda: sesinya berakhir dan masuk dari perangkat itu ditolak. Menghapus perangkat ini juga mengakhiri
 * sesi di sini, jadi pengguna diminta konfirmasi dengan kalimat yang berbeda.
 *
 * @returns {JSX.Element}
 */
export default function DevicesScreen({ navigation }) {
  const focusTick = useFocusReload();
  const [tick, setTick] = useState(0);
  const devices = useDevices(focusTick + tick);
  const logout = useAuthStore((s) => s.logout);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  async function revoke(device) {
    setBusyId(device.deviceId);
    try {
      const result = await revokeDevice(device.deviceId);
      if (result.currentSessionEnded) {
        await logout();
        return;
      }
      setToast(texts.deviceRemoved);
      setTick((value) => value + 1);
    } catch (error) {
      Alert.alert(texts.postActionFailed, errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  const confirm = (device) =>
    Alert.alert(
      texts.deviceRemoveTitle,
      device.current ? texts.deviceRemoveCurrentBody : texts.deviceRemoveBody(device.label ?? texts.deviceUnnamed),
      [
        { text: texts.cancel, style: 'cancel' },
        { text: texts.deviceRemove, style: 'destructive', onPress: () => revoke(device) },
      ],
    );

  const header = <AppHeader title={texts.settingsDevices} onBack={() => navigation.goBack()} />;
  let empty = null;
  if (!devices.data && devices.error) {
    empty = <InlineError title={texts.settingsDevicesError} error={devices.error} onRetry={devices.refetch} />;
  } else if (!devices.data) {
    empty = <Skeleton width="70%" height={18} />;
  }

  return (
    <Screen header={header} scroll={false}>
      <FlatList
        data={devices.data ?? []}
        keyExtractor={(item) => String(item.deviceId)}
        ItemSeparatorComponent={Divider}
        ListHeaderComponent={
          <View style={styles.top}>
            {toast ? <Toast message={toast} onHide={() => setToast(null)} /> : null}
            {devices.data && devices.error ? (
              <StaleNotice updatedAt={devices.updatedAt} error={devices.error} onRetry={devices.refetch} />
            ) : null}
            <AppText variant="small" color={colors.textMuted}>
              {texts.devicesIntro}
            </AppText>
          </View>
        }
        ListEmptyComponent={empty ? <View style={styles.padded}>{empty}</View> : null}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Icon name="device-mobile" size={24} color={colors.tealDark} />
            <View style={styles.text}>
              <AppText variant="bodyStrong">{item.label ?? texts.deviceUnnamed}</AppText>
              <AppText variant="small" color={colors.textSubtle}>
                {item.lastSeenAt ? texts.deviceLastSeen(formatDateTimeWib(item.lastSeenAt)) : texts.deviceNeverSeen}
              </AppText>
              {item.current ? <StatusPill label={texts.deviceCurrent} tone="process" icon="check-circle" /> : null}
              {item.status === 'PENDING' ? (
                <StatusPill label={texts.devicePending} tone="waiting" icon="clock" />
              ) : null}
            </View>
            <Button
              variant="danger"
              title={texts.deviceRemove}
              onPress={() => confirm(item)}
              loading={busyId === item.deviceId}
              disabled={busyId !== null}
            />
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: {
    padding: space.s20,
    gap: space.s12,
  },
  padded: {
    paddingHorizontal: space.s20,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s12,
    paddingVertical: space.s12,
    paddingHorizontal: space.s20,
  },
  text: {
    flex: 1,
    gap: space.s4,
  },
});
