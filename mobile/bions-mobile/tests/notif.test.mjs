import test, { afterEach, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.EXPO_PUBLIC_API_BASE_URL = 'http://api.test';
const { useAuthStore } = await import('../src/store/useAuthStore.js');
const n = await import('../src/utils/notifications.js');
const svc = await import('../src/services/notificationService.js');
const { chartPoints } = await import('../src/utils/market.js');

const realFetch = globalThis.fetch;
const respond = (status, body) => new Response(JSON.stringify(body), { status });
let calls;
beforeEach(() => {
  calls = [];
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok', user: { userId: 1 } });
});
afterEach(() => {
  globalThis.fetch = realFetch;
});
function fakeFetch(handler) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), method: init.method, key: init.headers['Idempotency-Key'] });
    return handler(String(url), init);
  };
}

test('notificationTarget: only in-app routes, strict shape', () => {
  assert.deepEqual(n.notificationTarget('/orders/42'), { route: 'orderDetail', orderId: 42 });
  assert.deepEqual(n.notificationTarget('/portfolio'), { route: 'portfolio' });
  assert.deepEqual(n.notificationTarget('/orders'), { route: 'orders' });
  assert.deepEqual(n.notificationTarget('/home'), { route: 'home' });
  // Tahap 17–19: rute Komunitas, Dokumen, Bantuan, dan Perangkat dari daftar izin backend.
  assert.deepEqual(n.notificationTarget('/posts/9'), { route: 'postDetail', postId: 9 });
  assert.deepEqual(n.notificationTarget('/documents/5'), { route: 'documents', documentId: 5 });
  assert.deepEqual(n.notificationTarget('/support/cases/3'), { route: 'supportCase', caseId: 3 });
  assert.deepEqual(n.notificationTarget('/settings/devices'), { route: 'devices' });
  assert.deepEqual(n.notificationTarget('/security'), { route: 'devices' });
  assert.deepEqual(n.notificationTarget('/accounts/7'), { route: 'portfolio' });
  for (const bad of [
    null,
    '',
    '/orders/0',
    '/orders/01',
    '/orders/abc',
    '/orders/42?x=1',
    'https://evil.test/orders/1',
    '//evil.test',
    '/orders/../x',
    '/posts/0',
    '/support/cases',
    '/support/7',
    '/settings/profile',
    '/documents/x',
    '/ORDERS/1',
    '/orders/42/',
    123,
  ]) {
    assert.equal(n.notificationTarget(bad), null, String(bad));
  }
});

test('notificationIcon by type then category, bell fallback', () => {
  assert.equal(n.notificationIcon({ type: 'ORDER_FILLED', category: 'ORDER' }), 'receipt');
  assert.equal(n.notificationIcon({ type: 'DOCUMENT_READY', category: 'ACCOUNT' }), 'file-text');
  assert.equal(n.notificationIcon({ type: 'COMMUNITY_REPLY', category: 'COMMUNITY' }), 'chat-circle');
  assert.equal(n.notificationIcon({ type: 'X', category: 'MARKETING' }), 'bell');
});

test('formatNotificationTime: today time, yesterday label, else date (Jakarta days)', () => {
  const now = Date.parse('2026-12-17T07:00:00Z'); // 14.00 WIB, 17 Des
  assert.equal(n.formatNotificationTime('2026-12-17T07:07:00Z', 'Kemarin', now), '14.07 WIB');
  assert.equal(
    n.formatNotificationTime('2026-12-16T17:30:00Z', 'Kemarin', now),
    '00.30 WIB',
    '00.30 WIB on 17 Des is today',
  );
  assert.equal(n.formatNotificationTime('2026-12-16T06:20:00Z', 'Kemarin', now), 'Kemarin');
  assert.equal(n.formatNotificationTime('2026-12-01T03:00:00Z', 'Kemarin', now), '1 Des 2026');
  assert.equal(n.formatNotificationTime('nope', 'Kemarin', now), '');
});

test('listNotifications sends page params and normalizes the body', async () => {
  fakeFetch(() => respond(200, { data: [{ notificationId: 1 }], page: 2, pageSize: 20, total: 21, unreadCount: 3 }));
  const page = await svc.listNotifications({ page: 2, pageSize: 20 });
  assert.match(calls[0].url, /\/api\/v1\/notifications\?page=2&pageSize=20$/);
  assert.equal(page.total, 21);
  assert.equal(page.unreadCount, 3);
  assert.equal(page.data.length, 1);
});

test('markRead and read-all are POSTs, sent once, errors bubble up', async () => {
  fakeFetch((url) =>
    url.endsWith('/read')
      ? respond(200, { notificationId: 7, readAt: '2026-12-17T07:00:00Z' })
      : respond(200, { updated: 4 }),
  );
  assert.equal((await svc.markNotificationRead(7)).notificationId, 7);
  assert.deepEqual(await svc.markAllNotificationsRead(), { updated: 4 });
  assert.deepEqual(
    calls.map((c) => [c.method, c.url.replace('http://api.test/api/v1', '')]),
    [
      ['POST', '/notifications/7/read'],
      ['POST', '/notifications/read-all'],
    ],
  );
  calls = [];
  fakeFetch(() => respond(404, { error: { code: 'NOTIFICATION_NOT_FOUND', message: 'x' } }));
  await assert.rejects(svc.markNotificationRead(99), (e) => e.code === 'NOTIFICATION_NOT_FOUND');
  assert.equal(calls.length, 1, 'no auto-retry');
});

test('chartPoints carries high/low for the touched day', () => {
  const [p] = chartPoints([{ sessionDate: '2026-12-16', close: '5500.00', high: '5575.00', low: '5400.00' }]);
  assert.equal(p.high, '5575.00');
  assert.equal(p.low, '5400.00');
  assert.equal(p.cents, 550000n);
});
