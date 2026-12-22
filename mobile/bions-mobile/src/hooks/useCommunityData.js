import * as communityService from '../services/communityService';
import { listInstruments } from '../services/instrumentService';
import { useCommunityStore } from '../store/useCommunityStore';
import { useRequest } from './useRequest';

/** Satu halaman feed (frame C1). */
export const COMMUNITY_PAGE_SIZE = 20;
/** Backend tidak punya pencarian saham: pemilih saham dan chip saham memakai satu halaman besar /instruments. */
const INSTRUMENT_DIRECTORY_SIZE = 100;

/**
 * Feed + postingan saya yang masih ditinjau (hanya di "Terbaru" halaman 1, karena feed hanya berisi yang terbit).
 * Postingan tinjauan yang sudah terbit atau tidak ditemukan lagi dibuang dari daftar tinjauan.
 *
 * @param {'all'|'following'} scope
 * @param {number} page
 * @param {number} reloadKey
 * @returns {ReturnType<typeof useRequest<{ page: import('../services/communityService').PostPage,
 *   held: import('../services/communityService').CommunityPost[] }>>}
 */
export function useFeed(scope, page, reloadKey) {
  const heldPostIds = useCommunityStore((s) => s.heldPostIds);
  const withHeld = scope === 'all' && page === 1 ? heldPostIds : [];
  return useRequest(
    async (signal) => {
      const [feed, held] = await Promise.all([
        communityService.getFeed({ scope, page, pageSize: COMMUNITY_PAGE_SIZE }, signal),
        Promise.all(withHeld.map((id) => communityService.getPost(id, signal).catch(() => null))),
      ]);
      const stillHeld = held.filter((post) => post && post.status !== 'PUBLISHED');
      const done = withHeld.filter((id) => !stillHeld.some((post) => post.postId === id));
      if (done.length) useCommunityStore.getState().dropHeldPosts(done);
      return { page: feed, held: stillHeld };
    },
    `feed:${scope}:${page}:${withHeld.join(',')}`,
    { reloadKey },
  );
}

/** @param {number} postId @param {number} reloadKey */
export function usePost(postId, reloadKey) {
  return useRequest((signal) => communityService.getPost(postId, signal), `post:${postId}`, { reloadKey });
}

/** Balasan, terlama dulu (frame C2). Satu halaman 50 sudah cukup untuk MVP. */
export function useReplies(postId, reloadKey) {
  return useRequest((signal) => communityService.getReplies(postId, {}, signal), `replies:${postId}`, { reloadKey });
}

/**
 * Hubungan saya dengan penulis (tombol "Ikuti"). Hanya dimuat bila penulisnya bukan saya dan saya punya profil.
 * @param {string|null} handle
 * @param {boolean} enabled
 * @param {number} reloadKey
 */
export function useAuthorRelation(handle, enabled, reloadKey) {
  return useRequest(
    async (signal) => (await communityService.getProfile(handle, signal)).relation ?? null,
    `relation:${handle}`,
    { enabled: Boolean(handle) && enabled, reloadKey },
  );
}

/**
 * Daftar saham pasar simulasi (maks. 100), untuk "Tautkan saham" dan membuka Detail saham dari chip.
 * @param {boolean} [enabled=true]
 * @returns {ReturnType<typeof useRequest<Array<{ instrumentId: number, symbol: string, name: string }>>>}
 */
export function useInstrumentDirectory(enabled = true) {
  return useRequest(
    async (signal) => (await listInstruments({ page: 1, pageSize: INSTRUMENT_DIRECTORY_SIZE }, signal)).data,
    'instruments:directory',
    { enabled },
  );
}
