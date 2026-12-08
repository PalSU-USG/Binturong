import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const runSearch = vi.fn()
const runAdvancedSearch = vi.fn()
vi.mock('@/search/query', () => ({
  runSearch: (...args: unknown[]) => runSearch(...args),
  runAdvancedSearch: (...args: unknown[]) => runAdvancedSearch(...args),
}))
vi.mock('payload', async (importOriginal) => ({
  ...(await importOriginal<typeof import('payload')>()),
  getPayload: async () => ({}),
}))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) =>
    React.createElement('a', { href }, children),
}))
vi.mock('@/search/Component', () => ({
  Search: ({ q, children }: { q?: string | null; children?: React.ReactNode }) =>
    React.createElement('form', null, q ?? '', children),
}))

import Page from '@/app/(frontend)/search/page'
import { SearchResults } from '@/search/SearchResults'

const hit = {
  label: 'Update',
  title: '<b>Title</b>',
  href: '/posts/a-b',
  identifier: null,
  summary: 'Summary <script>x</script>',
  publishedAt: '2026-11-01T00:00:00.000Z',
  recent: true,
}
const render = (
  q: string,
  type: 'all' | 'updates',
  results: Parameters<typeof SearchResults>[0]['results'],
) => renderToStaticMarkup(React.createElement(SearchResults, { q, type, results }))

describe('search page states', () => {
  beforeEach(() => {
    runSearch.mockReset()
  })

  it('links_to_advanced_search_and_carries_over_query', async () => {
    const emptyHtml = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))
    expect(emptyHtml).toContain('Advanced search')
    expect(emptyHtml).toContain('href="/advanced-search"')

    runSearch.mockResolvedValue({ hits: [], totalDocs: 0, totalPages: 0, page: 1 })
    const carriedHtml = renderToStaticMarkup(
      await Page({ searchParams: Promise.resolve({ q: 'budget report', type: 'reports' }) }),
    )
    expect(carriedHtml).toContain('href="/advanced-search?q=budget+report&amp;type=reports"')
  })

  it('renders_the_prompt_without_running_a_query', async () => {
    for (const q of [undefined, '', 'a', ['x']]) {
      const html = renderToStaticMarkup(
        await Page({ searchParams: Promise.resolve(q === undefined ? {} : { q }) }),
      )
      expect(html).toContain('Enter at least two characters')
    }
    expect(runSearch).not.toHaveBeenCalled()
  })

  it('passes_normalized_parameters_to_the_query', async () => {
    runSearch.mockResolvedValue({ hits: [], totalDocs: 0, totalPages: 0, page: 1 })
    await Page({ searchParams: Promise.resolve({ q: [' ab  cd ', 'zz'], type: 'bad', page: '0' }) })
    expect(runSearch).toHaveBeenCalledWith({}, { q: 'ab cd', type: 'all', page: 1 })
  })

  it('propagates_a_failed_query_so_the_error_boundary_renders_instead_of_no_results', async () => {
    runSearch.mockImplementation(async () => {
      throw new Error('Synthetic outage')
    })
    const outcome = await Page({ searchParams: Promise.resolve({ q: 'abc' }) }).then(
      () => 'rendered',
      (error: Error) => error.message,
    )
    expect(outcome).toBe('Synthetic outage')
  })

  it('escapes_markup_and_encodes_pagination_links', () => {
    const html = render('a&b <i>', 'updates', {
      hits: [hit],
      totalDocs: 30,
      totalPages: 3,
      page: 2,
    })
    expect(html).not.toContain('<b>Title</b>')
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;b&gt;Title&lt;/b&gt;')
    expect(html).toContain('href="/search?q=a%26b+%3Ci%3E&amp;type=updates"')
    expect(html).toContain('href="/search?q=a%26b+%3Ci%3E&amp;type=updates&amp;page=3"')
    expect(html).toContain('Recent')
  })

  it('offers_page_one_when_past_the_end_and_names_the_query_when_empty', () => {
    const past = render('abc', 'all', { hits: [], totalDocs: 5, totalPages: 1, page: 9 })
    expect(past).toContain('href="/search?q=abc"')
    const none = render('abc', 'all', { hits: [], totalDocs: 0, totalPages: 0, page: 1 })
    expect(none).toContain('No results for')
    expect(none).toContain('href="/archives"')
  })
})

// ---- Task 3: /advanced-search ----
import AdvancedSearchPage from '@/app/(frontend)/advanced-search/page'
import { AdvancedSearchForm } from '@/search/AdvancedSearchForm'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const emptyPage = { hits: [], totalDocs: 0, totalPages: 0, page: 1 }

