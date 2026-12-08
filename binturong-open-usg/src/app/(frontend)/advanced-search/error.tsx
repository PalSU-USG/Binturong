'use client'

import React from 'react'

import { Button } from '@/components/ui/button'
import { PlainPage } from '@/components/PlainPage'

/**
 * Search-unavailable error boundary. Separate from the empty / no-results state: a failed query
 * is never rendered as "no results". Retry re-runs the page.
 */
export default function AdvancedSearchError({ reset }: { error: Error; reset: () => void }) {
  return (
    <PlainPage
      crumbs={[{ label: 'Advanced search', href: '/advanced-search' }, { label: 'Error' }]}
      role="alert"
      title="Advanced search is unavailable"
    >
      <p className="mb-6">The search could not be completed. Try again in a moment.</p>
      <Button type="button" className="motion-reduce:transition-none" onClick={reset}>
        Try again
      </Button>
    </PlainPage>
  )
}
