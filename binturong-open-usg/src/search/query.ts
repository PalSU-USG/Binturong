import type { Payload, Where } from 'payload'

import { normalizeIdentifier } from './identifier'
import { searchRowFields } from './searchRow'
import {
  cleanQueryText,
  isRecent,
  type AdvancedSearchParams,
  type SearchOrder,
  type SearchType,
} from './params'
import {
  indexedCollections,
  isIndexedCollection,
  relationIn,
  searchCanonicalPath,
  searchTargets,
  type SearchCollection,
} from './searchTargets'

export const PAGE_SIZE = 12
const MAX_WORDS = 8
const MAX_PAGE = 10_000
/** Used to match no row; search ids are positive integers. */
const NO_MATCH_ID = 0
const TEXT_FIELDS = ['title', 'identifier', 'summary', 'meta.title', 'meta.description', 'slug']
const TITLE_ONLY_FIELDS = ['title']
const MIN_QUERY_LENGTH = 2

export type SearchHit = {
  label: string
  title: string
  href: string
  identifier: string | null
  summary: string | null
  publishedAt: string | null
  recent: boolean
}

export type SearchPage = {
  hits: SearchHit[]
  totalDocs: number
  totalPages: number
  page: number
}

const collectionsFor = (type: SearchType): SearchCollection[] =>
  indexedCollections.filter(
    (slug) => searchTargets[slug].live && (type === 'all' || searchTargets[slug].type === type),
  )

/**
 * Every word must match some field; a normalized document number also matches by substring.
 * `titleOnly` restricts matching to `title` (no fallback to summary/identifier/meta/slug)
 * and disables the normalized `identifierKey` match. Inputs are already wildcard-stripped
 * and are passed to the parameterized `like` operator; no raw SQL is built.
 */
function textWhere(q: string, titleOnly = false): Where {
  const fields = titleOnly ? TITLE_ONLY_FIELDS : TEXT_FIELDS
  const byWords: Where = {
    and: q
      .split(' ')
      .slice(0, MAX_WORDS)
      .map((word) => ({ or: fields.map((field) => ({ [field]: { like: word } })) })),
  }
  if (titleOnly) return byWords
  const key = normalizeIdentifier(q)
  return key.length >= MIN_QUERY_LENGTH ? { or: [byWords, { identifierKey: { like: key } }] } : byWords
}

/**
 * Public search. Runs under the caller's own (anonymous) access: the search collection's read
 * access limits rows to currently published sources. Throws on failure; never returns an
 * empty page to hide an error.
 */
async function summaryFallback(
  payload: Payload,
  relationTo: SearchCollection,
  source: unknown,
): Promise<string | null> {
  let doc = source
  if (typeof doc === 'string' || typeof doc === 'number') {
    try {
      doc = await payload.findByID({
        collection: relationTo,
        id: doc,
        depth: 0,
        draft: false,
        overrideAccess: false,
      })
    } catch {
      return null
    }
  }
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return null
  return searchRowFields(relationTo, doc).summary
}

