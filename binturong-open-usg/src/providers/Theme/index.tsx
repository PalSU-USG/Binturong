'use client'

import { createContext, use, useCallback, useEffect, useSyncExternalStore } from 'react'

import canUseDOM from '@/utilities/canUseDOM'

import { defaultTheme, themeLocalStorageKey } from './shared'
import type { Theme, ThemeContextType } from './types'
import { themeIsValid } from './types'

const ThemeContext = createContext<ThemeContextType>({ setTheme: () => null, theme: undefined })
const themeChangeEvent = 'payload-theme-change'

const subscribe = (onChange: () => void) => {
  if (!canUseDOM) return () => {}
  window.addEventListener('storage', onChange)
  window.addEventListener(themeChangeEvent, onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(themeChangeEvent, onChange)
  }
}

const readTheme = (): Theme => {
  if (!canUseDOM) return defaultTheme
  const stored = window.localStorage.getItem(themeLocalStorageKey)
  return themeIsValid(stored) ? stored : defaultTheme
}

// The server has no storage, so hydration starts from the same light theme the HTML rendered.
const serverTheme = (): Theme => defaultTheme

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = useSyncExternalStore(subscribe, readTheme, serverTheme)

  const setTheme = useCallback((themeToSet: Theme | null) => {
    if (!canUseDOM) return
    if (themeToSet === null) window.localStorage.removeItem(themeLocalStorageKey)
    else window.localStorage.setItem(themeLocalStorageKey, themeToSet)
    window.dispatchEvent(new Event(themeChangeEvent))
  }, [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  return <ThemeContext value={{ setTheme, theme }}>{children}</ThemeContext>
}

export const useTheme = (): ThemeContextType => use(ThemeContext)
