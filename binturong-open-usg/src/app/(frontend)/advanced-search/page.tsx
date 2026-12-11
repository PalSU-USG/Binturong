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

  const hasInvertedDates = Boolean(newerThan && olderThan && newerThan > olderThan)

  // A failed query propagates to the error boundary; it is never rendered as "no results".
  const results =
    q === null || hasInvertedDates
      ? null
      : await runAdvancedSearch(await getPayload({ config: configPromise }), params)

  const backParams = new URLSearchParams()
  if (q) backParams.set('q', q)
  if (type !== 'all') backParams.set('type', type)
  const backToSearchHref = backParams.toString() ? `/search?${backParams.toString()}` : '/search'

  return (
    <PlainPage
      crumbs={[{ label: 'Search', href: backToSearchHref }, { label: 'Advanced search' }]}
      intro="Search updates, issuances and reports with filters."
      title="Advanced search"
    >
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
        <div className="min-w-0">
          <AdvancedSearchForm
            values={params}
            dateRangeError={
              hasInvertedDates ? 'Choose an end date on or after the start date.' : undefined
            }
          />
        </div>

        <section aria-label="Search results" className="min-w-0">
          <h2 className="mb-4 font-heading text-xl font-semibold text-foreground">
            Search results
          </h2>
          {hasInvertedDates ? (
            <p role="status">The date range needs correction.</p>
          ) : q === null || results === null ? (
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
      </div>
    </PlainPage>
  )
}

export function generateMetadata(): Metadata {
  return {
    title: 'Advanced search | Binturong',
  }
}
