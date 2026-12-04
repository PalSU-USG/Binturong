import { getCachedGlobal } from '@/utilities/getGlobals'
import React from 'react'

import { ThemeSelector } from '@/providers/Theme/ThemeSelector'
import { CMSLink } from '@/components/Link'
import { Wordmark } from '@/components/Wordmark'
import type { Footer as FooterType } from '@/payload-types'

async function readFooterLinks(): Promise<NonNullable<FooterType['navItems']>> {
  try {
    return (await getCachedGlobal('footer', 1)())?.navItems || []
  } catch (error) {
    console.error(
      'Footer links unavailable:',
      error instanceof Error ? error.message : 'unknown error',
    )
    return []
  }
}

export async function Footer() {
  const navItems = await readFooterLinks()

  return (
    <footer className="site-footer mt-auto border-t-4 border-accent-gold bg-brand-deep text-on-brand-deep">
      <div className="container flex flex-col gap-6 py-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="shrink-0">
          <Wordmark />
        </div>
        <nav aria-label="Footer">
          {navItems.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-x-6 gap-y-1 p-0 sm:flex-row sm:flex-wrap lg:justify-end">
              {navItems.map(({ link }, i) => (
                <li key={i}>
                  <CMSLink
                    className="inline-flex min-h-[var(--target-hit)] items-center text-[length:var(--text-meta)] font-medium text-on-brand-deep underline underline-offset-4 transition-opacity hover:opacity-85"
                    {...link}
                  />
                </li>
              ))}
            </ul>
          )}
        </nav>
      </div>
      <div className="border-t border-on-brand-deep/25">
        <div className="container flex flex-col gap-3 py-3 text-[length:var(--text-meta)] sm:flex-row sm:items-center sm:justify-between">
          <p className="m-0 text-on-brand-deep/85">
            Palawan State University · University Student Government
          </p>
          <ThemeSelector />
        </div>
      </div>
    </footer>
  )
}
