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
    function themeIsValid(theme) { return theme === 'light' || theme === 'dark'; }
    var preference = null;
    try { preference = window.localStorage.getItem('${themeLocalStorageKey}'); } catch (e) {}
    var themeToSet = themeIsValid(preference) ? preference : '${defaultTheme}';
    document.documentElement.setAttribute('data-theme', themeToSet);
  })();
          `,
        }}
      />
    )
  })

  return null
}
