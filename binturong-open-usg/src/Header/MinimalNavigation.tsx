'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import React from 'react'

import { matchPath } from './currentPath'

export function MinimalNavigation({ unavailable = false }: { unavailable?: boolean }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Primary" className="site-nav">
      <div className="site-nav-bar">
        <ul className="site-nav-list site-nav-minimal">
          <li className="site-nav-item">
            <Link
              className="site-nav-link"
              href="/"
              aria-current={matchPath('/', pathname) === 'page' ? 'page' : undefined}
            >
              Home
            </Link>
          </li>
        </ul>
        <Link
          className="site-nav-link site-nav-search"
          href="/search"
          aria-current={matchPath('/search', pathname) === 'page' ? 'page' : undefined}
        >
          Search
        </Link>
      </div>
      {unavailable && (
        <p className="site-nav-notice">
          Navigation is unavailable right now. Home and Search still work.
        </p>
      )}
    </nav>
  )
}
