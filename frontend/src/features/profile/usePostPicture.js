import { useState } from 'react';
import { useReadResource } from '../../hooks/useReadResource.js';
import { usePolling } from '../../hooks/usePolling.js';
import { getCommunityApi } from '../../services/readTransport.js';
import { useAuthContext } from './useOwnProfile.js';

/** While the writer's own picture is being scanned it is asked for again: every 5 s, slower after failures, at most this many times (FE guide §10.3, §17.1: a bounded loop). */
export const SCAN_CHECK_MS = 5000;
const SCAN_CHECK_MAX_MS = 30000;
export const SCAN_CHECKS = 12;

/** What the server says of a file that will never become usable (files.service: 409 FILE_NOT_AVAILABLE, details.status). */
const NEVER_USABLE = new Set(['REJECTED', 'INFECTED', 'FAILED', 'DELETED']);

const fresh = (key) => ({ key, checks: 0, blob: null, refused: false });

/**
 * The picture of one post, as the state a card draws. Its address needs the sign-in, so it is read as a file (GET /posts/{id}/attachments/{attachmentId}) and shown from memory.
 * A CLEAN picture is read once. A picture that is still being scanned is only ever seen by its writer: the server answers 409 until the scan is done, so it is asked for again
 * in a bounded, non-overlapping loop that pauses in a hidden tab; it shows as soon as it is clean. After the last check the writer can ask once more.
 *
 * @param {{ postId: number, image: null | { attachmentId: number, status: string } }} post
 * @returns {{ status: 'none' } | { status: 'scanning', stalled: boolean, check: () => void } | { status: 'refused' } | { status: 'loading' } | { status: 'error', retry: () => void, retrying: boolean } | { status: 'ready', blob: Blob }}
 */
export function usePostPicture({ postId, image }) {
  const who = useAuthContext();
  const key = image === null ? '' : `picture:${postId}:${image.attachmentId}`;
  const read = ({ signal }) => getCommunityApi().getPicture({ postId, attachmentId: image.attachmentId, signal });

  const enabled = image !== null && image.status === 'CLEAN';
  const { data, error, hasLoaded, isLoading, refresh } = useReadResource(read, { key: enabled ? key : '', enabled, ...who });

  const [scan, setScan] = useState(() => fresh(key));
  const current = scan.key === key ? scan : fresh(key);
  const update = (change) => setScan((before) => change(before.key === key ? before : fresh(key)));
  const scanning = image !== null && image.status === 'PENDING';
  const stalled = current.checks >= SCAN_CHECKS;
  usePolling(read, {
    intervalMs: SCAN_CHECK_MS,
    maxIntervalMs: SCAN_CHECK_MAX_MS,
    immediate: false, // the post has just said the file is not clean yet
    enabled: scanning && current.blob === null && !current.refused && !stalled,
    key,
    ...who,
    onResult: (blob) => update((before) => ({ ...before, blob })),
    onError: (failure) => update((before) => ({ ...before, checks: before.checks + 1, refused: NEVER_USABLE.has(failure?.details?.values?.status) })),
  });

  if (image === null) return { status: 'none' };
  if (scanning) {
    if (current.blob) return { status: 'ready', blob: current.blob };
    if (current.refused) return { status: 'refused' };
    return { status: 'scanning', stalled, check: () => update((before) => ({ ...before, checks: 0 })) };
  }
  if (image.status !== 'CLEAN') return { status: 'refused' };
  if (hasLoaded) return { status: 'ready', blob: data };
  return error ? { status: 'error', retry: refresh, retrying: isLoading } : { status: 'loading' };
}
