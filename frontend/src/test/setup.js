import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { DEFAULT_PREFERENCES, usePreferencesStore } from '../stores/usePreferencesStore.js'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  // A test that switched the theme or the language puts them back, so the next test starts in light Indonesian.
  const { theme, language } = usePreferencesStore.getState()
  if (theme !== DEFAULT_PREFERENCES.theme || language !== DEFAULT_PREFERENCES.language) {
    usePreferencesStore.setState({ theme: DEFAULT_PREFERENCES.theme, language: DEFAULT_PREFERENCES.language })
  }
  if (typeof document !== 'undefined') {
    delete document.documentElement.dataset.theme
    document.documentElement.removeAttribute('lang')
  }
})
