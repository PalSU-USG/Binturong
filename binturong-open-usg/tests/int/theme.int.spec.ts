// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost:3000"}
import React from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ThemeProvider } from '@/providers/Theme'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      clear: () => store.clear(),
      getItem: (key: string) => store.get(key) ?? null,
      key: (index: number) => [...store.keys()][index] ?? null,
      get length() {
        return store.size
      },
      removeItem: (key: string) => store.delete(key),
      setItem: (key: string, value: string) => store.set(key, String(value)),
    },
  })
})

afterEach(cleanup)

describe('theme preference', () => {
  it('defaults to system, persists explicit dark/light choices, and clears storage on system', () => {
    const { getByRole } = render(
      React.createElement(ThemeProvider, null, React.createElement(ThemeSelector)),
    )
    const lightBtn = getByRole('button', { name: 'Light' })
    const systemBtn = getByRole('button', { name: 'System' })
    const darkBtn = getByRole('button', { name: 'Dark' })

    expect(systemBtn.getAttribute('aria-pressed')).toBe('true')
    expect(window.localStorage.getItem('payload-theme')).toBeNull()

    act(() => {
      darkBtn.click()
    })
    expect(window.localStorage.getItem('payload-theme')).toBe('dark')
    expect(darkBtn.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark')

    act(() => {
      lightBtn.click()
    })
    expect(window.localStorage.getItem('payload-theme')).toBe('light')
    expect(lightBtn.getAttribute('aria-pressed')).toBe('true')
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')

    act(() => {
      systemBtn.click()
    })
    expect(window.localStorage.getItem('payload-theme')).toBeNull()
    expect(systemBtn.getAttribute('aria-pressed')).toBe('true')
  })

  it('starts from a stored dark preference', () => {
    window.localStorage.setItem('payload-theme', 'dark')
    const { getByRole } = render(
      React.createElement(ThemeProvider, null, React.createElement(ThemeSelector)),
    )
    expect(getByRole('button', { name: 'Dark' }).getAttribute('aria-pressed')).toBe('true')
  })
})
