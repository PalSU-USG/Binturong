'use client'

import { createContext, use, useCallback, useEffect, useState } from 'react'

import canUseDOM from '@/utilities/canUseDOM'

import { defaultTheme, themeLocalStorageKey } from './shared'
import type { Theme, ThemeContextType } from './types'
import { themeIsValid } from './types'

const ThemeContext = createContext<ThemeContextType>({ setTheme: () => null, theme: undefined })

/** Stored `payload-theme` if valid, else light. No `prefers-color-scheme`. */
function readStoredTheme(): Theme {
  if (!canUseDOM) return defaultTheme
  const preference = window.localStorage.getItem(themeLocalStorageKey)
  return themeIsValid(preference) ? preference : defaultTheme
}

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<Theme>(() => readStoredTheme())

  const setTheme = useCallback((themeToSet: Theme | null) => {
    if (themeToSet === null) {
      // clear storage, reset to light
      window.localStorage.removeItem(themeLocalStorageKey)
      setThemeState(defaultTheme)
      document.documentElement.setAttribute('data-theme', defaultTheme)
    } else {
      window.localStorage.setItem(themeLocalStorageKey, themeToSet)
      setThemeState(themeToSet)
      document.documentElement.setAttribute('data-theme', themeToSet)
    }
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return <ThemeContext value={{ setTheme, theme }}>{children}</ThemeContext>
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
