// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as mockAuth from '../../mocks/auth/index.js';
import { resetScenario } from '../../mocks/scenarios.js';
import { server } from '../../mocks/server.js';
import { resetAuthStoreForTests } from '../../stores/useAuthStore.js';
import { usePreferencesStore } from '../../stores/usePreferencesStore.js';
import { resetWorkspaceStoreForTests } from '../../stores/useWorkspaceStore.js';
import { CUSTOMER } from '../../test/authFixtures.js';
import { setupMockServer } from '../../test/mockServer.js';
import { currentLocation, renderApp } from '../../test/routerHelpers.jsx';

/**
 * "Dana virtual" (/app/funding) through the real route, the hooks, the guarded transport and the demo mock API (mocks/transferWrites.js). The demo run 2 starts with Rp4.992.500,00 settled and Rp3.427.155,50 withdrawable.
 */
setupMockServer();

let posts;
const observe = ({ request }) => {
  if (request.method === 'POST' && /\/transfers$/.test(new URL(request.url).pathname)) posts.push({ key: request.headers.get('Idempotency-Key'), body: request.clone().json() });
};

beforeEach(() => {
  resetAuthStoreForTests();
  resetWorkspaceStoreForTests();
  resetScenario();
  vi.stubEnv('VITE_API_MODE', 'mock');
  mockAuth.resetAuthMock({ now: Date.now() });
  posts = [];
  server.events.on('request:start', observe);
});
afterEach(() => {
  server.events.removeListener('request:start', observe);
  resetAuthStoreForTests();
  resetWorkspaceStoreForTests();
  usePreferencesStore.getState().setPreferences({ language: 'id' });
  vi.unstubAllEnvs();
});

const balance = () => within(screen.getByRole('region', { name: 'Saldo kas' }));
const history = () => within(screen.getByRole('region', { name: 'Riwayat dana' }));
const amount = () => screen.getByRole('textbox', { name: /Jumlah \(Rp\)/ });
const ready = async () => {
  await screen.findByText('Rp4.992.500,00', {}, { timeout: 3000 });
  await screen.findByText('Belum ada tambah atau tarik dana di run ini.');
};

describe('switched off (the default)', () => {
  it('shows the balance and the history, says it is off, and posts nothing', async () => {
    const user = userEvent.setup();
    renderApp('/app/funding', { user: CUSTOMER });
    expect(screen.getByRole('heading', { level: 1, name: 'Dana virtual' })).toBeInTheDocument();
    await ready();
    expect(screen.getByText('Tambah dan tarik dana dimatikan di versi ini.')).toBeInTheDocument();
    expect(amount()).toBeDisabled();
    const send = screen.getByRole('button', { name: 'Tambah dana virtual' });
    expect(send).toBeDisabled();
    await user.click(send);
    expect(posts).toEqual([]);
  });
});

describe('switched on (VITE_ENABLE_TRANSFERS=true)', () => {
  beforeEach(() => vi.stubEnv('VITE_ENABLE_TRANSFERS', 'true'));

  it('a top-up completes, the balance and the history are read again, and the field is emptied', async () => {
    const user = userEvent.setup();
    renderApp('/app/funding', { user: CUSTOMER });
    await ready();
    await user.click(screen.getByRole('button', { name: 'Rp1.000.000' }));
    expect(screen.getByText('Setelah ditambah, kas tersedia menjadi Rp5.992.500,00.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tambah dana virtual' }));
    expect(await screen.findByText('Dana virtual Rp1.000.000,00 sudah ditambahkan.')).toBeInTheDocument();
    await waitFor(() => expect(balance().getByText('Rp5.992.500,00')).toBeInTheDocument());
    const rows = await history().findAllByRole('listitem');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent(/Tambah dana.*Rp1\.000\.000,00.*Selesai/);
    expect(amount()).toHaveValue('');
    expect(posts).toHaveLength(1);
    expect(await posts[0].body).toEqual({ paperRunId: 2, direction: 'TOP_UP', amount: '1000000.00' });
  });

  it('"Tarik dana" from the address opens a withdrawal; more than the withdrawable cash is caught before sending', async () => {
    const user = userEvent.setup();
    renderApp('/app/funding?direction=WITHDRAW', { user: CUSTOMER });
    await ready();
    expect(screen.getByRole('radio', { name: 'Tarik dana' })).toBeChecked();
    await user.type(amount(), '5.000.000');
    await user.click(screen.getByRole('button', { name: 'Tarik dana virtual' }));
    expect(screen.getByText('Lebih besar dari yang bisa ditarik (Rp3.427.155,50).')).toBeInTheDocument();
    expect(posts).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Semua' }));
    expect(amount()).toHaveValue('3.427.155,50');
    await user.click(screen.getByRole('button', { name: 'Tarik dana virtual' }));
    expect(await screen.findByText('Dana virtual Rp3.427.155,50 sudah ditarik.')).toBeInTheDocument();
    await waitFor(() => expect(balance().getAllByText('Rp0,00').length).toBeGreaterThan(0));
    await user.click(screen.getByRole('radio', { name: 'Tambah dana' }));
    expect(currentLocation()).toBe('/app/funding');
  });

  it('a top-up above the daily limit is refused with the limit in words, and listed as refused', async () => {
    const user = userEvent.setup();
    renderApp('/app/funding', { user: CUSTOMER });
    await ready();
    await user.type(amount(), '100.000.001');
    await user.click(screen.getByRole('button', { name: 'Tambah dana virtual' }));
    expect(await screen.findByText('Melebihi batas tambah dana per hari (Rp100.000.000,00). Hari ini sudah ditambah Rp0,00.')).toBeInTheDocument();
    const rows = await history().findAllByRole('listitem');
    expect(rows[0]).toHaveTextContent(/Melebihi batas per hari.*Ditolak/);
    expect(balance().getByText('Rp4.992.500,00')).toBeInTheDocument();
  });

  it('a lost answer is uncertain; "Kirim ulang" sends the SAME intent with the SAME key, so the money moves once', async () => {
    const user = userEvent.setup();
    server.use(http.post('*/api/v1/accounts/:accountId/transfers', () => HttpResponse.json({ error: { code: 'INTERNAL', message: 'x', details: [], requestId: 'r-1' } }, { status: 502 }), { once: true }));
    renderApp('/app/funding', { user: CUSTOMER });
    await ready();
    await user.type(amount(), '250.000');
    await user.click(screen.getByRole('button', { name: 'Tambah dana virtual' }));
    expect(await screen.findByText(/belum pasti dananya sudah berpindah/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Kirim ulang' }));
    expect(await screen.findByText('Dana virtual Rp250.000,00 sudah ditambahkan.')).toBeInTheDocument();
    expect(posts).toHaveLength(2);
    expect(posts[1].key).toBe(posts[0].key);
    expect(await history().findAllByRole('listitem')).toHaveLength(1);
  });

  it('is in English when the language is English', async () => {
    usePreferencesStore.getState().setPreferences({ language: 'en' });
    renderApp('/app/funding', { user: CUSTOMER });
    expect(screen.getByRole('heading', { level: 1, name: 'Virtual funds' })).toBeInTheDocument();
    expect(await screen.findByText('Available cash', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Funds history' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'About virtual funds' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add virtual funds' })).toBeInTheDocument();
  });
});
