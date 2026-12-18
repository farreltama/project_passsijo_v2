import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from '../../services/appError.js';

const getPicture = vi.fn();
vi.mock('../../services/readTransport.js', () => ({ getCommunityApi: () => ({ getPicture }) }));

const { SCAN_CHECKS, usePostPicture } = await import('./usePostPicture.js');

const notYet = (status = 'PENDING') => new AppError('This file is not available.', { status: 409, code: 'FILE_NOT_AVAILABLE', details: { kind: 'object', fieldErrors: [], values: { status } } });
const pending = { postId: 7, image: { attachmentId: 3, status: 'PENDING' } };
const blob = new Blob(['x'], { type: 'image/png' });

beforeEach(() => {
  vi.useFakeTimers();
  getPicture.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('usePostPicture, a picture still being scanned', () => {
  it('waits one interval, asks again while the server says "not yet", and shows the picture once it is clean', async () => {
    getPicture.mockRejectedValueOnce(notYet()).mockResolvedValueOnce(blob);
    const { result } = renderHook(() => usePostPicture(pending));
    expect(result.current).toMatchObject({ status: 'scanning', stalled: false });
    expect(getPicture).not.toHaveBeenCalled(); // the post has just said it is not clean
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(getPicture).toHaveBeenCalledTimes(1);
    expect(getPicture.mock.calls[0][0]).toMatchObject({ postId: 7, attachmentId: 3 });
    expect(result.current.status).toBe('scanning');
    await act(async () => vi.advanceTimersByTimeAsync(10000)); // one failure doubles the wait
    expect(result.current).toEqual({ status: 'ready', blob });
    await act(async () => vi.advanceTimersByTimeAsync(60000));
    expect(getPicture).toHaveBeenCalledTimes(2); // done: nothing more is asked
  });

  it('stops after the last check, and asks again only when the writer says so', async () => {
    getPicture.mockRejectedValue(notYet());
    const { result } = renderHook(() => usePostPicture(pending));
    for (let second = 0; second < 600; second += 1) await act(async () => vi.advanceTimersByTimeAsync(1000)); // the page renders between checks
    expect(getPicture).toHaveBeenCalledTimes(SCAN_CHECKS);
    expect(result.current).toMatchObject({ status: 'scanning', stalled: true });
    act(() => result.current.check());
    expect(result.current.stalled).toBe(false);
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(getPicture).toHaveBeenCalledTimes(SCAN_CHECKS + 1);
  });

  it('a file the scan refused is said so, and not asked for again', async () => {
    getPicture.mockRejectedValue(notYet('REJECTED'));
    const { result } = renderHook(() => usePostPicture(pending));
    await act(async () => vi.advanceTimersByTimeAsync(5000));
    expect(result.current).toEqual({ status: 'refused' });
    await act(async () => vi.advanceTimersByTimeAsync(60000));
    expect(getPicture).toHaveBeenCalledTimes(1);
  });

  it('a clean picture is read once, at once, without a loop', async () => {
    getPicture.mockResolvedValue(blob);
    const { result } = renderHook(() => usePostPicture({ postId: 7, image: { attachmentId: 3, status: 'CLEAN' } }));
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(result.current).toEqual({ status: 'ready', blob });
    await act(async () => vi.advanceTimersByTimeAsync(60000));
    expect(getPicture).toHaveBeenCalledTimes(1);
  });
});
