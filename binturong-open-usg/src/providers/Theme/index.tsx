'use client'

import { createContext, use, useEffect, useSyncExternalStore } from 'react'

import type { Theme, ThemeContextType, ThemePreference } from './types'
import { defaultTheme, getImplicitPreference, themeLocalStorageKey } from './shared'
import { themeIsValid } from './types'

const PREFERENCE_EVENT = 'binturong-theme-preference'

const ThemeContext = createContext<ThemeContextType>({
  preference: 'system',
  setTheme: () => null,
  theme: undefined,
})

function subscribeToTheme(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

function getTheme(): Theme | undefined {
  const value = document.documentElement.getAttribute('data-theme')
  return themeIsValid(value) ? value : undefined
}

function subscribeToPreference(notify: () => void) {
  window.addEventListener(PREFERENCE_EVENT, notify)
  window.addEventListener('storage', notify)
  return () => {
    window.removeEventListener(PREFERENCE_EVENT, notify)
    window.removeEventListener('storage', notify)
  }
}

function getPreference(): ThemePreference {
  const stored = window.localStorage.getItem(themeLocalStorageKey)
  return themeIsValid(stored) ? stored : 'system'
}

function setTheme(theme: Theme | null) {
  if (theme) {
    window.localStorage.setItem(themeLocalStorageKey, theme)
  } else {
    window.localStorage.removeItem(themeLocalStorageKey)
  }
  document.documentElement.setAttribute(
    'data-theme',
    theme ?? getImplicitPreference() ?? defaultTheme,
  )
  window.dispatchEvent(new Event(PREFERENCE_EVENT))
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, () => undefined)
  const preference = useSyncExternalStore<ThemePreference>(
    subscribeToPreference,
    getPreference,
    () => 'system',
  )

  useEffect(() => {
    const apply = () => {
      const stored = window.localStorage.getItem(themeLocalStorageKey)
      document.documentElement.setAttribute(
        'data-theme',
        themeIsValid(stored) ? stored : (getImplicitPreference() ?? defaultTheme),
      )
    }
    apply()
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    mediaQuery.addEventListener('change', apply)
    return () => mediaQuery.removeEventListener('change', apply)
  }, [])

  return <ThemeContext value={{ preference, setTheme, theme }}>{children}</ThemeContext>
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
