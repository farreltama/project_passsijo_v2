import { useReadResource } from '../../hooks/useReadResource.js';
import { getCommunityApi } from '../../services/readTransport.js';
import { useAuthContext } from './useOwnProfile.js';

/**
 * The picture of one post, as the state a card draws. Its address needs the sign-in, so it is read as a file (GET /posts/{id}/attachments/{attachmentId}) and shown from memory.
 * Only a CLEAN picture is asked for: one that is still being scanned is only ever seen by its writer, and the server would refuse it (409) until the scan is done.
 *
 * @param {{ postId: number, image: null | { attachmentId: number, status: string } }} post
 * @returns {{ status: 'none' } | { status: 'scanning' } | { status: 'refused' } | { status: 'loading' } | { status: 'error', retry: () => void, retrying: boolean } | { status: 'ready', blob: Blob }}
 */
export function usePostPicture({ postId, image }) {
  const who = useAuthContext();
  const enabled = image !== null && image.status === 'CLEAN';
  const { data, error, hasLoaded, isLoading, refresh } = useReadResource(
    ({ signal }) => getCommunityApi().getPicture({ postId, attachmentId: image.attachmentId, signal }),
    { key: enabled ? `picture:${postId}:${image.attachmentId}` : '', enabled, ...who },
  );
  if (image === null) return { status: 'none' };
  if (image.status === 'PENDING') return { status: 'scanning' };
  if (image.status !== 'CLEAN') return { status: 'refused' };
  if (hasLoaded) return { status: 'ready', blob: data };
  return error ? { status: 'error', retry: refresh, retrying: isLoading } : { status: 'loading' };
}
