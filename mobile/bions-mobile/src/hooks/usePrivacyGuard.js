import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Guard privasi (guide §14): true saat app tidak aktif (background atau pengalih aplikasi),
 * supaya saldo disembunyikan di cuplikan layar sistem.
 *
 * @returns {boolean}
 */
export function usePrivacyGuard() {
  const [isInactive, setInactive] = useState(AppState.currentState !== 'active');

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => setInactive(next !== 'active'));
    return () => subscription.remove();
  }, []);

  return isInactive;
}
