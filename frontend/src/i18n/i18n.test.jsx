import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { usePreferencesStore } from '../stores/usePreferencesStore.js';
import { defineMessages, translate, useLocale, useT } from './index.js';

const MESSAGES = defineMessages({
  id: { hello: 'Halo, {name}.', replies: ({ count }) => `${count} balasan`, onlyId: 'Hanya ini' },
  en: { hello: 'Hello, {name}.', replies: ({ count }) => `${count} ${count === 1 ? 'reply' : 'replies'}` },
});

describe('translate', () => {
  it('fills the gaps, in the language asked', () => {
    expect(translate(MESSAGES, 'id', 'hello', { name: 'Raka' })).toBe('Halo, Raka.');
    expect(translate(MESSAGES, 'en', 'hello', { name: 'Raka' })).toBe('Hello, Raka.');
  });

  it('a sentence can be a function of the values, for an English plural', () => {
    expect(translate(MESSAGES, 'en', 'replies', { count: 1 })).toBe('1 reply');
    expect(translate(MESSAGES, 'en', 'replies', { count: 3 })).toBe('3 replies');
    expect(translate(MESSAGES, 'id', 'replies', { count: 3 })).toBe('3 balasan');
  });

  it('a gap without a value stays visible, a key missing in English falls back to Indonesian, an unknown key throws', () => {
    expect(translate(MESSAGES, 'en', 'hello')).toBe('Hello, {name}.');
    expect(translate(MESSAGES, 'en', 'onlyId')).toBe('Hanya ini');
    expect(() => translate(MESSAGES, 'en', 'nope')).toThrow('Unknown message "nope".');
  });
});

describe('useT and useLocale', () => {
  it('follow the language of the preferences, and the page draws again when it changes', () => {
    const { result } = renderHook(() => ({ t: useT(MESSAGES), locale: useLocale() }));
    expect(result.current.t('hello', { name: 'Nadia' })).toBe('Halo, Nadia.');
    expect(result.current.locale).toEqual({ language: 'id', numberLocale: 'id-ID' });
    act(() => usePreferencesStore.getState().setPreferences({ language: 'en' }));
    expect(result.current.t('hello', { name: 'Nadia' })).toBe('Hello, Nadia.');
    expect(result.current.locale).toEqual({ language: 'en', numberLocale: 'en-US' });
  });
});
