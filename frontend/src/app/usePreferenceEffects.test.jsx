import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';
import { resolveTheme, usePreferenceEffects } from './usePreferenceEffects.js';

const html = document.documentElement;

function fakeDevice(dark) {
  const listeners = new Set();
  const query = { matches: dark, addEventListener: (_, fn) => listeners.add(fn), removeEventListener: (_, fn) => listeners.delete(fn) };
  vi.stubGlobal('matchMedia', vi.fn(() => query));
  return {
    turn(next) {
      query.matches = next;
      for (const fn of listeners) fn({ matches: next });
    },
    listeners,
  };
}

describe('usePreferenceEffects', () => {
  it('puts the chosen theme and language on <html>, and changes them at once', () => {
    renderHook(() => usePreferenceEffects());
    expect(html.dataset.theme).toBe('light');
    expect(html.lang).toBe('id');
    act(() => usePreferencesStore.getState().setPreferences({ theme: 'dark', language: 'en' }));
    expect(html.dataset.theme).toBe('dark');
    expect(html.lang).toBe('en');
  });

  it('"Perangkat" follows the device, also when the device changes, and stops listening when it is gone', () => {
    const device = fakeDevice(true);
    usePreferencesStore.getState().setPreferences({ theme: 'system' });
    const { unmount } = renderHook(() => usePreferenceEffects());
    expect(html.dataset.theme).toBe('dark');
    act(() => device.turn(false));
    expect(html.dataset.theme).toBe('light');
    unmount();
    expect(device.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });

  it('resolveTheme: a choice of its own wins over the device', () => {
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
    expect(resolveTheme('system', true)).toBe('dark');
  });
});
