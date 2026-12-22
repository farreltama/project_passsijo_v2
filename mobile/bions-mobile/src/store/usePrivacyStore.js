import { create } from 'zustand';
import { useAuthStore } from './useAuthStore';
import { usePreferencesStore } from './usePreferencesStore';

/**
 * Saldo sedang dibuka atau tertutup, untuk Beranda dan Portofolio (panduan v1.3 §4.3 dan §9.1).
 * Hanya di memori: selalu mulai tertutup, dan hanya tombol mata yang membukanya. Tertutup lagi saat app
 * tidak aktif (hooks/usePrivacyGuard), saat keluar atau berganti pengguna, dan saat pengaturan
 * "Sembunyikan saldo" dinyalakan. Jawaban server yang datang belakangan tidak pernah membuka saldo, dan
 * menutup saldo tidak pernah mengubah pengaturan di server.
 */
export const usePrivacyStore = create((set) => ({
  isRevealed: false,
  hide: () => set({ isRevealed: false }),
  toggle: () => set((state) => ({ isRevealed: !state.isRevealed })),
}));

const { hide } = usePrivacyStore.getState();

useAuthStore.subscribe((state, previous) => {
  if (state.status !== previous.status || state.user?.userId !== previous.user?.userId) hide();
});

usePreferencesStore.subscribe((state, previous) => {
  if (state.hideBalances && !previous.hideBalances) hide();
});
