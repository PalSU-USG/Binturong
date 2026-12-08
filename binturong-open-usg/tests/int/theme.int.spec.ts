// @vitest-environment jsdom
// @vitest-environment-options {"url": "http://localhost:3000"}
import React from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { ThemeProvider } from '@/providers/Theme'
import { ThemeSelector } from '@/providers/Theme/ThemeSelector'

const store = new Map<string, string>()

beforeEach(() => {
  store.clear()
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
  it('defaults to light, follows a stored preference, and toggles it', () => {
    render(
      React.createElement(ThemeProvider, null, React.createElement(ThemeSelector)),
    )
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeTruthy()
    expect(window.localStorage.getItem('payload-theme')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(window.localStorage.getItem('payload-theme')).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(window.localStorage.getItem('payload-theme')).toBe('light')
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeTruthy()
  })

  it('starts from a stored dark preference', () => {
    window.localStorage.setItem('payload-theme', 'dark')
    render(
      React.createElement(ThemeProvider, null, React.createElement(ThemeSelector)),
    )
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeTruthy()
  })
})
