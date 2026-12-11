export type SearchType = 'all' | 'updates' | 'issuances' | 'reports'
export type SearchParams = { q: string | null; type: SearchType; page: number }
export type SearchOrder = 'relevance' | 'date'

/** Advanced-search params: base public-search params plus supported filters. */
export interface AdvancedSearchParams extends SearchParams {
  titleOnly: boolean
  postedBy: string[]
  newerThan: string | null
  olderThan: string | null
  order: SearchOrder
}

export type RawValue = string | string[] | undefined

/** Raw shape accepted by `parseAdvancedSearchParams`; unknown keys are ignored. */
export interface AdvancedSearchRawParams {
  q?: RawValue
  type?: RawValue
  page?: RawValue
  titleOnly?: RawValue
  postedBy?: RawValue
  newerThan?: RawValue
  olderThan?: RawValue
  order?: RawValue
  [key: string]: unknown
}

export const ADVANCED_SEARCH_PATH = '/advanced-search'

const TYPES: readonly SearchType[] = ['all', 'updates', 'issuances', 'reports']
const MAX_QUERY_LENGTH = 100
const MIN_QUERY_LENGTH = 2
const MAX_PAGE = 10_000

/** Maximum comma-separated posted-by names kept. */
export const MAX_POSTED_BY_NAMES = 10
/** Maximum code points kept per posted-by name. */
export const MAX_POSTED_BY_NAME_LENGTH = MAX_QUERY_LENGTH

const SAFE_TITLE_ONLY_VALUES: readonly string[] = ['1', 'true', 'on']
const ORDERS: readonly SearchOrder[] = ['relevance', 'date']

const first = (value: RawValue): string | undefined => {
  const candidate = Array.isArray(value) ? value[0] : value
  return typeof candidate === 'string' ? candidate : undefined
}

/** Normalizes user text for matching: NFC, no LIKE wildcards or control characters, bounded. */
export function cleanQueryText(raw: string): string {
  const text = raw
    .normalize('NFC')
    .replace(/[%_\\\\]/g, '')
    .replace(/[\p{Cc}\s]+/gu, ' ')
    .trim()
  return Array.from(text).slice(0, MAX_QUERY_LENGTH).join('').trim()
}

/** Applies the public-search URL rules; never throws. A null `q` means "show the prompt". */
export function parseSearchParams(raw: {
  q?: RawValue
  type?: RawValue
  page?: RawValue
}): SearchParams {
  const source = raw ?? { q: undefined, type: undefined, page: undefined }
  const q = cleanQueryText(first(source.q) ?? '')

  const type = TYPES.find((candidate) => candidate === first(source.type)) ?? 'all'

  const pageText = first(source.page)
  const page = pageText !== undefined && /^[1-9]\d{0,8}$/.test(pageText) ? Number(pageText) : 1

  return {
    q: Array.from(q).length >= MIN_QUERY_LENGTH ? q : null,
    type,
    page: page <= MAX_PAGE ? page : 1,
  }
}

/** Query params for the q/type pair carried between quick and advanced search; empty q and `type: 'all'` are omitted. */
export function buildSearchQueryParams({
  q,
  type,
}: {
  q?: string | null
  type: SearchType
}): URLSearchParams {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (type !== 'all') params.set('type', type)
  return params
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
function validIsoDate(value: string | undefined): string | null {
  if (!value) return null
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null
  return value
}

/** One posted-by name: NFC, no control characters, collapsed whitespace, trimmed, bounded. */
function cleanPostedByName(rawName: string): string {
  const text = rawName
    .normalize('NFC')
    .replace(/\p{Cc}+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  return Array.from(text).slice(0, MAX_POSTED_BY_NAME_LENGTH).join('').trim()
}

/** Parses `postedBy`: comma-separated names; empty/junk entries ignored; bounded. */
function parsePostedBy(value: string | undefined): string[] {
  if (!value) return []
  const names: string[] = []
  for (const part of value.split(',')) {
    if (names.length >= MAX_POSTED_BY_NAMES) break
    const name = cleanPostedByName(part)
    if (name === '') continue // unknown or empty entries are ignored
    names.push(name)
  }
  return names
}

/**
 * Advanced public search params; reuses `parseSearchParams`, `cleanQueryText`, safe `page`,
 * `type`, and never throws. Unknown, invalid or repeated-extra values fall back safely.
 * Repeated params use the first value. An invalid date range is preserved, not corrected:
 * range policy (no results) belongs to querying. Page reset on filter changes is UI policy.
 */
export function parseAdvancedSearchParams(
  raw?: AdvancedSearchRawParams | null,
): AdvancedSearchParams {
  const fallback: AdvancedSearchParams = {
    q: null,
    type: 'all',
    page: 1,
    titleOnly: false,
    postedBy: [],
    newerThan: null,
    olderThan: null,
    order: 'relevance',
  }
  try {
    const source: AdvancedSearchRawParams =
      raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
    const base = parseSearchParams(source)

    return {
      ...base,
      titleOnly: SAFE_TITLE_ONLY_VALUES.includes(first(source.titleOnly) ?? ''),
      postedBy: parsePostedBy(first(source.postedBy)),
      newerThan: validIsoDate(first(source.newerThan)),
      olderThan: validIsoDate(first(source.olderThan)),
      order: ORDERS.find((candidate) => candidate === first(source.order)) ?? 'relevance',
    }
  } catch {
    return fallback
  }
}

/** True when `publishedAt` is within `days` before `now`. Pure; the flag is never stored. */
export function isRecent(
  publishedAt: string | Date | null | undefined,
  now: Date,
  days = 30,
): boolean {
  if (!publishedAt) return false
  const age = now.getTime() - new Date(publishedAt).getTime()
  return Number.isFinite(age) && age >= 0 && age <= days * 86_400_000
}
