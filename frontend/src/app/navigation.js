/**
 * Navigation data for the layouts. Labels follow the prototype (BIONS Prototype Visual Enhancement); targets follow
 * FE guide §6. Data only, so tests and layouts read the same list.
 */

/** Main navigation of the customer header (prototype order). `end` makes /app match only the dashboard. `labelKey` is the name in layouts/messages.js. */
export const CUSTOMER_NAV = Object.freeze([
  { labelKey: 'nav.home', to: '/app', end: true },
  { labelKey: 'nav.market', to: '/app/market' },
  { labelKey: 'nav.portfolio', to: '/app/portfolio' },
  { labelKey: 'nav.orders', to: '/app/orders' },
  { labelKey: 'nav.research', to: '/app/research' },
  { labelKey: 'nav.community', to: '/app/community' },
]);

/**
 * Routes of FE guide §6 that the prototype does not show in the header: reachable from the account menu.
 * Sign-out is not here: it belongs to the auth batch.
 */
export const ACCOUNT_MENU = Object.freeze([
  { labelKey: 'account.watchlists', to: '/app/watchlists', icon: 'watchlist' },
  { labelKey: 'account.funding', to: '/app/funding', icon: 'funds' },
  { labelKey: 'account.documents', to: '/app/documents', icon: 'documents' },
  { labelKey: 'account.support', to: '/app/support', icon: 'support' },
  { labelKey: 'account.settings', to: '/app/settings', icon: 'settings' },
]);

/** Staff sidebar groups (prototype "Staf · Ringkasan"). */
export const STAFF_NAV_GROUPS = Object.freeze([
  {
    title: 'Operasional',
    items: [
      { label: 'Ringkasan', to: '/staff', end: true, icon: 'home' },
      { label: 'Moderasi', to: '/staff/moderasi', icon: 'community' },
      { label: 'Dukungan', to: '/staff/dukungan', icon: 'support' },
      { label: 'Penerbitan riset', to: '/staff/riset', icon: 'research' },
      { label: 'Kontrol simulasi', to: '/staff/kontrol-simulasi', icon: 'settings' },
      { label: 'Status layanan', to: '/staff/status-layanan', icon: 'market' },
    ],
  },
  { title: 'Kepatuhan', items: [{ label: 'Log audit', to: '/staff/log-audit', icon: 'documents' }] },
  { title: 'Keamanan', items: [{ label: 'Peran dan akses', to: '/staff/peran-akses', icon: 'info' }] },
]);

/** Staff items below the groups ("Keluar" is a button of the layout, not a route). */
export const STAFF_FOOTER_NAV = Object.freeze([
  { label: 'Panduan staf', to: '/staff/panduan', icon: 'support' },
  { label: 'Pengaturan', to: '/staff/pengaturan', icon: 'settings' },
]);

export const DISCLAIMER_PUBLIC = 'BIONS adalah produk simulasi dari BNI Sekuritas. Tidak terhubung ke bursa, broker, atau rekening bank.';
