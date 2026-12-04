'use client'

import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Moon, Sun } from 'lucide-react'
import type { FC } from 'react'

import { useTheme } from '..'

export const ThemeSelector: FC = () => {
  const { theme, setTheme } = useTheme()

  return (
    <div className="flex h-full items-center gap-2">
      <Label htmlFor="theme-switch">Dark mode</Label>
      <Switch
        id="theme-switch"
        checked={theme === 'dark'}
        uncheckedIcon={<Sun className="size-3.5" aria-hidden="true" />}
        checkedIcon={<Moon className="size-3.5" aria-hidden="true" />}
        onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
      />
    </div>
  )
}
