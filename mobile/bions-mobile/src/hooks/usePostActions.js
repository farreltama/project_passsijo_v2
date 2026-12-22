import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { setLike } from '../services/communityService';
import { useCommunityStore } from '../store/useCommunityStore';
import { errorMessage } from '../utils/errors';
import { texts } from '../utils/texts';

/**
 * Aksi kartu postingan yang dipakai feed (C1) dan detail (C2).
 *
 * - Suka: tanpa optimistic update. Tombol terkunci sampai server menjawab, lalu jumlah dari jawaban server
 *   (PUT/DELETE /reaction) dipakai sampai data dimuat ulang.
 * - Menulis, menyukai, dan mengikuti butuh profil komunitas: tanpa profil, pengguna diarahkan membuatnya dulu.
 *
 * @param {any} navigation
 * @param {unknown} data Data layar; saat berubah (muat ulang), jumlah dari jawaban suka dibuang.
 */
export function usePostActions(navigation, data) {
  const profileStatus = useCommunityStore((s) => s.status);
  const profileError = useCommunityStore((s) => s.error);
  const loadProfile = useCommunityStore((s) => s.loadProfile);
  const [overrides, setOverrides] = useState({});
  const [busyIds, setBusyIds] = useState([]);
  const busy = useRef(new Set());

  useEffect(() => {
    if (profileStatus === 'idle') loadProfile();
  }, [profileStatus, loadProfile]);

  useEffect(() => setOverrides({}), [data]);

  const askProfile = useCallback(
    (then) =>
      Alert.alert(texts.profileNeededTitle, texts.profileNeededBody, [
        { text: texts.cancel, style: 'cancel' },
        { text: texts.profileCreate, onPress: () => navigation.navigate('CommunityProfile', { then }) },
      ]),
    [navigation],
  );

  /**
   * Jalankan aksi yang butuh profil. Profil yang gagal dimuat dicoba lagi dulu.
   * @param {() => void} action
   * @param {object} [then] Tujuan setelah profil dibuat, mis. { screen: 'Compose', params }.
   */
  const withProfile = useCallback(
    (action, then) => {
      if (profileStatus === 'ready') action();
      else if (profileStatus === 'none') askProfile(then);
      else if (profileStatus === 'error') {
        Alert.alert(texts.profileLoadFailed, errorMessage(profileError), [
          { text: texts.cancel, style: 'cancel' },
          { text: texts.retry, onPress: loadProfile },
        ]);
      }
      // 'idle' atau 'loading': profil sedang dimuat; ketukan diabaikan sampai statusnya jelas.
    },
    [profileStatus, profileError, askProfile, loadProfile],
  );

  const toggleLike = useCallback(
    (post) =>
      withProfile(async () => {
        if (busy.current.has(post.postId)) return;
        busy.current.add(post.postId);
        setBusyIds([...busy.current]);
        try {
          const result = await setLike(post.postId, post.myReaction !== 'LIKE');
          setOverrides((previous) => ({
            ...previous,
            [post.postId]: { reactions: result.reactions, myReaction: result.myReaction },
          }));
        } catch (failure) {
          if (failure.code === 'PROFILE_REQUIRED') askProfile();
          else Alert.alert(texts.postActionFailed, errorMessage(failure));
        } finally {
          busy.current.delete(post.postId);
          setBusyIds([...busy.current]);
        }
      }),
    [withProfile, askProfile],
  );

  /** Postingan dengan jumlah suka terbaru dari server (bila ada). */
  const apply = useCallback(
    (post) => (overrides[post.postId] ? { ...post, ...overrides[post.postId] } : post),
    [overrides],
  );

  return { apply, toggleLike, isLikeBusy: (postId) => busyIds.includes(postId), withProfile, askProfile };
}
