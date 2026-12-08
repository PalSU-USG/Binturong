import React from 'react'

import { PlainPage } from '@/components/PlainPage'

/** Loading state while search results stream in; not a fake result skeleton. */
export default function AdvancedSearchLoading() {
  return (
    <PlainPage crumbs={[{ label: 'Advanced search' }]} title="Advanced search">
      <p role="status">Searching updates, issuances and reports.</p>
    </PlainPage>
  )
}
