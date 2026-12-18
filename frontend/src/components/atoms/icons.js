/**
 * Registry of icons: name → original FigCraft SVG file in public/assets/icons/.
 * Only icons that are used are listed; add a name here (and copy the unchanged SVG) when a batch needs it.
 */
export const ICON_FILES = {
  search: 'icon-search.svg',
  info: 'icon-info.svg',
  // Batch 7 (navigation and header): unchanged FigCraft SVGs.
  bell: 'icon-bell.svg',
  'chevron-down': 'icon-chevron-down.svg',
  home: 'icon-home.svg',
  community: 'icon-community.svg',
  support: 'icon-support.svg',
  research: 'icon-research.svg',
  settings: 'icon-settings.svg',
  documents: 'icon-documents.svg',
  market: 'icon-market.svg',
  logout: 'icon-logout.svg',
  funds: 'icon-funds.svg',
  watchlist: 'icon-watchlist.svg',
};

/**
 * Icons that FigCraft does not have: unchanged Material Symbols (Rounded) in public/assets/icons/material/ (Apache 2.0, see the README there).
 * A name ending in `-fill` is the filled form of the same symbol, for a control that is on (a reaction that is given).
 */
export const MATERIAL_ICON_FILES = {
  'thumb-up': 'ms-thumb-up.svg',
  'thumb-up-fill': 'ms-thumb-up-fill.svg',
  lightbulb: 'ms-lightbulb.svg',
  'lightbulb-fill': 'ms-lightbulb-fill.svg',
  'chat-bubble': 'ms-chat-bubble.svg',
  edit: 'ms-edit.svg',
  flag: 'ms-flag.svg',
  'add-photo-alternate': 'ms-add-photo-alternate.svg',
  close: 'ms-close.svg',
  forum: 'ms-forum.svg',
  image: 'ms-image.svg',
  'more-horiz': 'ms-more-horiz.svg',
};

/**
 * @param {string} name
 * @returns {string | null} URL of the SVG asset, or null for an unknown name
 */
export function iconUrl(name) {
  if (typeof name !== 'string') return null;
  if (Object.hasOwn(ICON_FILES, name)) return `${import.meta.env.BASE_URL}assets/icons/${ICON_FILES[name]}`;
  if (Object.hasOwn(MATERIAL_ICON_FILES, name)) return `${import.meta.env.BASE_URL}assets/icons/material/${MATERIAL_ICON_FILES[name]}`;
  return null;
}
