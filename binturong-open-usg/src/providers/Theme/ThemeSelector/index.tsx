'use client'

import { Moon, Sun } from 'lucide-react'

import { useTheme } from '..'

/**
 * Theme toggle. Real `<button>`, keyboard operable, visible `:focus-visible`, `aria-pressed`,
 * `aria-label`, `aria-hidden` icons + text label (not color-only). No `prefers-color-scheme`.
 * Both light and dark modes must meet WCAG AA contrast. `payload-theme`, default light.
 */
export const ThemeSelector = () => {
  const { theme, setTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      aria-pressed={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="inline-flex min-h-[var(--target-hit)] items-center gap-2 rounded bg-transparent px-2 text-on-brand-deep hover:bg-on-brand-deep/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-brand-deep"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      {isDark ? (
        <Moon className="size-4" aria-hidden="true" />
      ) : (
        <Sun className="size-4" aria-hidden="true" />
      )}
      <span className="text-sm">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  )
}