const renderAdvanced = async (searchParams: Record<string, string | string[] | undefined>) =>
  renderToStaticMarkup(
    await AdvancedSearchPage({ searchParams: Promise.resolve(searchParams) }),
  )

const advancedSource = readFileSync(
  path.resolve(__dirname, '../../src/search/AdvancedSearchForm.tsx'),
  'utf8',
)

describe('advanced search page', () => {
  beforeEach(() => {
    runAdvancedSearch.mockReset()
    runAdvancedSearch.mockResolvedValue(emptyPage)
  })

  it('renders a separate /advanced-search page with a native no-JS GET form', async () => {
    const html = await renderAdvanced({})
    expect(html).toContain('<form')
    expect(html).toMatch(/method="get"/i)
    expect(html).toMatch(/action="\/advanced-search"/)
    expect(html).toContain('role="search"')
    expect(html).toMatch(/<button[^>]*type="submit"/)
    expect(html).not.toContain('onsubmit')
    expect(html).not.toContain('onclick')
    expect(html).not.toContain('dangerouslySetInnerHTML')
  })

  it('renders accessible labels and named controls for every supported field', async () => {
    const html = await renderAdvanced({})
    for (const name of ['q', 'type', 'titleOnly', 'postedBy', 'newerThan', 'olderThan', 'order'])
      expect(html, `name=${name}`).toContain(`name="${name}"`)
    expect(html).toContain('<label')
    expect(html).toContain('<fieldset')
    expect(html).toContain('<legend')
    // page is never rendered in the form
    expect(html).not.toContain('name="page"')
    expect(html).toContain('aria-label="Search results"')
  })

  it('keeps current values and checked/selected state from the URL', async () => {
    const html = await renderAdvanced({
      q: 'freedom of information',
      type: 'issuances',
      titleOnly: '1',
      postedBy: 'Alice, Bob',
      newerThan: '2026-01-01',
      olderThan: '2026-12-31',
      order: 'date',
      page: '3',
    })
    expect(html).toContain('value="freedom of information"')
    expect(html).toMatch(/<option value="issuances"[^>]*selected/)
    expect(html).toContain('checked') // titleOnly + order=date
    expect(html).toContain('value="Alice, Bob"')
    expect(html).toContain('value="2026-01-01"')
    expect(html).toContain('value="2026-12-31"')
    expect(html).toMatch(/<input[^>]*type="radio"[^>]*name="order"[^>]*checked[^>]*value="date"/)
    expect(html).not.toContain('name="page"')
  })

  it('offers only supported content types and no XenForo-only tabs or data', async () => {
    const html = await renderAdvanced({})
    const options = [...html.matchAll(/<option value="([^"]+)"/g)].map((m) => m[1])
    expect(options).toEqual(['all', 'updates', 'issuances', 'reports'])
    const orderValues = [...html.matchAll(/name="order"[^>]*value="([^"]+)"/g)].map((m) => m[1])
    expect(orderValues).toEqual(['relevance', 'date'])
    for (const forbidden of [
      'XenForo',
      'media',
      'album',
      'profile post',
      'direct message',
      'tags',
      'match-any',
      'match-phrase',
      'boolean',
      'member search',
    ])
      expect(html.toLowerCase(), `forbidden: ${forbidden}`).not.toContain(forbidden.toLowerCase())
  })

  it('preserves current values without rendering page, and resets page on a fresh filter submit', () => {
    const html = renderToStaticMarkup(
      React.createElement(AdvancedSearchForm, {
        values: {
          q: 'x',
          type: 'updates',
          titleOnly: true,
          postedBy: ['Alice'],
          newerThan: '2026-01-01',
          olderThan: null,
          order: 'date',
          page: 7,
        },
      }),
    )
    expect(html).not.toContain('name="page"')
    expect(html).not.toMatch(/value="7"/)
  })

  it('renders the q=null prompt without running a query', async () => {
    for (const q of [undefined, '', 'a', ['x']]) {
      const html = await renderAdvanced(q === undefined ? {} : { q })
      expect(html).toContain('Enter at least two characters to search.')
    }
    expect(runAdvancedSearch).not.toHaveBeenCalled()
  })

  it('passes normalized advanced params to runAdvancedSearch', async () => {
    await renderAdvanced({
      q: [' ab  cd ', 'zz'],
      type: 'bad',
      titleOnly: '1',
      postedBy: 'Alice, Bob,,',
      newerThan: '2026-01-01',
      olderThan: 'not-a-date',
      order: 'date',
      page: '0',
      unknown: 'x',
    })
    expect(runAdvancedSearch).toHaveBeenCalledOnce()
    const [, params] = runAdvancedSearch.mock.calls[0]
    expect(params).toEqual({
      q: 'ab cd',
      type: 'all',
      titleOnly: true,
      postedBy: ['Alice', 'Bob'],
      newerThan: '2026-01-01',
      olderThan: null,
      order: 'date',
      page: 1,
    })
  })

  it('keeps errors separate from empty results', async () => {
    // a thrown query surfaces, it does not render no-results
    runAdvancedSearch.mockImplementation(async () => {
      throw new Error('Synthetic outage')
    })
    const outcome = await AdvancedSearchPage({ searchParams: Promise.resolve({ q: 'abc' }) }).then(
      () => 'rendered',
      (error: Error) => error.message,
    )
    expect(outcome).toBe('Synthetic outage')

    // empty results render an empty state, not an error
    runAdvancedSearch.mockReset()
    runAdvancedSearch.mockResolvedValue(emptyPage)
    const empty = await renderAdvanced({ q: 'abc' })
    expect(empty).toContain('No results for')
    expect(empty).not.toContain('Synthetic outage')
    expect(empty).not.toContain('unavailable')
  })

  it('has no active color-only state', async () => {
    const html = await renderAdvanced({ order: 'date', titleOnly: '1', type: 'updates' })
    // active states use native attributes, not color alone
    expect(html).toMatch(/<input[^>]*name="titleOnly"[^>]*checked/)
    expect(html).toMatch(/<input[^>]*name="order"[^>]*checked[^>]*value="date"/)
    expect(html).toMatch(/<option value="updates"[^>]*selected/)
    // no raw color or color-only active classes in the form source
    expect(advancedSource).not.toMatch(/data-\[state=[^\]]+\]:(?:bg|text|border)-/)
    expect(advancedSource).not.toMatch(/aria-\[[^\]]+\]:(?:bg|text|border)-/)
    expect(advancedSource).not.toMatch(/checked:(?:bg|text|border)-/)
  })

  it('uses no dangerouslySetInnerHTML and no raw colors or removed focus outlines', () => {
    expect(advancedSource).not.toContain('dangerouslySetInnerHTML')
    expect(advancedSource).not.toMatch(/outline-none|outline:\s*none|outline-0/)
    expect(advancedSource).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(advancedSource).not.toMatch(/\b(?:bg|text|border)-(?:black|white|red|green|blue|yellow|gray|slate|zinc|neutral)\b/)
    expect(advancedSource).not.toMatch(/—/) // no em dash in copy
  })

  it('carries_query_back_to_search_breadcrumb_offers_clear_filters_and_flags_inverted_dates', async () => {
    const html = await renderAdvanced({
      q: 'budget',
      type: 'reports',
      newerThan: '2026-12-10',
      olderThan: '2026-12-01',
    })
    expect(html).toContain('href="/search?q=budget&amp;type=reports"')
    expect(html).toContain('Clear filters')
    expect(html).toContain('href="/advanced-search?q=budget"')
    expect(html).toContain('role="alert"')
    expect(html).toContain('Choose an end date on or after the start date.')
    expect(html).toContain('aria-invalid="true"')
    expect(runAdvancedSearch).not.toHaveBeenCalled()
  })
})

