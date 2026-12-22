import { useState } from 'react';
import { useLocation } from 'react-router';

/**
 * The entrance of a new page inside a layout (motion guide L01, L02, P02): the layout puts the page in a box keyed by the PATH, so
 * another page (or another instrument, order or profile) comes in once with `mo-page`, while the header, navigation and footer stay mounted and still.
 * - Only the path: a filter, a page number or a popup in the query string (`?balasan=`, `?page=2`) keeps the page mounted and plays nothing (guide §5 step 4).
 * - Not on the first page of a visit: the screen that replaces the session check appears at once (P09). Every page reached after that has its entrance.
 * - Nothing waits for it: the new page is already there and usable; reduced motion leaves only the final state (styles/motion.css).
 * @returns {{ key: string, className: string | undefined }} put both on the box around <Outlet />
 */
export function usePageEntrance() {
  const { pathname } = useLocation();
  const [seen, setSeen] = useState({ first: pathname, moved: false });
  const moved = seen.moved || pathname !== seen.first;
  if (moved && !seen.moved) setSeen({ first: seen.first, moved: true });
  return { key: pathname, className: moved ? 'mo-page' : undefined };
}
