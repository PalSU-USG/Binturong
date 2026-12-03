'use client'

import { useServerInsertedHTML } from 'next/navigation'
import { useRef } from 'react'

import { defaultTheme, themeLocalStorageKey } from '../ThemeSelector/types'

export function InitTheme() {
  const inserted = useRef(false)
  // The 404 can render the layout on the client. Emit the script only in the initial HTML.
  useServerInsertedHTML(() => {
    if (inserted.current) return null
    inserted.current = true

    return (
      <script
        dangerouslySetInnerHTML={{
          __html: `
  (function () {
    function themeIsValid(theme) {
      return theme === 'light' || theme === 'dark'
    }

    var themeToSet = '${defaultTheme}'
    var preference = window.localStorage.getItem('${themeLocalStorageKey}')

    if (themeIsValid(preference)) {
      themeToSet = preference
    }

    document.documentElement.setAttribute('data-theme', themeToSet)
  })();
  `,
        }}
        id="theme-script"
      />
    )
  })
  return null
}
