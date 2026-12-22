import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
process.env.EXPO_PUBLIC_API_BASE_URL = 'http://api.test';
const { useAuthStore } = await import('../src/store/useAuthStore.js');
const { useAccountStore } = await import('../src/store/useAccountStore.js');
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  useAccountStore.getState().reset();
});

function respond(status, body) {
  return new Response(JSON.stringify(body), { status });
}

test('picks the first ACTIVE account with an active run', async () => {
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok' });
  globalThis.fetch = async () =>
    respond(200, {
      data: [
        { accountId: 9, status: 'CLOSED', activeRun: { paperRunId: 3 } },
        { accountId: 1, label: 'Akun Simulasi Budi', status: 'ACTIVE', activeRun: { paperRunId: 1 } },
      ],
    });
  await useAccountStore.getState().load();
  const s = useAccountStore.getState();
  assert.equal(s.status, 'ready');
  assert.equal(s.activeAccountId, 1);
  assert.equal(s.activePaperRunId, 1);
});

test('no usable account → empty, server error → error (not fake data)', async () => {
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok' });
  globalThis.fetch = async () => respond(200, { data: [] });
  await useAccountStore.getState().load();
  assert.equal(useAccountStore.getState().status, 'empty');
  globalThis.fetch = async () => respond(500, { error: { code: 'INTERNAL', message: 'x', requestId: 'r1' } });
  await useAccountStore.getState().load();
  assert.equal(useAccountStore.getState().status, 'error');
  assert.equal(useAccountStore.getState().activeAccountId, null);
});

test('a new run started on the web replaces the old one; the label uses runNumber, requests the id', async () => {
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok' });
  const account = (activeRun) => respond(200, { data: [{ accountId: 1, label: 'A', status: 'ACTIVE', activeRun }] });
  globalThis.fetch = async () => account({ paperRunId: 41, runNumber: 1 });
  await useAccountStore.getState().load();
  assert.deepEqual([useAccountStore.getState().activePaperRunId, useAccountStore.getState().activeRunNumber], [41, 1]);

  let release;
  globalThis.fetch = () => new Promise((resolve) => (release = () => resolve(account({ paperRunId: 57, runNumber: 2 }))));
  const reload = useAccountStore.getState().load();
  assert.equal(useAccountStore.getState().status, 'ready', 'screens stay up while reloading');
  release();
  await reload;
  assert.deepEqual([useAccountStore.getState().activePaperRunId, useAccountStore.getState().activeRunNumber], [57, 2]);

  globalThis.fetch = async () => respond(500, { error: { code: 'INTERNAL' } });
  await useAccountStore.getState().load();
  assert.equal(useAccountStore.getState().status, 'ready', 'a failed reload keeps the known account');
  assert.equal(useAccountStore.getState().activePaperRunId, 57);
});

test('signing out clears the account context', async () => {
  useAuthStore.setState({ status: 'signedIn', accessToken: 'tok' });
  useAccountStore.setState({ status: 'ready', activeAccountId: 1, activePaperRunId: 1 });
  useAuthStore.setState({ status: 'signedOut', accessToken: null });
  assert.equal(useAccountStore.getState().activeAccountId, null);
  assert.equal(useAccountStore.getState().status, 'idle');
});
