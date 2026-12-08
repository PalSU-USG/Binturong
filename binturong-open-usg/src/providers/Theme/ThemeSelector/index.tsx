'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import type { FC } from 'react'

import type { ThemePreference } from '../types'
import { useTheme } from '..'

const options: Array<{
  value: ThemePreference
  label: string
  Icon: typeof Sun
}> = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

export const ThemeSelector: FC = () => {
  const { preference, setTheme } = useTheme()

  return (
    <div
      aria-label="Color theme"
      className="inline-flex max-w-full flex-wrap items-center rounded-md border border-accent-gold/70 bg-brand-deep p-0.5"
      role="group"
    >
      {options.map(({ value, label, Icon }) => {
        const active = preference === value
        return (
          <button
            key={value}
            aria-pressed={active}
            className={`inline-flex min-h-[var(--target-hit)] items-center gap-1.5 rounded-sm px-2.5 text-[length:var(--text-label)] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-gold ${
              active
                ? 'bg-brand text-on-brand'
                : 'text-on-brand-deep hover:bg-on-brand-deep/15'
            }`}
            onClick={() => setTheme(value === 'system' ? null : value)}
            type="button"
          >
            <Icon aria-hidden="true" className="size-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
