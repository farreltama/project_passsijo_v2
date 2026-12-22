import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { usePrivacyStore } from '../store/usePrivacyStore';

/**
 * Guard privasi (panduan v1.3 §4.3), dipasang sekali di atas semua layar: saldo ditutup begitu app tidak aktif
 * (background, pengalih aplikasi, layar terkunci) dan tetap tertutup saat kembali, sampai pengguna menekan
 * tombol mata. Di Android, `blur` juga datang saat panel notifikasi atau dialog dibuka; saldo ikut ditutup.
 */
export function usePrivacyGuard() {
  const hide = usePrivacyStore((s) => s.hide);

  useEffect(() => {
    const change = AppState.addEventListener('change', (next) => {
      if (next !== 'active') hide();
    });
    const blur = Platform.OS === 'android' ? AppState.addEventListener('blur', hide) : null;
    return () => {
      change.remove();
      blur?.remove();
    };
  }, [hide]);
}
