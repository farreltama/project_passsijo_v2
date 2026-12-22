import { describe, expect, it } from 'vitest';
import { buildTransferRequest, isTransferRequest, normalizeTransfer, normalizeTransferPage, transferBodyOf, transferFingerprintOf, transferPathOf } from './transferContract.js';

const ROW = { transferId: 7, direction: 'TOP_UP', amount: '1000000.00', status: 'COMPLETED', simulatedBankLabel: 'Dompet demo (SIM)', failureCode: null, failureMessage: null, completedAt: '2026-12-10T07:00:00Z', failedAt: null, createdAt: '2026-12-10T07:00:00Z' };

describe('a transfer request', () => {
  it('is built only from a positive account, run, a known direction and positive canonical money', () => {
    expect(buildTransferRequest({ accountId: 1, paperRunId: 2, direction: 'WITHDRAW', amount: '250.50' })).toEqual({ ok: true, request: { accountId: 1, paperRunId: 2, direction: 'WITHDRAW', amount: '250.50' } });
    expect(buildTransferRequest({ accountId: 0, paperRunId: 2, direction: 'TOP_UP', amount: '1.00' })).toEqual({ ok: false, field: 'accountId' });
    expect(buildTransferRequest({ accountId: 1, paperRunId: 2, direction: 'DEPOSIT', amount: '1.00' })).toEqual({ ok: false, field: 'direction' });
    for (const amount of ['0.00', '-5.00', '5', '1.000,00', undefined]) expect(buildTransferRequest({ accountId: 1, paperRunId: 2, direction: 'TOP_UP', amount }).ok, String(amount)).toBe(false);
  });

  it('goes on the wire without the account (it is in the path), and its fingerprint names the whole intent', () => {
    const { request } = buildTransferRequest({ accountId: 1, paperRunId: 2, direction: 'TOP_UP', amount: '5.00' });
    expect(transferPathOf(1)).toBe('/accounts/1/transfers');
    expect(transferBodyOf(request)).toEqual({ paperRunId: 2, direction: 'TOP_UP', amount: '5.00' });
    expect(transferFingerprintOf(request)).not.toBe(transferFingerprintOf({ ...request, amount: '6.00' }));
    expect(isTransferRequest(request)).toBe(true);
    expect(isTransferRequest({ ...request, note: 'x' })).toBe(false);
  });
});

describe('a transfer answer', () => {
  it('is read field by field', () => {
    expect(normalizeTransfer(ROW)).toEqual({ transferId: 7, direction: 'TOP_UP', amount: '1000000.00', status: 'COMPLETED', bankLabel: 'Dompet demo (SIM)', failureCode: null, completedAt: '2026-12-10T07:00:00Z', failedAt: null, createdAt: '2026-12-10T07:00:00Z' });
  });

  it('refuses what cannot be right', () => {
    for (const bad of [{ ...ROW, transferId: 0 }, { ...ROW, direction: 'IN' }, { ...ROW, amount: '0.00' }, { ...ROW, status: 'DONE' }, { ...ROW, createdAt: 'yesterday' }]) expect(() => normalizeTransfer(bad)).toThrow(TypeError);
  });

  it('a page lists each transfer once and names its run', () => {
    expect(normalizeTransferPage({ data: [ROW], page: 1, pageSize: 10, total: 1, paperRunId: 2 })).toMatchObject({ total: 1, paperRunId: 2, transfers: [{ transferId: 7 }] });
    expect(() => normalizeTransferPage({ data: [ROW, ROW], page: 1, pageSize: 10, total: 2, paperRunId: 2 })).toThrow(/twice/);
    expect(() => normalizeTransferPage({ data: [], page: 1, pageSize: 10, total: 0 })).toThrow(/paperRunId/);
  });
});
