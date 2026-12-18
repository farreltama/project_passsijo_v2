import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { PostPopup } from '../../features/community/PostPopup.jsx';
import { usePostDetail } from '../../features/community/usePostDetail.js';
import { PostOpenerContext } from '../../features/profile/profileLinks.js';
import { useAuthStore } from '../../stores/useAuthStore.js';
import { parseRouteId } from '../../utils/identifiers.js';

/** The post that is open over a list is part of the address (`?balasan=203`): Back closes it, a refresh opens it again. Its id is checked like a route id. */
export const POPUP_PARAM = 'balasan';

function Popup({ postId, onClose }) {
  const [page, setPage] = useState(1);
  const data = usePostDetail({ postId, page, editing: false });
  return <PostPopup {...data} onPageChange={setPage} onClose={onClose} />;
}

/**
 * Wraps a page that lists posts (the feed, a profile): "Balas" and the count of replies of a post open it over the page, with its replies (features/community/PostPopup.jsx).
 * The rest of the query stays as it is. Keyed by the post and by who is signed in, so another post starts clean and nothing typed by one customer is there for the next.
 * On closing, the list is read again (`onClosed`), so what was done in the popup (a reaction, a reply) shows in the list too.
 *
 * @param {{ onClosed?: () => void, children: React.ReactNode }} props
 */
export function PostPopupHost({ onClosed, children }) {
  const [params, setParams] = useSearchParams();
  const generation = useAuthStore((state) => state.generation);
  const postId = parseRouteId(params.get(POPUP_PARAM));
  const open = (post) => setParams((before) => {
    const next = new URLSearchParams(before);
    next.set(POPUP_PARAM, String(post.postId));
    return next;
  });
  const close = () => {
    setParams((before) => {
      const next = new URLSearchParams(before);
      next.delete(POPUP_PARAM);
      return next;
    }, { replace: true });
    onClosed?.();
  };
  return (
    <PostOpenerContext.Provider value={open}>
      {children}
      {postId === null ? null : <Popup key={`${generation}:${postId}`} postId={postId} onClose={close} />}
    </PostOpenerContext.Provider>
  );
}
