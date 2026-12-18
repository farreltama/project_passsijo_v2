import { createContext } from 'react';

/** How the profile screens make an internal link: `({ to, className, children }) => element`. The router lives only in src/app, so the route or layout supplies it; without one a plain anchor is used. */
export const ProfileLinkContext = createContext(null);

/** How a post in a list opens over its page, with its replies: `(post) => void`, supplied by the route (src/app/pages/PostPopupHost.jsx). Without one, "Balas" and the count of replies are links to the page of the post. */
export const PostOpenerContext = createContext(null);

export const MY_PROFILE_PATH = '/app/profile';
export const EDIT_PROFILE_PATH = '/app/profile?edit=1';
export const profilePath = (handle) => `/app/community/profiles/${handle}`;
export const COMMUNITY_PATH = '/app/community';
export const postPath = (postId) => `/app/community/posts/${postId}`;
export const editPostPath = (postId) => `${postPath(postId)}?edit=1`;
