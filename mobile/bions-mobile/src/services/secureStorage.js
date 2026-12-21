/** Refresh token dan device key di SecureStore (guide §9.3). Access token tidak pernah disimpan. */
import * as SecureStore from 'expo-secure-store';
import { createDeviceKey } from '../utils/deviceKey';

const REFRESH_TOKEN = 'bions.refreshToken';
const DEVICE_KEY = 'bions.deviceKey';

export const getRefreshToken = () => SecureStore.getItemAsync(REFRESH_TOKEN);
export const saveRefreshToken = (token) => SecureStore.setItemAsync(REFRESH_TOKEN, token);
export const deleteRefreshToken = () => SecureStore.deleteItemAsync(REFRESH_TOKEN);

/** Dibuat sekali lalu dipakai terus. Tidak dihapus saat logout (guide §9.4). */
export async function getOrCreateDeviceKey() {
  const saved = await SecureStore.getItemAsync(DEVICE_KEY);
  if (saved) return saved;
  const created = await createDeviceKey();
  await SecureStore.setItemAsync(DEVICE_KEY, created);
  return created;
}
