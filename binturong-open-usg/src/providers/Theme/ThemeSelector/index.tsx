'use client'

import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Moon, Sun } from 'lucide-react'
import React, { useState } from 'react'

import type { Theme } from './types'

import { useTheme } from '..'
import { themeLocalStorageKey } from './types'

export const ThemeSelector: React.FC = () => {
  const { setTheme } = useTheme()
  const [checked, setChecked] = useState(false)

  React.useEffect(() => {
    const preference = window.localStorage.getItem(themeLocalStorageKey)
    setChecked(preference === 'dark')
  }, [])

  return (
    <div className="flex h-full items-center gap-2">
      <Label className="text-white" htmlFor="theme-switch">
        Theme
      </Label>
      <Switch
        id="theme-switch"
        aria-label="Select a theme"
        checked={checked}
        uncheckedIcon={<Sun className="size-3.5" />}
        checkedIcon={<Moon className="size-3.5" />}
        onCheckedChange={(next) => {
          const themeToSet: Theme = next ? 'dark' : 'light'
          setChecked(next)
          setTheme(themeToSet)
        }}
      />
    </div>
  )
}