describe('SearchResults basePath + pageParams', () => {
  const results = { hits: [hit], totalDocs: 30, totalPages: 3, page: 2 }

  it('defaults basePath to /search and leaves /search unchanged', () => {
    const html = renderToStaticMarkup(
      React.createElement(SearchResults, { q: 'a&b <i>', type: 'updates', results }),
    )
    expect(html).toContain('href="/search?q=a%26b+%3Ci%3E&amp;type=updates"')
    expect(html).toContain('href="/search?q=a%26b+%3Ci%3E&amp;type=updates&amp;page=3"')
    expect(html).not.toContain('/advanced-search')
  })

  it('uses basePath and preserves advanced filters + order, resetting/setting page', () => {
    const html = renderToStaticMarkup(
      React.createElement(SearchResults, {
        q: 'freedom',
        type: 'issuances',
        results,
        basePath: '/advanced-search',
        pageParams: {
          titleOnly: '1',
          postedBy: 'Alice, Bob',
          newerThan: '2026-01-01',
          olderThan: '2026-12-31',
          order: 'date',
        },
      }),
    )
    const preserved =
      'titleOnly=1&amp;postedBy=Alice%2C+Bob&amp;newerThan=2026-01-01&amp;olderThan=2026-12-31&amp;order=date'
    expect(html).toContain(`href="/advanced-search?q=freedom&amp;type=issuances&amp;${preserved}"`) // prev resets page
    expect(html).toContain(`href="/advanced-search?q=freedom&amp;type=issuances&amp;${preserved}&amp;page=3"`) // next sets page
    expect(html).not.toContain('/search?q=freedom')
  })
})
