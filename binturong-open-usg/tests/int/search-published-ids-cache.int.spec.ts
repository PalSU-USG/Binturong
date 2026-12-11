import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createLocalReq, getPayload, type Payload } from 'payload'

import config from '@/payload.config'
import type { UserRole } from '@/access/roles'
import { publishedSearchAccess } from '@/search/publishedSearchAccess'
import {
  assertPublishedIdSetCacheEnv,
  createInMemoryPublishedIdSetCache,
  createPublishedIdSetCache,
  createTcpPublishedIdSetCache,
  parsePublishedIdSet,
  purgePublishedIdSet,
  summarizeCacheError,
  PUBLISHED_ID_SET_KEY,
  PUBLISHED_ID_SET_TTL_SECONDS,
  setPublishedIdSetCacheOverride,
  type PublishedIdSet,
  type PublishedIdSetCache,
} from '@/search/publishedIdSetCache'
import { createAccessFixtures, removeTestAccounts } from '../helpers/accessFixtures'
import { syntheticContent } from '../helpers/contentFixtures'
import { createRecordFixtures } from '../helpers/searchFixtures'

vi.mock('next/cache', () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}))

const sets = (partial: Partial<PublishedIdSet> = {}): PublishedIdSet => ({
  posts: [11],
  issuances: [22],
  reports: [],
  ...partial,
})

