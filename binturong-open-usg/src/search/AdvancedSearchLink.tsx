'use client'

import Link from 'next/link'
import React from 'react'

import { Button } from '@/components/ui/button'
import { ADVANCED_SEARCH_PATH, type SearchType } from './params'

/**
 * Links from quick Search to Advanced search. Server `href` already carries any submitted query;
 * on click in the browser, also carries over freshly typed (unsubmitted) keywords from `#search`.
 */
export const AdvancedSearchLink: React.FC<{
  href: string
  type?: SearchType
}> = ({ href, type = 'all' }) => {
  const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
      return
    }
    const input = document.getElementById('search') as HTMLInputElement | null
    if (!input) return
    const liveQuery = input.value.trim()
    const params = new URLSearchParams()
    if (liveQuery) params.set('q', liveQuery)
    if (type !== 'all') params.set('type', type)
    const nextHref = params.toString()
      ? `${ADVANCED_SEARCH_PATH}?${params.toString()}`
      : ADVANCED_SEARCH_PATH
    if (nextHref !== href) {
      event.preventDefault()
      window.location.assign(nextHref)
    }
  }

  return (
    <Button asChild variant="outline" className="px-4 motion-reduce:transition-none">
      <Link href={href} onClick={handleClick}>
        Advanced search
      </Link>
    </Button>
  )
}
