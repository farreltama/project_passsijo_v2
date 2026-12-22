import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Angka yang naik setiap kali layar kembali mendapat fokus (bukan saat pertama dibuka),
 * untuk dipakai sebagai `reloadKey` (guide §10.4: muat ulang saat kembali ke Beranda).
 *
 * @returns {number}
 */
export function useFocusReload() {
  const [tick, setTick] = useState(0);
  const isFirst = useRef(true);

  useFocusEffect(
    useCallback(() => {
      if (isFirst.current) {
        isFirst.current = false;
        return;
      }
      setTick((value) => value + 1);
    }, []),
  );

  return tick;
}
