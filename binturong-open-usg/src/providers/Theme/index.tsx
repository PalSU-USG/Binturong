'use client'

import { createContext, use, useEffect, useSyncExternalStore } from 'react'

import type { Theme, ThemeContextType } from './types'
import { defaultTheme, getImplicitPreference, themeLocalStorageKey } from './shared'
import { themeIsValid } from './types'

const ThemeContext = createContext<ThemeContextType>({ setTheme: () => null, theme: undefined })

function subscribeToTheme(notify: () => void) {
  const observer = new MutationObserver(notify)
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  return () => observer.disconnect()
}

function getTheme(): Theme | undefined {
  const value = document.documentElement.getAttribute('data-theme')
  return themeIsValid(value) ? value : undefined
}

function setTheme(theme: Theme | null) {
  if (theme) {
    window.localStorage.setItem(themeLocalStorageKey, theme)
  } else {
    window.localStorage.removeItem(themeLocalStorageKey)
  }
  document.documentElement.setAttribute('data-theme', theme ?? getImplicitPreference() ?? defaultTheme)
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useSyncExternalStore(subscribeToTheme, getTheme, () => undefined)

  useEffect(() => {
    const preference = window.localStorage.getItem(themeLocalStorageKey)
    document.documentElement.setAttribute(
      'data-theme',
      themeIsValid(preference) ? preference : getImplicitPreference() ?? defaultTheme,
    )
  }, [])

  return <ThemeContext value={{ setTheme, theme }}>{children}</ThemeContext>
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
