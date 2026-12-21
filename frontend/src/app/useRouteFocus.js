import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * After a navigation inside the app, move keyboard and screen-reader focus to the main content, so the new page is
 * announced and the next Tab starts at its top. Nothing happens on the first render (the browser already handles it).
 * The new page always opens at its top, header included: focusing <main> must not scroll the page down to it (the
 * browser did that only sometimes, depending on how tall the page was when it got the focus).
 * @returns {React.RefObject<HTMLElement | null>} attach to the <main> element (it needs tabIndex={-1})
 */
export function useRouteFocus() {
  const ref = useRef(null);
  const { pathname } = useLocation();
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    // a dialog that opened with the new page (the profile editor of /app/profile?edit=1) already holds the focus: its layout effect ran first, and taking it away would leave a keyboard user outside the dialog
    if (!document.activeElement?.closest?.('[aria-modal="true"]')) ref.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [pathname]);
  return ref;
}
