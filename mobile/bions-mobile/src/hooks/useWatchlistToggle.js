import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { addWatchlistItem, createWatchlist, removeWatchlistItem } from '../services/watchlistService';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Simpan/hapus saham di pantauan pertama milik pengguna, untuk banyak baris sekaligus (frame I1, I4b/I4c).
 * Tanpa update optimistis: bintang berubah setelah server menjawab dan daftar dimuat ulang.
 * Bila pengguna belum punya daftar pantauan, daftar baru dibuat dulu. Tambah/hapus di server idempoten.
 *
 * @param {ReturnType<typeof import('./useHomeData').useWatchlist>} watchlistQuery
 * @returns {{ isSaved: (instrumentId: number) => boolean, busyId: number|null,
 *   toggle: (instrumentId: number) => void, message: string|null, clearMessage: () => void }}
 */
export function useWatchlistEditor(watchlistQuery) {
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState(null);
  const controller = useRef(null);
  const list = watchlistQuery.data;

  useEffect(() => () => controller.current?.abort(), []);

  const isSaved = useCallback(
    (instrumentId) => list?.items?.some((item) => item.instrumentId === instrumentId) ?? false,
    [list],
  );

  const toggle = useCallback(
    async (instrumentId) => {
      if (busyId != null) return;
      controller.current = new AbortController();
      const { signal } = controller.current;
      setBusyId(instrumentId);
      try {
        if (isSaved(instrumentId) && list) {
          await removeWatchlistItem(list.watchlistId, instrumentId, signal);
          setMessage(texts.removedFromWatchlist(list.name));
        } else {
          const target = list ?? (await createWatchlist(texts.defaultWatchlistName, signal));
          await addWatchlistItem(target.watchlistId, instrumentId, signal);
          setMessage(texts.addedToWatchlist(target.name));
        }
        watchlistQuery.refetch();
      } catch (failure) {
        if (failure.name !== 'AbortError') Alert.alert(texts.watchlistSaveError, errorMessage(failure));
      } finally {
        if (!signal.aborted) setBusyId(null);
      }
    },
    [busyId, isSaved, list, watchlistQuery],
  );

  const clearMessage = useCallback(() => setMessage(null), []);
  return { isSaved, busyId, toggle, message, clearMessage };
}

/**
 * Bintang pantauan untuk satu saham (Detail saham).
 *
 * @param {ReturnType<typeof import('./useHomeData').useWatchlist>} watchlistQuery
 * @param {number} instrumentId
 * @returns {{ isSaved: boolean, isBusy: boolean, toggle: () => void, message: string|null, clearMessage: () => void }}
 */
export function useWatchlistToggle(watchlistQuery, instrumentId) {
  const editor = useWatchlistEditor(watchlistQuery);
  const { toggle: toggleId } = editor;
  const toggle = useCallback(() => toggleId(instrumentId), [toggleId, instrumentId]);
  return {
    isSaved: editor.isSaved(instrumentId),
    isBusy: editor.busyId != null,
    toggle,
    message: editor.message,
    clearMessage: editor.clearMessage,
  };
}
