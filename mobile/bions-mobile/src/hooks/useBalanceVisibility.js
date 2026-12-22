import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { usePrivacyStore } from '../store/usePrivacyStore';

/**
 * Tampilan saldo untuk layar yang menampilkan kekayaan pengguna (Beranda, Portofolio). Bila pengaturan
 * "Sembunyikan saldo" menyala, saldo ditutup lagi setiap kali layarnya ditinggalkan.
 *
 * @returns {{ hidden: boolean, toggle: () => void }}
 */
export function useBalanceVisibility() {
  const isRevealed = usePrivacyStore((s) => s.isRevealed);
  const toggle = usePrivacyStore((s) => s.toggle);

  useFocusEffect(
    useCallback(
      () => () => {
        if (usePreferencesStore.getState().hideBalances) usePrivacyStore.getState().hide();
      },
      [],
    ),
  );

  return { hidden: !isRevealed, toggle };
}