export async function runSearch(
  payload: Payload,
  params: { q: string; type: SearchType; page: number },
  now: Date = new Date(),
): Promise<SearchPage> {
  const collections = collectionsFor(params.type)
  const q = cleanQueryText(params.q)
  if (collections.length === 0 || Array.from(q).length < MIN_QUERY_LENGTH)
    return { hits: [], totalDocs: 0, totalPages: 0, page: params.page }

  // A row without a slug has no canonical page, so it is neither listed nor counted.
  const where: Where = {
    and: [
      relationIn(collections),
      { slug: { exists: true } },
      { slug: { not_equals: '' } },
      textWhere(q),
    ],
  }
  const result = await payload.find({
    collection: 'search',
    overrideAccess: false,
    draft: false,
    depth: 0,
    limit: PAGE_SIZE,
    page: params.page,
    sort: ['-sortAt', '-id'],
    select: {
      title: true,
      slug: true,
      doc: true,
      identifier: true,
      summary: true,
      publishedAt: true,
    },
    where,
  })

  let { totalDocs, totalPages } = result
  if (result.docs.length === 0 && params.page > 1) {
    // Past the last page the adapter reports no totals; count so the page can link back.
    totalDocs = (await payload.count({ collection: 'search', overrideAccess: false, where }))
      .totalDocs
    totalPages = Math.ceil(totalDocs / PAGE_SIZE)
  }

  const hits: SearchHit[] = []
  for (const row of result.docs) {
    const relationTo = row.doc?.relationTo
    if (!isIndexedCollection(relationTo) || !row.slug) {
      payload.logger.error({ id: row.id }, 'Search row has no canonical target; reindex to repair')
      continue
    }
    hits.push({
      label: searchTargets[relationTo].label,
      title: row.title ?? '',
      href: searchCanonicalPath(relationTo, row.slug),
      identifier: row.identifier ?? null,
      summary: row.summary ?? (await summaryFallback(payload, relationTo, row.doc?.value)),
      publishedAt: row.publishedAt ?? null,
      recent: isRecent(row.publishedAt, now),
    })
  }
  return {
    hits,
    totalDocs,
    totalPages,
    page: result.page ?? params.page,
  }
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28
  return [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0
}

/** Strict ISO `YYYY-MM-DD`; returns the canonical string only for a real calendar date. */
function validIsoDate(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return value
}

/** Safe page: integer 1..MAX_PAGE; anything else falls back to 1. */
function safePage(value: number): number {
  return Number.isInteger(value) && value >= 1 && value <= MAX_PAGE ? value : 1
}

/** Case-insensitive, exact (not substring / LIKE) comparison form for a posted-by name. */
function nameKey(value: string): string {
  return value.trim().toLowerCase()
}

/**
 * IDs of currently published `posts` whose publicly shown authors (`populatedAuthors.name`,
 * the only privileged user projection) match any requested name. Case-insensitive, exact,
 * any-match. Reads `posts` under the caller's own access (`overrideAccess:false`, `draft:false`);
 * the `users` collection is never queried here, nothing is exposed, unknown names match nothing.
 */
async function matchingPostIds(payload: Payload, names: readonly string[]): Promise<(number | string)[]> {
  const wanted = names
    .flatMap((name) => name.split(','))
    .map(nameKey)
    .filter((name) => name.length > 0)
  if (wanted.length === 0) return []
  const { docs } = await payload.find({
    collection: 'posts',
    overrideAccess: false,
    draft: false,
    depth: 0,
    pagination: false,
    limit: 0,
    where: { _status: { equals: 'published' } },
  })
  const ids: (number | string)[] = []
  for (const doc of docs) {
    const authors =
      (doc as { populatedAuthors?: { name?: string | null }[] | null }).populatedAuthors ?? []
    const match = authors.some(
      (author) => typeof author?.name === 'string' && wanted.includes(nameKey(author.name)),
    )
    if (match) ids.push(doc.id)
  }
  return ids
}

/**
 * Relation clause. With `postedBy`, `posts` rows are restricted to matching author ids
 * (before pagination); issuances/reports are unaffected. An empty match matches no posts.
 */
function relationWithPostedBy(
  collections: readonly SearchCollection[],
  postedByActive: boolean,
  matchingIds: readonly (number | string)[],
): Where {
  if (!postedByActive) return relationIn(collections)
  const nonPosts = collections.filter((collection) => collection !== 'posts')
  const ors: Where[] = []
  if (nonPosts.length > 0) ors.push(relationIn(nonPosts))
  if (collections.includes('posts')) {
    ors.push({
      and: [
        { 'doc.relationTo': { equals: 'posts' } },
        matchingIds.length > 0
          ? { 'doc.value': { in: [...matchingIds] } }
          : { 'doc.value': { equals: NO_MATCH_ID } },
      ],
    })
  }
  if (ors.length === 0) return { id: { equals: NO_MATCH_ID } }
  return ors.length === 1 ? ors[0] : { or: ors }
}

/**
 * Advanced public search. Same access + matching + canonical + summaryFallback + totals as
 * `runSearch`, plus supported filters: `titleOnly`, `postedBy`, `newerThan`/`olderThan`
 * (inclusive `publishedAt` bounds; `publishedAt=null` excluded when a range is active;
 * invalid dates ignored; `newerThan > olderThan` -> no results) and `order`
 * (`relevance` `-sortAt,-id` | `date` `publishedAt` desc, `id` desc). `postedBy` restricts
 * `posts` before pagination. Throws on failure; never returns an empty page to hide an error.
 */
export async function runAdvancedSearch(
  payload: Payload,
  params: AdvancedSearchParams,
  now: Date = new Date(),
): Promise<SearchPage> {
  const collections = collectionsFor(params.type)
  const q = cleanQueryText(params.q ?? '')
  const page = safePage(params.page)
  const empty: SearchPage = { hits: [], totalDocs: 0, totalPages: 0, page }

  const newerDay = validIsoDate(params.newerThan)
  const olderDay = validIsoDate(params.olderThan)
  const rangeActive = newerDay !== null || olderDay !== null

  // An inverted range is not an error; it simply cannot match.
  if (newerDay && olderDay && newerDay > olderDay) return empty
  if (collections.length === 0 || Array.from(q).length < MIN_QUERY_LENGTH) return empty

  const postedBy = (params.postedBy ?? []).filter((name) => typeof name === 'string' && name.trim() !== '')
  const postedByActive = postedBy.length > 0
  // `postedBy` only affects `posts`; skip the extra `posts` query when `posts` is not in scope.
  const matchingIds =
    postedByActive && collections.includes('posts') ? await matchingPostIds(payload, postedBy) : []

  const and: Where[] = [
    relationWithPostedBy(collections, postedByActive, matchingIds),
    { slug: { exists: true } },
    { slug: { not_equals: '' } },
    textWhere(q, params.titleOnly === true),
  ]

  if (rangeActive) {
    // `publishedAt=null` rows are never inside a range.
    and.push({ publishedAt: { exists: true } })
    if (newerDay) and.push({ publishedAt: { greater_than_equal: `${newerDay}T00:00:00.000Z` } })
    if (olderDay) and.push({ publishedAt: { less_than_equal: `${olderDay}T00:00:00.000Z` } })
  }

  const where: Where = { and }
  const order: SearchOrder = params.order === 'date' ? 'date' : 'relevance'

  if (order === 'date') return dateOrderedSearch(payload, where, page, now)

  // relevance `-sortAt,-id`, database-paginated.
  const result = await payload.find({
    collection: 'search',
    overrideAccess: false,
    draft: false,
    depth: 0,
    limit: PAGE_SIZE,
    page,
    sort: ['-sortAt', '-id'],
    select: SEARCH_SELECT,
    where,
  })

  let { totalDocs, totalPages } = result
  if (result.docs.length === 0 && page > 1) {
    // Past the last page the adapter reports no totals; count so the page can link back.
    totalDocs = (await payload.count({ collection: 'search', overrideAccess: false, where })).totalDocs
    totalPages = Math.ceil(totalDocs / PAGE_SIZE)
  }

  return {
    hits: await buildHits(payload, result.docs, now),
    totalDocs,
    totalPages,
    page: result.page ?? page,
  }
}

const SEARCH_SELECT = {
  title: true,
  slug: true,
  doc: true,
  identifier: true,
  summary: true,
  publishedAt: true,
} as const

/** Row shape read for building hits; only allowlisted fields are used. */
type SearchRowSource = {
  id: number | string
  title?: string | null
  slug?: string | null
  identifier?: string | null
  summary?: string | null
  publishedAt?: string | null
  doc?: { relationTo?: unknown; value?: unknown } | null
}

/** Builds `SearchHit[]`, preserving `summaryFallback`, canonical slugs, published-only targets. */
async function buildHits(payload: Payload, rows: readonly SearchRowSource[], now: Date): Promise<SearchHit[]> {
  const hits: SearchHit[] = []
  for (const row of rows) {
    const relationTo = row.doc?.relationTo
    if (!isIndexedCollection(relationTo) || !row.slug) {
      payload.logger.error({ id: row.id }, 'Search row has no canonical target; reindex to repair')
      continue
    }
    hits.push({
      label: searchTargets[relationTo].label,
      title: row.title ?? '',
      href: searchCanonicalPath(relationTo, row.slug),
      identifier: row.identifier ?? null,
      summary: row.summary ?? (await summaryFallback(payload, relationTo, row.doc?.value)),
      publishedAt: row.publishedAt ?? null,
      recent: isRecent(row.publishedAt, now),
    })
  }
  return hits
}

function numericId(row: SearchRowSource): number {
  const n = Number(row.id)
  return Number.isFinite(n) ? n : 0
}

/** `publishedAt` desc + `id` desc; missing/invalid `publishedAt` sorts last. */
function compareByPublishedAtDescIdDesc(a: SearchRowSource, b: SearchRowSource): number {
  const rawA = a.publishedAt ?? null
  const rawB = b.publishedAt ?? null
  const timeA = rawA ? Date.parse(rawA) : NaN
  const timeB = rawB ? Date.parse(rawB) : NaN
  const hasA = Number.isFinite(timeA)
  const hasB = Number.isFinite(timeB)
  if (!hasA && !hasB) return numericId(b) - numericId(a)
  if (!hasA) return 1 // missing dates last
  if (!hasB) return -1
  if (timeA !== timeB) return timeB - timeA // publishedAt descending
  return numericId(b) - numericId(a) // id descending tie-break
}

/**
 * `order=date`: `publishedAt` desc, `id` desc, **missing `publishedAt` last**. The DB cannot
 * express NULLS LAST portably and raw SQL is disallowed, so ordering is applied in app code
 * over the full `where` set *before* slicing the page. `totalDocs`/`totalPages` come from
 * `payload.count` over the same `where` (equivalent to the DB totals); `PAGE_SIZE` pagination,
 * past-end, `summaryFallback`, canonical + published-only are preserved. `order=relevance`
 * is untouched.
 */
async function dateOrderedSearch(payload: Payload, where: Where, page: number, now: Date): Promise<SearchPage> {
  const { totalDocs } = await payload.count({ collection: 'search', overrideAccess: false, where })
  const totalPages = Math.ceil(totalDocs / PAGE_SIZE)

  const { docs } = await payload.find({
    collection: 'search',
    overrideAccess: false,
    draft: false,
    depth: 0,
    limit: 0,
    pagination: false,
    select: SEARCH_SELECT,
    where,
  })

  const sorted = [...docs].sort(compareByPublishedAtDescIdDesc)
  const start = (page - 1) * PAGE_SIZE
  const pageRows = sorted.slice(start, start + PAGE_SIZE)

  return {
    hits: await buildHits(payload, pageRows as SearchRowSource[], now),
    totalDocs,
    totalPages,
    page,
  }
}
