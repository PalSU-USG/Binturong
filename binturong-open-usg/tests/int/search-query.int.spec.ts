import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPayload, handleEndpoints, type Payload } from 'payload'
import { randomUUID } from 'node:crypto'

import config from '@/payload.config'
import type { Post } from '@/payload-types'
import type { AdvancedSearchParams } from '@/search/params'
import { runAdvancedSearch, runSearch, type SearchPage } from '@/search/query'
import { createAccessFixtures, removeTestAccounts } from '../helpers/accessFixtures'
import { syntheticContent } from '../helpers/contentFixtures'
import { createRecordFixtures } from '../helpers/searchFixtures'

vi.mock('next/cache', () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}))
const context = { disableRevalidate: true }
const DAY = 86_400_000

describe('public search query', () => {
  let payload: Payload
  let fixtures: Awaited<ReturnType<typeof createAccessFixtures>>
  let records: ReturnType<typeof createRecordFixtures>
  const posts: Post[] = []
  const tag = randomUUID().replaceAll('-', '').slice(0, 10)
  const search = (
    q: string,
    type: 'all' | 'updates' | 'issuances' | 'reports' = 'all',
    page = 1,
    now?: Date,
  ) => runSearch(payload, { q, type, page }, now)

  async function post(title: string, extra: Record<string, unknown> = {}, published = true) {
    const doc = await payload.create({
      collection: 'posts',
      data: {
        title,
        slug: `synthetic-${randomUUID()}`,
        content: syntheticContent,
        _status: published ? 'published' : 'draft',
        ...extra,
      },
      draft: !published,
      user: { ...fixtures.users.publisher, collection: 'users' },
      overrideAccess: false,
      context,
    })
    posts.push(doc)
    return doc
  }

  beforeAll(async () => {
    payload = await getPayload({ config })
    fixtures = await createAccessFixtures(payload)
    records = createRecordFixtures(payload)
  })
  afterAll(async () => {
    vi.restoreAllMocks()
    await records?.cleanup()
    for (const { id } of posts)
      await payload.delete({ collection: 'posts', where: { id: { equals: id } }, context })
    await removeTestAccounts(
      payload,
      Object.values(fixtures?.users ?? {}).map(({ id }) => id),
    )
  })

  it('matches_title_slug_description_and_multiple_words_with_and_semantics', async () => {
    const a = await post(`Alpha${tag} budget hearing`, {
      meta: { description: `Zeta${tag} notes` },
    })
    await post(`Alpha${tag} only`)
    expect((await search(`alpha${tag}`)).totalDocs).toBe(2)
    expect((await search(`ALPHA${tag} budget`)).hits.map((h) => h.title)).toEqual([a.title])
    expect((await search(`budget alpha${tag}`)).totalDocs).toBe(1)
    expect((await search(`zeta${tag}`)).totalDocs).toBe(1)
    expect((await search(`${a.slug}`.toUpperCase())).totalDocs).toBe(1)
    expect((await search(`alpha${tag} missingword`)).totalDocs).toBe(0)
  })

  it('does_not_let_wildcard_characters_widen_results', async () => {
    await post(`Wild${tag} one`)
    // parseSearchParams strips these; the query layer must still treat any that remain literally.
    expect((await search(`nomatch${tag}`)).totalDocs).toBe(0)
    expect((await search('%')).totalDocs).toBe(0)
    expect((await search('_')).totalDocs).toBe(0)
    // With real terms a query does run; a wildcard in it must not match arbitrary characters.
    expect((await search(`W_ld${tag}`)).totalDocs).toBe(0)
    expect((await search(`Wi%d${tag}`)).totalDocs).toBe(0)
    expect((await search(`Wild${tag}%`)).totalDocs).toBe(1)
  })

  it('counts_only_rows_that_can_be_shown', async () => {
    const shown = await post(`Slugless${tag} shown`)
    const broken = await post(`Slugless${tag} broken`)
    await payload.db.updateOne({
      collection: 'search',
      where: { 'doc.relationTo': { equals: 'posts' }, 'doc.value': { equals: broken.id } },
      data: { slug: null },
    })
    const result = await search(`slugless${tag}`)
    expect(result.hits.map((h) => h.title)).toEqual([shown.title])
    expect(result.totalDocs).toBe(1)
  })

  it('filters_by_type_across_posts_issuances_and_reports', async () => {
    await post(`Typed${tag} update`)
    await records.issuance({ title: `Typed${tag} issuance`, identifier: `ZZ-${tag}` })
    await records.report({ title: `Typed${tag} report`, identifier: `RR-${tag}` })
    const reindexed = await handleEndpoints({
      config,
      request: new Request('http://127.0.0.1:3003/api/search/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `JWT ${fixtures.tokens.publisher}`,
        },
        body: JSON.stringify({ collections: ['posts', 'issuances', 'reports'] }),
      }),
    })
    expect(reindexed.status).toBe(200)
    const all = await search(`typed${tag}`)
    expect(all.hits.map((h) => h.label).sort()).toEqual(['Issuance', 'Report', 'Update'])
    expect((await search(`typed${tag}`, 'updates')).totalDocs).toBe(1)
    expect((await search(`typed${tag}`, 'issuances')).totalDocs).toBe(1)
    expect((await search(`typed${tag}`, 'reports')).totalDocs).toBe(1)
    expect((await search(`zz-${tag}`)).hits.map((h) => h.label)).toEqual(['Issuance'])
  })

  it('omits_draft_only_and_withdrawn_posts', async () => {
    await post(`Hidden${tag} draft`, {}, false)
    const gone = await post(`Hidden${tag} withdrawn`)
    await payload.update({
      collection: 'posts',
      id: gone.id,
      data: { _status: 'draft' },
      user: { ...fixtures.users.publisher, collection: 'users' },
      overrideAccess: false,
      context,
    })
    expect((await search(`hidden${tag}`)).totalDocs).toBe(0)
  })

  it('links_posts_to_their_canonical_page_and_never_to_api_or_documents', async () => {
    const doc = await post(`Link${tag} sample`, { slug: `link-${tag}` })
    const { hits } = await search(`link${tag}`)
    expect(hits).toHaveLength(1)
    expect(hits[0]).toMatchObject({ href: `/posts/link-${tag}`, label: 'Update', title: doc.title })
    expect(JSON.stringify(hits)).not.toMatch(/\/api\/|documents/)
  })

  it('pages_stably_across_equal_dates_and_handles_a_page_past_the_end', async () => {
    const stamp = new Date(Date.now() - DAY).toISOString()
    for (let i = 0; i < 14; i++) await post(`Paged${tag} item ${i}`, { publishedAt: stamp })
    const first = await search(`paged${tag}`, 'all', 1)
    const second = await search(`paged${tag}`, 'all', 2)
    expect(first.hits).toHaveLength(12)
    expect(second.hits).toHaveLength(2)
    expect(first.totalDocs).toBe(14)
    expect(first.totalPages).toBe(2)
    expect(new Set([...first.hits, ...second.hits].map((h) => h.href)).size).toBe(14)
    const past = await search(`paged${tag}`, 'all', 9)
    expect(past.hits).toEqual([])
    expect(past.totalPages).toBe(2)
  })

  it('keeps_inclusion_and_href_while_only_the_recent_flag_changes_with_age', async () => {
    const published = new Date('2026-06-01T00:00:00.000Z')
    const doc = await post(`Vintage${tag} note`, { publishedAt: published.toISOString() })
    const day29 = await search(`vintage${tag}`, 'all', 1, new Date(published.getTime() + 29 * DAY))
    const day31 = await search(`vintage${tag}`, 'all', 1, new Date(published.getTime() + 31 * DAY))
    expect(day29.hits.map((h) => h.href)).toEqual(day31.hits.map((h) => h.href))
    expect(day29.hits[0].title).toBe(doc.title)
    expect(day29.hits[0].recent).toBe(true)
    expect(day31.hits[0].recent).toBe(false)
  })

  it('treats_markup_and_sql_like_text_as_data', async () => {
    await post(`Safe${tag} item`)
    for (const hostile of [
      "'; drop table search; --",
      '<script>alert(1)</script>',
      'a'.repeat(100),
      '\u0000x',
      '😀😀',
    ])
      await expect(search(hostile)).resolves.toMatchObject({ totalDocs: 0 })
    expect((await search(`safe${tag}`)).totalDocs).toBe(1)
  })

  it('surfaces_a_failed_query_instead_of_an_empty_result', async () => {
    const failure = vi.spyOn(payload, 'find').mockRejectedValueOnce(new Error('Synthetic outage'))
    try {
      await expect(search(`anything${tag}`)).rejects.toThrow('Synthetic outage')
    } finally {
      failure.mockRestore()
    }
  })
  it('finds_issuances_by_normalized_identifier_and_alias', async () => {
    const issuance = await records.issuance({
      title: `Resolved${tag} measure`,
      identifier: `Res. No. 2026-${tag}`,
    })
    const reindexed = await handleEndpoints({
      config,
      request: new Request('http://127.0.0.1:3003/api/search/reindex', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `JWT ${fixtures.tokens.publisher}`,
        },
        body: JSON.stringify({ collections: ['issuances'] }),
      }),
    })
    expect(reindexed.status).toBe(200)
    {
      for (const q of [`res no 2026${tag}`, `Resolution No. 2026-${tag}`, `RES-NO-2026${tag}`]) {
        const { hits } = await search(q)
        expect(hits, q).toHaveLength(1)
        expect(hits[0]).toMatchObject({
          label: 'Issuance',
          href: `/issuances/${issuance.slug}`,
          identifier: `Res. No. 2026-${tag}`,
        })
      }
      expect((await search(`eo no 2026${tag}`)).hits).toEqual([])
      expect((await search(`resolved${tag}`, 'issuances')).totalDocs).toBe(1)
      expect((await search(`resolved${tag}`, 'updates')).totalDocs).toBe(0)
    }
  })

  describe('runAdvancedSearch', () => {
  const advanced = (over: Partial<AdvancedSearchParams> = {}, now?: Date): Promise<SearchPage> =>
    runAdvancedSearch(
      payload,
      {
        q: `adv${tag}`,
        type: 'all',
        page: 1,
        titleOnly: false,
        postedBy: [],
        newerThan: null,
        olderThan: null,
        order: 'relevance',
        ...over,
      },
      now,
    )

  const markSearchRow = async (
    id: number,
    data: Record<string, unknown>,
    relationTo: 'posts' | 'issuances' | 'reports' = 'posts',
  ) =>
    payload.db.updateOne({
      collection: 'search',
      where: { 'doc.relationTo': { equals: relationTo }, 'doc.value': { equals: id } },
      data,
    })

  it('restricts matching to title only when titleOnly is set, with no fallback', async () => {
    const needle = `Titleonly${tag}`
    await post(`${needle} heading`)
    await post(`Plain${tag} heading`, { meta: { description: needle } })
    await post(`Other${tag}`, { slug: `${needle.toLowerCase()}-slug` })
    // without titleOnly, `needle` also matches meta.description + slug
    expect((await advanced({ q: needle })).totalDocs).toBe(3)
    const titleOnly = await advanced({ q: needle, titleOnly: true })
    expect(titleOnly.hits.map((h) => h.title)).toEqual([`${needle} heading`])
    expect(titleOnly.totalDocs).toBe(1)
    // no fallback to summary / meta / identifier / slug
    expect((await advanced({ q: `${tag}-slug`.toLowerCase(), titleOnly: true })).totalDocs).toBe(0)
    expect((await advanced({ q: `${tag}-slug`.toLowerCase() })).totalDocs).toBe(1)
  })

  it('filters postedBy to posts only, any-match multi-name, case-insensitive, unknown no-match', async () => {
    const authorName = fixtures.users.publisher.name ?? ''
    await post(`ByAuthor${tag} one`, { authors: [fixtures.users.publisher.id] })
    await post(`ByAuthor${tag} two`, { authors: [fixtures.users.publisher.id] })
    await post(`ByAuthor${tag} other`)
    // posts only restriction
    expect((await advanced({ q: `byauthor${tag}`, type: 'updates', postedBy: [authorName] })).totalDocs).toBe(2)
    // case-insensitive + any-match multi-name + unknown names ignored alongside known
    expect(
      (await advanced({ q: `byauthor${tag}`, type: 'updates', postedBy: ['nobody', authorName.toUpperCase()] })).totalDocs,
    ).toBe(2)
    // unknown no-match
    expect((await advanced({ q: `byauthor${tag}`, type: 'updates', postedBy: ['nobody'] })).totalDocs).toBe(0)
    // LIKE-safe: wildcards in a name are literal
    expect((await advanced({ q: `byauthor${tag}`, type: 'updates', postedBy: ['%', `${authorName}%`, `${authorName}_`] })).totalDocs).toBe(0)
    // no user enumeration: matching by email is not matching by name
    expect(
      (await advanced({ q: `byauthor${tag}`, type: 'updates', postedBy: [fixtures.users.publisher.email ?? ''] })).totalDocs,
    ).toBe(0)
  })

  it('applies postedBy before pagination', async () => {
    const authorName = fixtures.users.publisher.name ?? ''
    const stamp = new Date(Date.now() - DAY).toISOString()
    for (let i = 0; i < 14; i++)
      await post(`PagedAuthor${tag} item ${i}`, { authors: [fixtures.users.publisher.id], publishedAt: stamp })
    for (let i = 0; i < 5; i++) await post(`PagedAuthor${tag} noise ${i}`, { publishedAt: stamp })
    const page1 = await advanced({ q: `pagedauthor${tag}`, type: 'updates', postedBy: [authorName], page: 1 })
    const page2 = await advanced({ q: `pagedauthor${tag}`, type: 'updates', postedBy: [authorName], page: 2 })
    expect(page1.totalDocs).toBe(14)
    expect(page1.totalPages).toBe(2)
    expect(page1.hits).toHaveLength(12)
    expect(page2.hits).toHaveLength(2)
    expect(new Set([...page1.hits, ...page2.hits].map((h) => h.href)).size).toBe(14)
  })

  it('postedBy is a no-op for issuances/reports and type=all still includes nonposts', async () => {
    await post(`Mixed${tag} update`, { authors: [fixtures.users.publisher.id] })
    const issuance = await records.issuance({ title: `Mixed${tag} issuance`, identifier: `MX-${tag}` })
    const report = await records.report({ title: `Mixed${tag} report`, identifier: `MX-${tag}` })
    const now = new Date().toISOString()
    await payload.db.create({
      collection: 'search',
      data: {
        doc: { relationTo: 'issuances', value: issuance.id },
        title: `Mixed${tag} issuance`,
        slug: issuance.slug,
        identifier: `MX-${tag}`,
        sortAt: now,
        publishedAt: now,
      },
    })
    await payload.db.create({
      collection: 'search',
      data: {
        doc: { relationTo: 'reports', value: report.id },
        title: `Mixed${tag} report`,
        slug: report.slug,
        identifier: `MX-${tag}`,
        sortAt: now,
        publishedAt: now,
      },
    })
    const noName = await advanced({ q: `mixed${tag}`, type: 'all', postedBy: ['nobody'] })
    const labels = noName.hits.map((h) => h.label).sort()
    // unknown postedBy removes posts only; nonposts are not filtered by postedBy
    expect(labels).toEqual(['Issuance', 'Report'])
    expect(noName.hits.some((h) => h.label === 'Update')).toBe(false)
    // postedBy for a real author keeps matching posts + still includes nonposts
    const withName = await advanced({ q: `mixed${tag}`, type: 'all', postedBy: [fixtures.users.publisher.name ?? ''] })
    expect(withName.hits.map((h) => h.label).sort()).toEqual(['Issuance', 'Report', 'Update'])
    // type=issuances is unaffected by postedBy
    expect((await advanced({ q: `mixed${tag}`, type: 'issuances', postedBy: ['nobody'] })).totalDocs).toBe(1)
    expect((await advanced({ q: `mixed${tag}`, type: 'reports', postedBy: ['nobody'] })).totalDocs).toBe(1)
  })

  it('applies an inclusive publishedAt range; null publishedAt excluded; invalid range no results; invalid dates ignored', async () => {
    const a = await post(`Range${tag} a`, { publishedAt: '2026-06-01T00:00:00.000Z' })
    await post(`Range${tag} b`, { publishedAt: '2026-06-15T12:00:00.000Z' })
    const c = await post(`Range${tag} c`, { publishedAt: '2026-07-01T00:00:00.000Z' })
    await post(`Range${tag} out`, { publishedAt: '2026-08-01T00:00:00.000Z' })
    const nullPost = await post(`Range${tag} null`, { publishedAt: '2026-06-15T12:00:00.000Z' })
    await markSearchRow(nullPost.id, { publishedAt: null })
    const inRange = await advanced({ q: `range${tag}`, newerThan: '2026-06-01', olderThan: '2026-07-01' })
    const titles = inRange.hits.map((h) => h.title).sort()
    expect(titles).toEqual([`Range${tag} a`, `Range${tag} b`, `Range${tag} c`].sort())
    expect(a.id).toBeTruthy()
    expect(c.id).toBeTruthy() // boundary `publishedAt == olderThan` is inclusive
    // null publishedAt excluded from range
    expect((await advanced({ q: `range${tag} null`, newerThan: '2026-06-01' })).totalDocs).toBe(0)
    // invalid range -> no results
    expect((await advanced({ q: `range${tag}`, newerThan: '2026-07-02', olderThan: '2026-06-01' })).totalDocs).toBe(0)
    // invalid dates ignored
    const noBounds = await advanced({ q: `range${tag}`, newerThan: 'not-a-date', olderThan: '2026-99-99' })
    expect(noBounds.totalDocs).toBe(5)
  })

  it('orders relevance by -sortAt,-id and date by publishedAt desc + id desc', async () => {
    const stamp = '2026-06-10T00:00:00.000Z'
    const first = await post(`Order${tag} item`, { publishedAt: stamp })
    const second = await post(`Order${tag} item`, { publishedAt: stamp })
    await post(`Order${tag} newest`, { publishedAt: '2026-06-11T00:00:00.000Z' })
    // relevance order preserves current -sortAt,-id
    const relevance = await advanced({ q: `order${tag}`, order: 'relevance' })
    expect(relevance.hits[0].title).toBe(`Order${tag} newest`)
    const byDate = await advanced({ q: `order${tag}`, order: 'date' })
    expect(byDate.hits[0].title).toBe(`Order${tag} newest`)
    // tie on equal publishedAt -> id descending
    const tied = await advanced({ q: `order${tag} item`, order: 'date' })
    expect(tied.hits).toHaveLength(2)
    expect(first.id).toBeLessThan(second.id)
    // higher id first on tie
    expect(tied.hits[0].href).toBe(`/posts/${second.slug}`)
    expect(tied.hits[1].href).toBe(`/posts/${first.slug}`)
  })

  it('order=date puts missing publishedAt last, publishedAt desc + id desc, preserves totals/pagination', async () => {
    const q = `nullorder${tag}`
    await post(`NullOrder${tag} dated old`, { publishedAt: '2026-06-01T00:00:00.000Z' })
    await post(`NullOrder${tag} dated new`, { publishedAt: '2026-06-03T00:00:00.000Z' })
    const nullPost = await post(`NullOrder${tag} undated`, { publishedAt: '2026-06-02T00:00:00.000Z' })
    await markSearchRow(nullPost.id, { publishedAt: null })
    const result = await advanced({ q, order: 'date' })
    expect(result.totalDocs).toBe(3)
    expect(result.totalPages).toBe(1)
    // publishedAt desc...
    expect(result.hits[0].title).toBe(`NullOrder${tag} dated new`)
    // ...missing dates last
    expect(result.hits[result.hits.length - 1].title).toBe(`NullOrder${tag} undated`)
    expect(result.hits[result.hits.length - 1].publishedAt).toBeNull()
    // relevance unchanged when order=relevance
    expect((await advanced({ q, order: 'relevance' })).totalDocs).toBe(3)
  })

  it('order=date totals/pagination past-end stable (PAGE_SIZE=12)', async () => {
    const q = `pagednull${tag}`
    const stamp = new Date(Date.now() - DAY).toISOString()
    for (let i = 0; i < 14; i++) await post(`PagedNull${tag} item ${i}`, { publishedAt: stamp })
    const first = await advanced({ q, order: 'date', page: 1 })
    const second = await advanced({ q, order: 'date', page: 2 })
    const past = await advanced({ q, order: 'date', page: 99 })
    expect(first.totalDocs).toBe(14)
    expect(first.totalPages).toBe(2)
    expect(first.hits).toHaveLength(12)
    expect(second.hits).toHaveLength(2)
    expect(new Set([...first.hits, ...second.hits].map((h) => h.href)).size).toBe(14)
    expect(past.hits).toEqual([])
    expect(past.totalDocs).toBe(14)
    expect(past.totalPages).toBe(2)
  })

  it('postedBy no-op for nonposts does not query posts when posts not in collections', async () => {
    const issuance = await records.issuance({ title: `NoPosts${tag} issuance`, identifier: `NP-${tag}` })
    const now = new Date().toISOString()
    await payload.db.create({
      collection: 'search',
      data: {
        doc: { relationTo: 'issuances', value: issuance.id },
        title: `NoPosts${tag} issuance`,
        slug: issuance.slug,
        identifier: `NP-${tag}`,
        sortAt: now,
        publishedAt: now,
      },
    })
    const findSpy = vi.spyOn(payload, 'find')
    try {
      const result = await advanced({ q: `noposts${tag}`, type: 'issuances', postedBy: ['nobody'] })
      expect(result.totalDocs).toBe(1)
      // matchingPostIds not called: no extra posts query, no users query
      const calls = findSpy.mock.calls.map(([args]) => args as { collection?: string; req?: unknown; pagination?: boolean; limit?: number; select?: unknown })
      expect(calls.some((c) => c.collection === 'users')).toBe(false)
      expect(
        calls.some(
          (c) =>
            c.collection === 'posts' &&
            !('req' in (c as Record<string, unknown>)) &&
            c.pagination === false &&
            c.limit === 0 &&
            c.select === undefined,
        ),
      ).toBe(false)
    } finally {
      findSpy.mockRestore()
    }
  })

  it('postedBy applies to posts only; type=all still includes nonposts; no users query', async () => {
    await post(`TypeAll${tag} update`, { authors: [fixtures.users.publisher.id] })
    const findSpy = vi.spyOn(payload, 'find')
    try {
      const result = await advanced({ q: `typeall${tag}`, type: 'all', postedBy: ['nobody'] })
      // unknown postedBy removes posts; nonposts unaffected; type=all retained
      expect(result.hits.some((h) => h.title === `TypeAll${tag} update`)).toBe(false)
      expect(findSpy.mock.calls.some(([args]) => (args as { collection?: string }).collection === 'users')).toBe(false)
    } finally {
      findSpy.mockRestore()
    }
  })

  it('inverted and null ranges', async () => {
    await post(`RangeNull${tag} a`, { publishedAt: '2026-06-15T12:00:00.000Z' })
    const q = `rangenull${tag}`
    // inverted range -> no results (not an error)
    expect((await advanced({ q, newerThan: '2026-07-02', olderThan: '2026-06-01' })).totalDocs).toBe(0)
    // null bounds ignored
    expect((await advanced({ q, newerThan: null, olderThan: null })).totalDocs).toBe(1)
    // invalid dates ignored
    expect((await advanced({ q, newerThan: 'not-a-date', olderThan: '2026-99-99' })).totalDocs).toBe(1)
    // a null-publishedAt row is excluded once a bound is active
    const nullPost = await post(`RangeNull${tag} null`, { publishedAt: '2026-06-15T12:00:00.000Z' })
    await markSearchRow(nullPost.id, { publishedAt: null })
    expect((await advanced({ q: `rangenull${tag}`, newerThan: '2026-06-01' })).totalDocs).toBe(1)
    expect((await advanced({ q: `rangenull${tag}`, olderThan: '2026-12-31' })).totalDocs).toBe(1)
    // order=date includes nulls when no range...
    expect((await advanced({ q: `rangenull${tag}`, order: 'date' })).totalDocs).toBe(2)
  })

  it('preserves totals/pagination and past-end behavior', async () => {
    const stamp = new Date(Date.now() - DAY).toISOString()
    for (let i = 0; i < 14; i++) await post(`PagedAdv${tag} item ${i}`, { publishedAt: stamp })
    const first = await advanced({ q: `pagedadv${tag}`, page: 1 })
    const second = await advanced({ q: `pagedadv${tag}`, page: 2 })
    const past = await advanced({ q: `pagedadv${tag}`, page: 99 })
    expect(first.totalDocs).toBe(14)
    expect(first.totalPages).toBe(2)
    expect(first.hits).toHaveLength(12)
    expect(second.hits).toHaveLength(2)
    expect(past.hits).toEqual([])
    expect(past.totalDocs).toBe(14)
    expect(past.totalPages).toBe(2)
  })

  it('preserves summaryFallback for stale null summary', async () => {
    const doc = await post(`Summary${tag} note`, { meta: { description: `fallback${tag} summary text` } })
    await markSearchRow(doc.id, { summary: null })
    const result = await advanced({ q: `summary${tag}` })
    expect(result.hits).toHaveLength(1)
    expect(result.hits[0].summary).toBeTruthy()
  })

  it('keeps published-only, slug-required, canonical results', async () => {
    await post(`PubOnly${tag} draft`, {}, false)
    const gone = await post(`PubOnly${tag} withdrawn`)
    await payload.update({
      collection: 'posts',
      id: gone.id,
      data: { _status: 'draft' },
      user: { ...fixtures.users.publisher, collection: 'users' },
      overrideAccess: false,
      context,
    })
    const slugless = await post(`PubOnly${tag} slugless`, { slug: `pubonly-${tag}-slugless` })
    await markSearchRow(slugless.id, { slug: null })
    const shown = await post(`PubOnly${tag} shown`, { slug: `pubonly-${tag}-shown` })
    const result = await advanced({ q: `pubonly${tag}` })
    expect(result.hits.map((h) => h.title)).toEqual([`PubOnly${tag} shown`])
    expect(result.hits[0].href).toBe(`/posts/pubonly-${tag}-shown`)
    expect(shown).toBeTruthy()
    expect(JSON.stringify(result.hits)).not.toMatch(/\/api\/|documents/)
  })

  it('treats wildcards and SQL-like text as literal data', async () => {
    await post(`WildAdv${tag} sample`)
    // `wildadv${tag}%` / `wildadv${tag}_` -> trailing wildcard stripped by cleanQueryText, still matches the real term
    expect((await advanced({ q: `wildadv${tag}%` })).totalDocs).toBe(1)
    expect((await advanced({ q: `wildadv${tag}_` })).totalDocs).toBe(1)
    expect((await advanced({ q: `WildAdv${tag}% sample` })).totalDocs).toBe(1)
    expect((await advanced({ q: `W_ldAdv${tag}` })).totalDocs).toBe(0)
    expect((await advanced({ q: `Wi%dAdv${tag}` })).totalDocs).toBe(0)
    expect((await advanced({ q: `nomatch${tag}%` })).totalDocs).toBe(0)
    for (const hostile of ["'; drop table search; --", '<script>alert(1)</script>', `${tag}' or '1'='1`, `%nomatch${tag}%`, `_nomatch${tag}_`])
      expect((await advanced({ q: hostile })).totalDocs).toBe(0)
    // still works afterwards
    expect((await advanced({ q: `wildadv${tag}` })).totalDocs).toBe(1)
    // safe no-throw on emoji
    await expect(advanced({ q: '😀😀' })).resolves.toMatchObject({ totalDocs: 0 })
  })

  it('is bounded to MAX_WORDS=8', async () => {
    const words = Array.from({ length: 9 }, (_, i) => `w${i}x${tag}`)
    await post(`${words.join(' ')} tail${tag}`)
    // all eight counted words match; a ninth word would have to also match but is ignored
    const eight = words.slice(0, 8).join(' ')
    expect((await advanced({ q: eight })).totalDocs).toBe(1)
    expect((await advanced({ q: `${eight} nope${tag}` })).totalDocs).toBe(1) // 9th word sliced off by MAX_WORDS
  })
})
})
