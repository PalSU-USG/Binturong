import Link from 'next/link'
import React from 'react'

import { matchPath } from '@/Header/currentPath'
import type { NavItem } from '@/Header/resolveNavigation'
import { mergeSectionPages } from '@/Header/sectionPages'

/** Reuses the resolved Header group and fills in pages the CMS row does not list yet. */
export function SectionIndex({
  section,
  currentPath,
  currentLabel,
  review = false,
}: {
  section: NavItem
  currentPath: string
  currentLabel?: string
  review?: boolean
}) {
  const children = mergeSectionPages(
    section.section,
    section.children.filter((child) => child.available || review),
  )
  if (!children.length) return null
  const exact = children.some((child) => matchPath(child.href, currentPath) === 'page')
  // A menu whose only entry is the page you are on gives no way to go anywhere.
  if (children.length === 1 && exact && !currentLabel) return null
  return (
    <nav aria-label={`${section.label} section`} className="site-section-index">
      <p className="site-section-index-heading">In this section</p>
      <details>
        <summary className="site-section-index-title">In this section</summary>
        <ul>
          {children.map((child) => (
            <li key={child.id}>
              {child.href ? (
                <Link
                  aria-current={matchPath(child.href, currentPath) === 'page' ? 'page' : undefined}
                  href={child.href}
                  {...(child.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {child.label}
                </Link>
              ) : (
                <span>
                  {child.label} <span className="site-nav-note">Not yet available</span>
                </span>
              )}
            </li>
          ))}
          {!exact && currentLabel && (
            <li>
              <span aria-current="page">{currentLabel}</span>
            </li>
          )}
        </ul>
      </details>
    </nav>
  )
}
