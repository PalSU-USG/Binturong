'use client'

import { createContext, use, useCallback, useEffect, useState } from 'react'

import canUseDOM from '@/utilities/canUseDOM'

import { defaultTheme, themeLocalStorageKey } from './shared'
import type { Theme, ThemeContextType } from './types'
import { themeIsValid } from './types'

const ThemeContext = createContext<ThemeContextType>({ setTheme: () => null, theme: undefined })

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  // server + initial client render both `defaultTheme` to avoid hydration mismatch;
  // stored preference applied after mount.
  const [theme, setThemeState] = useState<Theme>(defaultTheme)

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
    // after mount: apply a valid stored preference; no `prefers-color-scheme`.
    const preference = canUseDOM ? window.localStorage.getItem(themeLocalStorageKey) : null
    if (themeIsValid(preference)) setThemeState(preference)
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return <ThemeContext value={{ setTheme, theme }}>{children}</ThemeContext>
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
