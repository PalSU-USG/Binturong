import { Redis } from '@upstash/redis'
import { Redis as TcpRedis } from 'ioredis'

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
// Dual-mode ids: numbers on Postgres, ObjectId strings on MongoDB (the
// committed payload-types are Mongo-flavoured; runtime values follow the
// adapter selected at process start — see payload.config.ts mongoMode).
export type PublishedIdSet = Record<SearchCollection, (string | number)[]>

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
      ids.some(
        (id) =>
          !(typeof id === 'number' && Number.isInteger(id) && id >= 1) &&
          !(typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)),
      )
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

type TcpCommandClient = {
  get: (key: string) => Promise<string | null>
  set: (key: string, value: string, mode: 'EX', ttlSeconds: number) => Promise<unknown>
  del: (key: string) => Promise<unknown>
}

/**
 * TCP fallback for deployments exposing only a redis(s):// URL (e.g. an env
 * with just REDIS_URL copied from the Vercel integration). Plain commands;
 * connection lifecycle (lazy connect, retry bounds) lives in the factory.
 */
export const createTcpPublishedIdSetCache = (client: TcpCommandClient): PublishedIdSetCache => ({
  get: async () => parsePublishedIdSet(await client.get(PUBLISHED_ID_SET_KEY)),
  set: async (value) => {
    await client.set(
      PUBLISHED_ID_SET_KEY,
      JSON.stringify(value),
      'EX',
      PUBLISHED_ID_SET_TTL_SECONDS,
    )
  },
  delete: async () => {
    await client.del(PUBLISHED_ID_SET_KEY)
  },
})

// Direct-Upstash names win; the KV_* pair is the fallback the Vercel
// Marketplace integration sets (per Upstash's Vercel docs) — the same pair
// Redis.fromEnv() accepts. REDIS_URL/KV_URL are used only when no complete
// REST pair exists: an https value counts as the REST url, a redis(s)://
// value selects the TCP adapter.
const urlVariables = ['UPSTASH_REDIS_REST_URL', 'KV_REST_API_URL'] as const
const tokenVariables = ['UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_TOKEN'] as const
const tcpVariables = ['REDIS_URL', 'KV_URL'] as const
type CacheEnvName =
  (typeof urlVariables)[number] | (typeof tokenVariables)[number] | (typeof tcpVariables)[number]

const firstConfigured = (env: Record<string, string | undefined>, names: readonly CacheEnvName[]) =>
  names.map((name) => env[name]?.trim() || undefined).find((value) => value !== undefined)

const resolveConfig = (env: Record<string, string | undefined>) => {
  const redisUrl = firstConfigured(env, tcpVariables)
  const isHttp =
    redisUrl?.startsWith('http://') === true || redisUrl?.startsWith('https://') === true
  return {
    restUrl: firstConfigured(env, urlVariables) ?? (isHttp ? redisUrl : undefined),
    restToken: firstConfigured(env, tokenVariables),
    tcpUrl: redisUrl && !isHttp ? redisUrl : undefined,
  }
}

/**
 * All-or-none, like MEDIA_S3_*: with nothing set the cache is disabled and
 * the app runs exactly as before; a REST url or token on its own (without a
 * TCP fallback) fails loudly at startup instead of silently never caching.
 */
export function assertPublishedIdSetCacheEnv(
  env: Record<string, string | undefined> = process.env,
): void {
  const { restUrl, restToken, tcpUrl } = resolveConfig(env)
  if ((restUrl && restToken) || tcpUrl) return
  if (restUrl || restToken)
    throw new Error(
      `Published ID Set cache is partly configured; also set ${!restUrl ? [...urlVariables, 'REDIS_URL (https)'].join(' or ') : tokenVariables.join(' or ')}`,
    )
}

export function createPublishedIdSetCache(
  env: Record<string, string | undefined> = process.env,
): PublishedIdSetCache {
  assertPublishedIdSetCacheEnv(env)
  const { restUrl, restToken, tcpUrl } = resolveConfig(env)
  if (restUrl && restToken)
    // Client-level signal factory: the SDK invokes it per request, so each
    // command gets a fresh COMMAND_TIMEOUT_MS budget.
    return createUpstashPublishedIdSetCache(
      new Redis({
        url: restUrl,
        token: restToken,
        signal: () => AbortSignal.timeout(COMMAND_TIMEOUT_MS),
      }),
    )
  if (tcpUrl) {
    // One lazy socket per warm function instance (singleton resolver below).
    // enableOfflineQueue must stay ON: with it off, every command issued
    // while connecting/reconnecting throws "Stream isn't writeable"
    // (proven against a healthy local Redis — sequential, concurrent, and
    // after disconnect all failed; see regression test). Queued commands
    // are bounded by commandTimeout so fail-open stays prompt, and
    // retryStrategy never permanently stops retrying, so a thawed or
    // restarted instance recovers instead of the client dying at 'end'.
    const client = new TcpRedis(tcpUrl, {
      lazyConnect: true,
      enableOfflineQueue: true,
      maxRetriesPerRequest: 1,
      connectTimeout: COMMAND_TIMEOUT_MS,
      commandTimeout: COMMAND_TIMEOUT_MS,
      retryStrategy: (times) => Math.min(times * 250, 1000),
    })
    // Command promises still reject (and fail open upstream); this listener
    // only stops idle-connection error events becoming unhandled.
    client.on('error', () => undefined)
    return createTcpPublishedIdSetCache(client)
  }
  return disabledCache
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
  // Postgres ids arrive as numeric lists; Mongo ids are quoted 24-hex
  // ObjectId strings, which the numeric pattern cannot match.
  const message = raw
    .replace(/\[[0-9][0-9,\s]*\]/g, '[ids]')
    .replace(/[0-9a-fA-F]{24}/g, '[id]')
  return { name, message }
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
