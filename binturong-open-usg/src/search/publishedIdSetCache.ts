import { Redis } from '@upstash/redis'

import { indexedCollections, type SearchCollection } from './searchTargets'

/**
 * The Published ID Set is the per-collection list of published source ids that
 * `publishedSearchAccess` uses as the search access gate. Caching it in Redis
 * (Upstash REST in production) replaces three whole-corpus Postgres finds per
 * search operation with one read. See docs/adr/0002.
 *
 * Invariants: a cache miss, error, or malformed value always falls back to the
 * database (the caller owns that fail-open); the TTL bounds staleness for
 * writes that bypass Payload hooks and for refills landing after the final
 * purge. Normal publish/withdraw paths purge synchronously (collection
 * hooks + post-commit sites), never relying on TTL.
 */
export type PublishedIdSet = Record<SearchCollection, number[]>

export const PUBLISHED_ID_SET_KEY = 'search:published-id-set:v1'
export const PUBLISHED_ID_SET_TTL_SECONDS = 60
const COMMAND_TIMEOUT_MS = 2_000
// Defence-in-depth bound on cached data: beyond this the entry is a miss and
// search falls back to Postgres (correct results, just uncached).
const MAX_IDS_PER_COLLECTION = 1_000_000

export interface PublishedIdSetCache {
  get: () => Promise<PublishedIdSet | null>
  set: (value: PublishedIdSet) => Promise<void>
  delete: () => Promise<void>
}

const clone = (value: PublishedIdSet): PublishedIdSet =>
  Object.fromEntries(
    indexedCollections.map((collection) => [collection, [...value[collection]]]),
  ) as PublishedIdSet

/** Validate untrusted cached data; anything malformed is a miss, never an implicit empty set. */
export function parsePublishedIdSet(value: unknown): PublishedIdSet | null {
  let candidate: unknown = value
  if (typeof value === 'string') {
    try {
      candidate = JSON.parse(value)
    } catch {
      return null
    }
  }
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null
  const record = candidate as Record<string, unknown>
  const parsed = {} as PublishedIdSet
  for (const collection of indexedCollections) {
    const ids = record[collection]
    if (
      !Array.isArray(ids) ||
      ids.length > MAX_IDS_PER_COLLECTION ||
      ids.some((id) => typeof id !== 'number' || !Number.isInteger(id) || id < 1)
    )
      return null
    parsed[collection] = [...ids]
  }
  return parsed
}

export const createInMemoryPublishedIdSetCache = (): PublishedIdSetCache => {
  let entry: { value: PublishedIdSet; expiresAt: number } | null = null
  return {
    get: async () => {
      if (entry && Date.now() >= entry.expiresAt) entry = null
      return entry ? clone(entry.value) : null
    },
    set: async (value) => {
      entry = { value: clone(value), expiresAt: Date.now() + PUBLISHED_ID_SET_TTL_SECONDS * 1000 }
    },
    delete: async () => {
      entry = null
    },
  }
}

const disabledCache: PublishedIdSetCache = {
  get: async () => null,
  set: async () => undefined,
  delete: async () => undefined,
}

// Real SDK shapes only: get/set/del take no per-call options object (extra
// arguments become Redis command arguments), so the timeout lives on the
// client below. A wire-level test pins the request bodies.
export const createUpstashPublishedIdSetCache = (client: Redis): PublishedIdSetCache => ({
  get: async () => parsePublishedIdSet(await client.get(PUBLISHED_ID_SET_KEY)),
  set: async (value) => {
    await client.set(PUBLISHED_ID_SET_KEY, JSON.stringify(value), {
      ex: PUBLISHED_ID_SET_TTL_SECONDS,
    })
  },
  delete: async () => {
    await client.del(PUBLISHED_ID_SET_KEY)
  },
})

const variables = ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'] as const
const configured = (env: Record<string, string | undefined>, name: (typeof variables)[number]) =>
  env[name]?.trim() || undefined

/**
 * All-or-none, like MEDIA_S3_*: with neither variable set the cache is disabled
 * and the app runs exactly as before; a partial setup fails loudly at startup
 * instead of silently never caching (or worse, half-caching) in production.
 */
export function assertPublishedIdSetCacheEnv(
  env: Record<string, string | undefined> = process.env,
): void {
  const missing = variables.filter((name) => !configured(env, name))
  if (missing.length > 0 && missing.length < variables.length)
    throw new Error(`Published ID Set cache is partly configured; also set ${missing.join(', ')}`)
}

export function createPublishedIdSetCache(
  env: Record<string, string | undefined> = process.env,
): PublishedIdSetCache {
  assertPublishedIdSetCacheEnv(env)
  const url = configured(env, 'UPSTASH_REDIS_REST_URL')
  const token = configured(env, 'UPSTASH_REDIS_REST_TOKEN')
  if (!url || !token) return disabledCache
  // Client-level signal factory: the SDK invokes it per request, so each
  // command gets a fresh COMMAND_TIMEOUT_MS budget.
  return createUpstashPublishedIdSetCache(
    new Redis({ url, token, signal: () => AbortSignal.timeout(COMMAND_TIMEOUT_MS) }),
  )
}

let singleton: PublishedIdSetCache | undefined
let override: PublishedIdSetCache | undefined

/** Test seam only: production code never sets an override. */
export function setPublishedIdSetCacheOverride(cache: PublishedIdSetCache | undefined): void {
  override = cache
}

/**
 * Resolution may throw only on a partly-configured env (asserted again at
 * config load); runtime Redis failures surface from the cache methods, where
 * callers fail open to Postgres.
 */
export function resolvePublishedIdSetCache(): PublishedIdSetCache {
  if (override) return override
  singleton ??= createPublishedIdSetCache()
  return singleton
}

export type PublishedIdSetLogger = {
  error: (fields: Record<string, unknown>, message: string) => void
}

/** Log-safe error summary: SDK error messages embed the full command, id lists included. */
export function summarizeCacheError(error: unknown): { name: string; message: string } {
  const name = error instanceof Error ? error.name : 'Error'
  const raw = error instanceof Error ? error.message : String(error)
  return { name, message: raw.replace(/\[[0-9][0-9,\s]*\]/g, '[ids]') }
}

/**
 * Purge after a lifecycle write. Never throws: a failed purge is logged and
 * bounded by the TTL, so a Redis outage cannot roll back or block a publish.
 */
export async function purgePublishedIdSet(logger?: PublishedIdSetLogger): Promise<void> {
  try {
    await resolvePublishedIdSetCache().delete()
  } catch (error) {
    logger?.error(
      { err: summarizeCacheError(error) },
      'Failed to purge the search Published ID Set cache; it expires within the TTL',
    )
  }
}
