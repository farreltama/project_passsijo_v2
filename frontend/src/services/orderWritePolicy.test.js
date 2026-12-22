// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { AppError, ERROR_CODES } from './appError.js';
import { guardCancelPost, guardOrderPost, guardRunPost, ORDER_CANCEL_DISABLED, ORDER_SUBMISSION_DISABLED, RUN_RESET_DISABLED } from './orderWritePolicy.js';

const KEY = '3f0f6d0e-6a55-4b8e-9a55-0c2f6f3f7a11';
const good = () => ({ auth: 'bearer', replay: 'never', generation: 3, headers: { 'Idempotency-Key': KEY } });
const world = (enabled = true) => {
  const post = vi.fn(async () => ({ status: 201 }));
  return { post, guarded: guardOrderPost(post, { isEnabled: () => enabled }) };
};
const fail = (promise) => promise.then(() => null, (error) => error);

describe('guardOrderPost (the boundary of the order write)', () => {
  it('passes exactly the verified call: POST /orders, bearer, never replayed, a generation, one Idempotency-Key', async () => {
    const { post, guarded } = world();
    await guarded('/orders', { a: 1 }, { ...good(), signal: new AbortController().signal });
    expect(post).toHaveBeenCalledTimes(1);
    expect(post.mock.calls[0][0]).toBe('/orders');
  });

  it('while order submission is OFF it refuses everything, and sends nothing', async () => {
    const { post, guarded } = world(false);
    const error = await fail(guarded('/orders', {}, good()));
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe(ORDER_SUBMISSION_DISABLED);
    expect(error.outcomeUncertain).toBe(false);
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['cancellation', '/orders/7/cancel'],
    ['a new run', '/accounts/1/runs'],
    ['funding', '/accounts/1/funding'],
    ['the estimate (a read)', '/orders/estimate'],
    ['the recovery (a read)', '/requests/3f0f6d0e-6a55-4b8e-9a55-0c2f6f3f7a11'],
    ['a watchlist', '/watchlists'],
    ['a community post', '/posts'],
    ['a query string', '/orders?x=1'],
    ['a trailing slash', '/orders/'],
    ['an absolute URL', 'http://evil.test/orders'],
    ['a dot segment', '/orders/../runs'],
    ['no path', undefined],
  ])('refuses %s: INVALID_REQUEST and nothing is sent', async (_name, path) => {
    const { post, guarded } = world();
    const error = await fail(guarded(path, {}, good()));
    expect(error.code).toBe(ERROR_CODES.INVALID_REQUEST);
    expect(post).not.toHaveBeenCalled();
  });

  it.each([
    ['no options', undefined],
    ['a generation that is missing', (o) => { delete o.generation; return o; }],
    ['a generation that is text', (o) => ({ ...o, generation: '3' })],
    ['a negative generation', (o) => ({ ...o, generation: -1 })],
    ['a fractional generation', (o) => ({ ...o, generation: 1.5 })],
    ['auth none', (o) => ({ ...o, auth: 'none' })],
    ['replay safe', (o) => ({ ...o, replay: 'safe' })],
    ['replay missing', (o) => { delete o.replay; return o; }],
    ['an extra option', (o) => ({ ...o, credentials: 'include' })],
    ['an Authorization header of the caller', (o) => ({ ...o, headers: { ...o.headers, Authorization: 'Bearer x' } })],
    ['no Idempotency-Key', (o) => ({ ...o, headers: {} })],
    ['an Idempotency-Key that is not a UUID', (o) => ({ ...o, headers: { 'Idempotency-Key': 'abc' } })],
    ['headers that are not an object', (o) => ({ ...o, headers: 'x' })],
  ])('refuses %s', async (_name, change) => {
    const { post, guarded } = world();
    const options = typeof change === 'function' ? change(good()) : change;
    const error = await fail(guarded('/orders', {}, options));
    expect(error.code).toBe(ERROR_CODES.INVALID_REQUEST);
    expect(post).not.toHaveBeenCalled();
  });

  it('is a function that posts and nothing else: no other verb, no retry, no key of its own', () => {
    const { guarded } = world();
    expect(typeof guarded).toBe('function');
    expect(Object.keys(guarded)).toEqual([]);
    expect(() => guardOrderPost(null, { isEnabled: () => true })).toThrow(TypeError);
    expect(() => guardOrderPost(() => {}, {})).toThrow(TypeError);
  });

  it('reads the switch at every call, so turning it off stops the next order', async () => {
    let on = true;
    const post = vi.fn(async () => ({}));
    const guarded = guardOrderPost(post, { isEnabled: () => on });
    await guarded('/orders', {}, good());
    on = false;
    expect((await fail(guarded('/orders', {}, good()))).code).toBe(ORDER_SUBMISSION_DISABLED);
    expect(post).toHaveBeenCalledTimes(1);
  });
});

describe.each([
  ['guardCancelPost', guardCancelPost, '/orders/42/cancel', ORDER_CANCEL_DISABLED, ['/orders', '/orders/42', '/orders/0/cancel', '/orders/abc/cancel', '/orders/42/cancel/x', '/accounts/1/runs']],
  ['guardRunPost', guardRunPost, '/accounts/1/runs', RUN_RESET_DISABLED, ['/orders', '/accounts/1', '/accounts/0/runs', '/accounts/1/runs/2', '/orders/42/cancel']],
])('%s (the boundary of the other customer trading writes)', (_, guard, path, disabledCode, others) => {
  const make = (enabled = true) => {
    const post = vi.fn(async () => ({ data: {}, status: 200 }));
    return { post, guarded: guard(post, { isEnabled: () => enabled }) };
  };

  it('sends its one path with the order options, and nothing while switched off', async () => {
    const on = make();
    await on.guarded(path, {}, good());
    expect(on.post).toHaveBeenCalledWith(path, {}, good());
    const off = make(false);
    const error = await fail(off.guarded(path, {}, good()));
    expect(error).toBeInstanceOf(AppError);
    expect(error.code).toBe(disabledCode);
    expect(off.post).not.toHaveBeenCalled();
  });

  it('refuses every other path, and the options an order refuses', async () => {
    const { post, guarded } = make();
    for (const other of others) expect((await fail(guarded(other, {}, good())))?.code, other).toBe(ERROR_CODES.INVALID_REQUEST);
    for (const options of [{ ...good(), replay: 'once' }, { ...good(), generation: undefined }, { ...good(), headers: {} }, { ...good(), extra: 1 }]) {
      expect((await fail(guarded(path, {}, options)))?.code).toBe(ERROR_CODES.INVALID_REQUEST);
    }
    expect(post).not.toHaveBeenCalled();
  });
});
