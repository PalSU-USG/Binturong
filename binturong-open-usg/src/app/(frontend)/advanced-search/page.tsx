import type { Metadata } from 'next/types'

import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'
import { PlainPage } from '@/components/PlainPage'
import { AdvancedSearchForm } from '@/search/AdvancedSearchForm'
import { SearchResults } from '@/search/SearchResults'
import { ADVANCED_SEARCH_PATH, parseAdvancedSearchParams } from '@/search/params'
import { runAdvancedSearch } from '@/search/query'

type Args = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function Page({ searchParams: searchParamsPromise }: Args) {
  const params = parseAdvancedSearchParams(await searchParamsPromise)
  const { q, type, titleOnly, postedBy, newerThan, olderThan, order } = params

  // A failed query propagates to the error boundary; it is never rendered as "no results".
  const results =
    q === null
      ? null
      : await runAdvancedSearch(await getPayload({ config: configPromise }), params)

  return (
    <PlainPage
      crumbs={[{ label: 'Advanced search' }]}
      intro="Search updates, issuances and reports with filters."
      title="Advanced search"
    >
      <div className="mb-8 max-w-[var(--measure)]">
        <AdvancedSearchForm values={params} />
      </div>

      <section aria-label="Search results">
        {q === null || results === null ? (
          <p role="status">Enter at least two characters to search.</p>
        ) : (
          <SearchResults
            q={q}
            type={type}
            results={results}
            basePath={ADVANCED_SEARCH_PATH}
            pageParams={{
              q,
              type,
              titleOnly: titleOnly ? '1' : undefined,
              postedBy: postedBy.join(','),
              newerThan,
              olderThan,
              order,
            }}
          />
        )}
      </section>
    </PlainPage>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: 'Advanced search | Binturong',
  }
}
