import Link from 'next/link'
import React from 'react'

import { Pager } from '@/components/Pager'
import type { SearchType } from './params'
import type { SearchPage } from './query'

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

/** Params preserved across pager links. `page` is set/reset separately; `q`/`type` are explicit. */
const PAGER_PRESERVED_KEYS = [
  'q',
  'type',
  'titleOnly',
  'postedBy',
  'newerThan',
  'olderThan',
  'order',
] as const

type PageParamValue = string | number | boolean | null | undefined
/** Values appended to pager hrefs; unknown keys are ignored; empty values are dropped. */
export type PageParams = Partial<
  Record<(typeof PAGER_PRESERVED_KEYS)[number], PageParamValue | readonly string[]>
>

const DEFAULT_BASE_PATH = '/search'

function paramText(value: PageParamValue | readonly string[] | undefined): string | undefined {
  if (value === undefined || value === null || value === false) return undefined
  if (Array.isArray(value)) {
    const joined = value.filter((part) => typeof part === 'string' && part.trim() !== '').join(',')
    return joined === '' ? undefined : joined
  }
  const text = value === true ? '1' : String(value)
  return text === '' ? undefined : text
}

export function pageHref(
  q: string,
  type: SearchType,
  page: number,
  basePath: string = DEFAULT_BASE_PATH,
  pageParams?: PageParams,
): string {
  const params = new URLSearchParams()

  const preservedQ = paramText(pageParams?.q) ?? q
  params.set('q', preservedQ)

  const preservedType = (paramText(pageParams?.type) as SearchType | undefined) ?? type
  if (preservedType !== 'all') params.set('type', preservedType)

  if (pageParams) {
    for (const key of PAGER_PRESERVED_KEYS) {
      if (key === 'q' || key === 'type') continue
      const value = paramText(pageParams[key])
      if (value !== undefined) params.set(key, value)
    }
  }

  // `page` is never carried over from filters; reset (1) removes it, set (n > 1) applies it.
  if (page > 1) params.set('page', String(page))

  return `${basePath}?${params.toString()}`
}

const linkClass = 'text-link underline underline-offset-4'

export const SearchResults: React.FC<{
  q: string
  type: SearchType
  results: SearchPage
  /** Pager + back-to-page-1 link base; `/search` unchanged by default. */
  basePath?: string
  /** Extra params preserved on pager links (q,type,titleOnly,postedBy,newerThan,olderThan,order). */
  pageParams?: PageParams
}> = ({ q, type, results, basePath = DEFAULT_BASE_PATH, pageParams }) => {
  const { hits, totalDocs, totalPages, page } = results

  if (hits.length === 0) {
    const pastEnd = totalDocs > 0 && page > totalPages
    return (
      <div role="status">
        {pastEnd ? (
          <p>
            That page has no results.{' '}
            <Link className={linkClass} href={pageHref(q, type, 1, basePath, pageParams)}>
              Back to page 1
            </Link>
          </p>
        ) : (
          <>
            <p>No results for “{q}”.</p>
            <p>
              Try fewer words, or browse{' '}
              <Link className={linkClass} href="/posts">
                latest updates
              </Link>{' '}
              or{' '}
              <Link className={linkClass} href="/archives">
                official records
              </Link>
              .
            </p>
          </>
        )}
      </div>
    )
  }

  return (
    <div>
      <p className="mb-6" role="status">
        {totalDocs} {totalDocs === 1 ? 'result' : 'results'} for “{q}”
      </p>
      <ol className="site-destinations">
        {hits.map((hit) => (
          <li className="py-4" key={hit.href}>
            <p className="m-0 text-[length:var(--text-meta)] text-muted-foreground">
              {hit.label}
              {hit.identifier ? ` · ${hit.identifier}` : ''}
              {hit.publishedAt ? ` · ${date.format(new Date(hit.publishedAt))}` : ''}
              {hit.recent ? ' · Recent' : ''}
            </p>
            <h2 className="m-0 font-heading text-[length:var(--text-record-title)] font-semibold leading-snug">
              <Link
                className={`${linkClass} inline-flex min-h-[var(--target-hit)] items-center py-1 [overflow-wrap:anywhere]`}
                href={hit.href}
              >
                {hit.title}
              </Link>
            </h2>
            {hit.summary && <p className="mt-1 mb-0">{hit.summary}</p>}
          </li>
        ))}
      </ol>
      {totalPages > 1 && (
        <Pager
          label="Search pages"
          next={
            page < totalPages
              ? { href: pageHref(q, type, page + 1, basePath, pageParams), text: 'Next' }
              : undefined
          }
          page={page}
          prev={
            page > 1
              ? { href: pageHref(q, type, page - 1, basePath, pageParams), text: 'Previous' }
              : undefined
          }
          totalPages={totalPages}
        />
      )}
    </div>
  )
}