describe('published ID set cache env', () => {
  afterEach(() => {
    setPublishedIdSetCacheOverride(undefined)
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it('is disabled (no-op) when no variables are set', async () => {
    const cache = createPublishedIdSetCache({})
    await cache.set(sets())
    expect(await cache.get()).toBeNull()
    await expect(cache.delete()).resolves.toBeUndefined()
    expect(() => assertPublishedIdSetCacheEnv({})).not.toThrow()
    expect(() => assertPublishedIdSetCacheEnv({ UPSTASH_REDIS_REST_URL: '  ' })).not.toThrow()
  })

  it('throws on a partial configuration, naming the missing variable', () => {
    expect(() =>
      createPublishedIdSetCache({ UPSTASH_REDIS_REST_URL: 'https://synthetic' }),
    ).toThrow(/UPSTASH_REDIS_REST_TOKEN/)
    expect(() => createPublishedIdSetCache({ UPSTASH_REDIS_REST_TOKEN: 'synthetic' })).toThrow(
      /UPSTASH_REDIS_REST_URL/,
    )
    expect(() =>
      assertPublishedIdSetCacheEnv({ UPSTASH_REDIS_REST_URL: 'https://synthetic' }),
    ).toThrow(/partly configured/)
  })

  it('builds a cache when both variables are set (no network call made)', () => {
    const cache = createPublishedIdSetCache({
      UPSTASH_REDIS_REST_URL: 'https://synthetic.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'synthetic-token',
    })
    expect(typeof cache.get).toBe('function')
    expect(typeof cache.set).toBe('function')
    expect(typeof cache.delete).toBe('function')
  })

  it('accepts REDIS_URL alone as a complete configuration', () => {
    expect(() =>
      assertPublishedIdSetCacheEnv({
        REDIS_URL: 'rediss://default:synthetic@127.0.0.1:6379',
      }),
    ).not.toThrow()
    const cache = createPublishedIdSetCache({
      REDIS_URL: 'rediss://default:synthetic@127.0.0.1:6379',
    })
    expect(typeof cache.get).toBe('function')
    expect(typeof cache.set).toBe('function')
    expect(typeof cache.delete).toBe('function')
  })

  it('treats an uppercase HTTP scheme in REDIS_URL as the REST url, not TCP', () => {
    // An https REDIS_URL without a token is partly configured; treating the
    // uppercase scheme as TCP would silently accept it as a complete config.
    for (const scheme of ['HTTPS://', 'HTTP://']) {
      expect(() =>
        assertPublishedIdSetCacheEnv({ REDIS_URL: `${scheme}synthetic.upstash.io` }),
      ).toThrow(/partly configured/)
    }
  })

  it('throws on a partial KV (Vercel Marketplace) configuration', () => {
    expect(() => createPublishedIdSetCache({ KV_REST_API_URL: 'https://synthetic' })).toThrow(
      /KV_REST_API_TOKEN/,
    )
    expect(() => createPublishedIdSetCache({ KV_REST_API_TOKEN: 'synthetic' })).toThrow(
      /KV_REST_API_URL/,
    )
  })
})

describe('parsePublishedIdSet', () => {
  it('accepts a valid object or JSON string', () => {
    expect(parsePublishedIdSet(sets())).toEqual(sets())
    expect(parsePublishedIdSet(JSON.stringify(sets()))).toEqual(sets())
    expect(parsePublishedIdSet({ posts: [], issuances: [], reports: [] })).toEqual({
      posts: [],
      issuances: [],
      reports: [],
    })
    // Mongo-mode ObjectId strings are valid ids too.
    expect(
      parsePublishedIdSet({ posts: ['665f1a2b3c4d5e6f7a8b9c0d'], issuances: [], reports: [] }),
    ).toEqual({ posts: ['665f1a2b3c4d5e6f7a8b9c0d'], issuances: [], reports: [] })
  })

  it('rejects malformed values instead of trusting them', () => {
    for (const value of [
      null,
      undefined,
      'not-json',
      '[1,2]',
      {},
      { posts: [1], issuances: [] },
      { posts: ['1'], issuances: [], reports: [] },
      { posts: [0], issuances: [], reports: [] },
      { posts: [-3], issuances: [], reports: [] },
      { posts: [1.5], issuances: [], reports: [] },
      { posts: [Number.NaN], issuances: [], reports: [] },
      { posts: 'x', issuances: [], reports: [] },
    ])
      expect(parsePublishedIdSet(value), JSON.stringify(value)).toBeNull()
  })

  it('rejects an oversized entry instead of trusting unbounded cached data', () => {
    expect(
      parsePublishedIdSet({
        posts: Array.from({ length: 1_000_001 }, (_, i) => i + 1),
        issuances: [],
        reports: [],
      }),
    ).toBeNull()
  })

  it('summarizeCacheError scrubs id lists out of SDK error messages', () => {
    const summary = summarizeCacheError(
      new Error('UpstashError: command was: ["set","k","{\\"posts\\":[101,102]}","ex",60]'),
    )
    expect(summary.name).toBe('Error')
    expect(summary.message).not.toContain('101')
    expect(summary.message).not.toContain('102')
    expect(summarizeCacheError('boom')).toEqual({ name: 'Error', message: 'boom' })
  })

  it('serializes a 10k-per-collection entry far below the Upstash record limit', () => {
    const big: PublishedIdSet = {
      posts: Array.from({ length: 10_000 }, (_, i) => i + 1),
      issuances: Array.from({ length: 10_000 }, (_, i) => i + 1),
      reports: Array.from({ length: 10_000 }, (_, i) => i + 1),
    }
    const bytes = new TextEncoder().encode(JSON.stringify(big)).length
    expect(bytes).toBeLessThan(1024 * 1024)
  })
})

describe('in-memory cache and Upstash adapter', () => {
  afterEach(() => {
    setPublishedIdSetCacheOverride(undefined)
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  // Drives the real @upstash/redis client against a stubbed fetch and asserts
  // the exact REST command bodies — a stub client matching an invented
  // signature previously hid that per-command options become command args.
  const stubUpstashFetch = (getResult: string) => {
    const calls: { body: unknown; signal: unknown }[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: unknown, init?: RequestInit) => {
        calls.push({ body: init?.body, signal: init?.signal })
        const command = (JSON.parse(String(init?.body)) as string[][])[0][0]
        const result = command === 'get' ? getResult : command === 'set' ? 'OK' : 1
        return new Response(JSON.stringify([{ result }]), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }),
    )
    return calls
  }
  const envCache = () =>
    createPublishedIdSetCache({
      UPSTASH_REDIS_REST_URL: 'https://synthetic.upstash.io',
      UPSTASH_REDIS_REST_TOKEN: 'synthetic-token',
    })

  it('round-trips, copies, purges, and expires after the TTL', async () => {
    const cache = createInMemoryPublishedIdSetCache()
    expect(await cache.get()).toBeNull()
    await cache.set(sets())
    const first = await cache.get()
    expect(first).toEqual(sets())
    first!.posts.push(999)
    expect(await cache.get()).toEqual(sets())

    vi.useFakeTimers()
    await cache.set(sets())
    expect(await cache.get()).not.toBeNull()
    vi.advanceTimersByTime(PUBLISHED_ID_SET_TTL_SECONDS * 1000 + 1)
    expect(await cache.get()).toBeNull()
    vi.useRealTimers()

    await cache.set(sets())
    await cache.delete()
    expect(await cache.get()).toBeNull()
  })

  it('upstash adapter sends SDK-shaped get/set/del bodies with a per-request abort signal', async () => {
    const calls = stubUpstashFetch(JSON.stringify(sets()))
    const cache = envCache()
    expect(await cache.get()).toEqual(sets())
    await cache.set(sets({ posts: [5] }))
    await cache.delete()
    expect(calls.map(({ body }) => body)).toEqual([
      JSON.stringify([['get', PUBLISHED_ID_SET_KEY]]),
      JSON.stringify([
        [
          'set',
          PUBLISHED_ID_SET_KEY,
          JSON.stringify(sets({ posts: [5] })),
          'ex',
          PUBLISHED_ID_SET_TTL_SECONDS,
        ],
      ]),
      JSON.stringify([['del', PUBLISHED_ID_SET_KEY]]),
    ])
    for (const { signal } of calls) expect(signal).toBeInstanceOf(AbortSignal)
  })

  it('works with only the KV_* pair the Vercel Marketplace integration sets', async () => {
    const calls = stubUpstashFetch(JSON.stringify(sets()))
    const cache = createPublishedIdSetCache({
      KV_REST_API_URL: 'https://synthetic.upstash.io',
      KV_REST_API_TOKEN: 'synthetic-token',
    })
    expect(await cache.get()).toEqual(sets())
    expect(calls.map(({ body }) => body)).toEqual([JSON.stringify([['get', PUBLISHED_ID_SET_KEY]])])
  })

  it('prefers a complete REST pair over REDIS_URL', async () => {
    const calls = stubUpstashFetch(JSON.stringify(sets()))
    const cache = createPublishedIdSetCache({
      KV_REST_API_URL: 'https://synthetic.upstash.io',
      KV_REST_API_TOKEN: 'synthetic-token',
      REDIS_URL: 'redis://127.0.0.1:6379',
    })
    expect(await cache.get()).toEqual(sets())
    expect(calls).toHaveLength(1)
  })

  it('treats an https REDIS_URL as the REST url (token from the REST pair)', async () => {
    const calls = stubUpstashFetch(JSON.stringify(sets()))
    const cache = createPublishedIdSetCache({
      REDIS_URL: 'https://synthetic.upstash.io',
      KV_REST_API_TOKEN: 'synthetic-token',
    })
    expect(await cache.get()).toEqual(sets())
    expect(calls).toHaveLength(1)
  })

  it('tcp adapter sends plain get/set EX/del commands and parses the value', async () => {
    const client = {
      get: vi.fn(async () => JSON.stringify(sets())),
      set: vi.fn(async () => 'OK'),
      del: vi.fn(async () => 1),
    }
    const cache = createTcpPublishedIdSetCache(client as never)
    expect(await cache.get()).toEqual(sets())
    expect(client.get).toHaveBeenCalledWith(PUBLISHED_ID_SET_KEY)
    await cache.set(sets({ posts: [5] }))
    expect(client.set).toHaveBeenCalledWith(
      PUBLISHED_ID_SET_KEY,
      JSON.stringify(sets({ posts: [5] })),
      'EX',
      PUBLISHED_ID_SET_TTL_SECONDS,
    )
    await cache.delete()
    expect(client.del).toHaveBeenCalledWith(PUBLISHED_ID_SET_KEY)
  })

  it('tcp factory queues the first command instead of rejecting it as not writeable', async () => {
    // Regression (production logs): with lazyConnect + enableOfflineQueue:false
    // every command on a fresh client failed with
    // "Stream isn't writeable and enableOfflineQueue options is false",
    // even against a healthy reachable Redis. Against an unreachable
    // loopback port the first command must instead wait for the
    // connection attempt and fail with a connection/timeout error.
    const cache = createPublishedIdSetCache({ REDIS_URL: 'redis://127.0.0.1:6399' })
    let message = ''
    try {
      await cache.get()
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).not.toMatch(/Stream isn't writeable/)
    expect(message).toMatch(/ECONNREFUSED|timed out|Connection is closed|max retries/i)
  }, 20_000)

  it('tcp adapter treats a malformed stored value as a miss', async () => {
    const client = {
      get: vi.fn(async () => 'garbage'),
      set: vi.fn(async () => 'OK'),
      del: vi.fn(async () => 1),
    }
    expect(await createTcpPublishedIdSetCache(client as never).get()).toBeNull()
  })

  it('upstash adapter treats a malformed stored value as a miss', async () => {
    stubUpstashFetch('garbage')
    expect(await envCache().get()).toBeNull()
  })
})

describe('publishedSearchAccess with the cache', () => {
  const dbSets: PublishedIdSet = { posts: [101, 102], issuances: [201], reports: [] }

  function stubReq(cache: PublishedIdSetCache) {
    const find = vi.fn(async ({ collection }: { collection: string }) => ({
      docs: (dbSets[collection as keyof PublishedIdSet] ?? []).map((id) => ({ id })),
    }))
    const logger = { error: vi.fn(), info: vi.fn() }
    setPublishedIdSetCacheOverride(cache)
    return {
      req: { payload: { find, logger } } as never,
      find,
      logger,
    }
  }

  afterEach(() => setPublishedIdSetCacheOverride(undefined))

  it('serves a hit without any source finds, including colliding ids', async () => {
    const cache = createInMemoryPublishedIdSetCache()
    await cache.set({ posts: [7], issuances: [7], reports: [9] })
    const { req, find } = stubReq(cache)
    await expect(publishedSearchAccess({ req } as never)).resolves.toEqual({
      or: [
        { and: [{ 'doc.relationTo': { equals: 'posts' } }, { 'doc.value': { in: [7] } }] },
        { and: [{ 'doc.relationTo': { equals: 'issuances' } }, { 'doc.value': { in: [7] } }] },
        { and: [{ 'doc.relationTo': { equals: 'reports' } }, { 'doc.value': { in: [9] } }] },
      ],
    })
    expect(find).not.toHaveBeenCalled()
  })

  it('fills the cache on a miss and keeps the empty-corpus result', async () => {
    const cache = createInMemoryPublishedIdSetCache()
    const { req, find } = stubReq(cache)
    const result = await publishedSearchAccess({ req } as never)
    expect(find).toHaveBeenCalledTimes(3)
    expect(await cache.get()).toEqual(dbSets)
    expect(result).toEqual({
      or: [
        { and: [{ 'doc.relationTo': { equals: 'posts' } }, { 'doc.value': { in: [101, 102] } }] },
        { and: [{ 'doc.relationTo': { equals: 'issuances' } }, { 'doc.value': { in: [201] } }] },
      ],
    })

    const emptyCache = createInMemoryPublishedIdSetCache()
    const emptyReq = {
      payload: {
        find: vi.fn(async () => ({ docs: [] })),
        logger: { error: vi.fn(), info: vi.fn() },
      },
    } as never
    setPublishedIdSetCacheOverride(emptyCache)
    await expect(publishedSearchAccess({ req: emptyReq } as never)).resolves.toEqual({
      id: { equals: 0 },
    })
    const secondFind = (emptyReq as { payload: { find: ReturnType<typeof vi.fn> } }).payload.find
    await publishedSearchAccess({ req: emptyReq } as never)
    expect(secondFind).toHaveBeenCalledTimes(3)
  })

  it('fails open to the database when the cache throws or returns garbage', async () => {
    const throwing: PublishedIdSetCache = {
      get: vi.fn(async () => {
        throw new Error('redis down')
      }),
      set: vi.fn(async () => {
        throw new Error('redis down')
      }),
      delete: vi.fn(async () => undefined),
    }
    const { req, find, logger } = stubReq(throwing)
    const result = await publishedSearchAccess({ req } as never)
    expect(find).toHaveBeenCalledTimes(3)
    expect(result).toMatchObject({
      or: expect.arrayContaining([
        { and: [{ 'doc.relationTo': { equals: 'posts' } }, { 'doc.value': { in: [101, 102] } }] },
      ]),
    })
    expect(logger.error).toHaveBeenCalled()

    const garbage: PublishedIdSetCache = {
      get: vi.fn(async () => 'garbage' as never),
      set: vi.fn(async () => undefined),
      delete: vi.fn(async () => undefined),
    }
    const second = stubReq(garbage)
    await expect(publishedSearchAccess({ req: second.req } as never)).resolves.toMatchObject({
      or: expect.any(Array),
    })
    expect(second.find).toHaveBeenCalledTimes(3)
    expect(garbage.set).toHaveBeenCalledWith(dbSets)
  })

  it('purgePublishedIdSet never throws on a broken cache (post-commit safe)', async () => {
    const logger = { error: vi.fn() }
    const broken: PublishedIdSetCache = {
      get: vi.fn(async () => null),
      set: vi.fn(async () => undefined),
      delete: vi.fn(async () => {
        throw new Error('redis down')
      }),
    }
    setPublishedIdSetCacheOverride(broken)
    await expect(purgePublishedIdSet(logger)).resolves.toBeUndefined()
    expect(logger.error).toHaveBeenCalled()
  })
})

describe('published ID set cache against Payload', () => {
  let payload: Payload
  let fixtures: Awaited<ReturnType<typeof createAccessFixtures>>
  let records: ReturnType<typeof createRecordFixtures>
  const createdPostIDs: number[] = []
  const actor = (role: UserRole) => ({ ...fixtures.users[role], collection: 'users' as const })
  const revalidateOff = { disableRevalidate: true }
  let cache: ReturnType<typeof createInMemoryPublishedIdSetCache>

  beforeAll(async () => {
    payload = await getPayload({ config })
    fixtures = await createAccessFixtures(payload)
    records = createRecordFixtures(payload)
    cache = createInMemoryPublishedIdSetCache()
    setPublishedIdSetCacheOverride(cache)
  })

  afterAll(async () => {
    setPublishedIdSetCacheOverride(undefined)
    vi.restoreAllMocks()
    await records?.cleanup()
    for (const id of createdPostIDs)
      await payload
        .delete({ collection: 'posts', where: { id: { equals: id } }, context: revalidateOff })
        .catch(() => undefined)
    await removeTestAccounts(
      payload,
      Object.values(fixtures?.users ?? {}).map(({ id }) => id),
    )
  })

  beforeEach(() => {
    setPublishedIdSetCacheOverride(cache)
  })

  async function createPost() {
    const doc = await payload.create({
      collection: 'posts',
      data: {
        title: `Synthetic ${randomUUID()}`,
        slug: `synthetic-${randomUUID()}`,
        content: syntheticContent,
        _status: 'published',
      },
      user: actor('publisher'),
      overrideAccess: false,
      context: revalidateOff,
    })
    createdPostIDs.push(doc.id)
    return doc
  }

  const visibleSearch = (relationTo: string, value: number) =>
    payload.find({
      collection: 'search',
      overrideAccess: false,
      depth: 0,
      pagination: false,
      limit: 0,
      where: { 'doc.relationTo': { equals: relationTo }, 'doc.value': { equals: value } },
    })

  it('warms on search, then purges on withdraw despite disableRevalidate', async () => {
    const post = await createPost()
    await cache.delete()
    expect((await visibleSearch('posts', post.id)).docs).toHaveLength(1)
    expect((await cache.get())?.posts).toContain(post.id)

    await payload.update({
      collection: 'posts',
      id: post.id,
      data: { _status: 'draft' },
      user: actor('publisher'),
      overrideAccess: false,
      context: revalidateOff,
    })
    expect(await cache.get()).toBeNull()
    expect((await visibleSearch('posts', post.id)).docs).toHaveLength(0)
    expect((await cache.get())?.posts ?? []).not.toContain(post.id)

    await payload.update({
      collection: 'posts',
      id: post.id,
      data: { _status: 'published', title: 'Synthetic republished title' },
      user: actor('publisher'),
      overrideAccess: false,
      context: revalidateOff,
    })
    expect((await visibleSearch('posts', post.id)).docs).toHaveLength(1)
  })

  it('purges on issuances and reports draft saves (hooks registered there)', async () => {
    const issuance = await records.issuance({ title: 'Synthetic cache issuance' })
    await cache.set({ posts: [], issuances: [999_999], reports: [] })
    await payload.update({
      collection: 'issuances',
      id: issuance.id,
      data: { slug: issuance.slug, generateSlug: false },
      draft: true,
      user: actor('editor'),
      overrideAccess: false,
      context: revalidateOff,
    })
    expect(await cache.get()).toBeNull()

    const report = await records.report({ title: 'Synthetic cache report' })
    await cache.set({ posts: [], issuances: [], reports: [999_999] })
    await payload.update({
      collection: 'reports',
      id: report.id,
      data: { slug: report.slug, generateSlug: false },
      draft: true,
      user: actor('editor'),
      overrideAccess: false,
      context: revalidateOff,
    })
    expect(await cache.get()).toBeNull()
  })

  it('scheduled unpublish purges twice: hook pre-commit and handler post-commit', async () => {
    const post = await createPost()
    const inner = createInMemoryPublishedIdSetCache()
    let deletes = 0
    setPublishedIdSetCacheOverride({
      get: inner.get,
      set: inner.set,
      delete: async () => {
        deletes += 1
        await inner.delete()
      },
    })
    try {
      const publisherReq = await createLocalReq({ user: actor('publisher') }, payload)
      const { latestPublicationVersion } = await import('@/jobs/publicationRevision')
      const proof = await latestPublicationVersion(publisherReq, 'posts', post.id)
      const job = await payload.jobs.queue({
        task: 'schedulePublish',
        input: {
          type: 'unpublish' as const,
          doc: { relationTo: 'posts' as const, value: String(post.id) },
          accountID: fixtures.users.publisher.id,
          collection: 'posts' as const,
          documentID: post.id,
          versionID: proof.id,
          versionHash: proof.hash,
        },
      })
      await inner.set({ posts: [post.id], issuances: [], reports: [] })
      const { scheduledPublication } = await import('@/jobs/authorizePublication')
      const runner = await createLocalReq({}, payload)
      await scheduledPublication({
        job,
        req: runner,
        input: job.input!,
      } as Parameters<typeof scheduledPublication>[0])
      const after = await payload.findByID({ collection: 'posts', id: post.id, draft: false })
      expect(after._status).toBe('draft')
      expect(deletes).toBeGreaterThanOrEqual(2)
      expect(await inner.get()).toBeNull()
    } finally {
      setPublishedIdSetCacheOverride(cache)
    }
  })

  it('purges on a publisher bulk update of posts (probe)', async () => {
    const post = await createPost()
    await cache.set({ posts: [999_999], issuances: [], reports: [] })
    await payload.update({
      collection: 'posts',
      where: { id: { equals: post.id } },
      data: { title: 'Synthetic bulk retitle' },
      user: actor('publisher'),
      overrideAccess: false,
      context: revalidateOff,
    })
    expect(await cache.get()).toBeNull()
  })
})
