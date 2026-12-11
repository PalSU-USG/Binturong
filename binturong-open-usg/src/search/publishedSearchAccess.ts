import type { Access, AccessResult, PayloadRequest, Where } from 'payload'

import { isReindexRequest } from './authorizeReindex'
import {
  parsePublishedIdSet,
  resolvePublishedIdSetCache,
  summarizeCacheError,
  type PublishedIdSet,
} from './publishedIdSetCache'
import { indexedCollections } from './searchTargets'

async function loadPublishedIdSets(req: PayloadRequest): Promise<PublishedIdSet> {
  const sets = { posts: [], issuances: [], reports: [] } as PublishedIdSet
  for (const collection of indexedCollections) {
    const { docs } = await req.payload.find({
      collection,
      overrideAccess: false,
      draft: false,
      depth: 0,
      pagination: false,
      limit: 0,
      select: {},
      where: { _status: { equals: 'published' } },
      req,
    })
    sets[collection] = docs.map(({ id }) => id)
  }
  return sets
}

/**
 * A search row is readable only while its source record is published, checked per source
 * collection and paired with the row's own relation. With nothing published the constraint
 * matches no row (a zero id), so an empty set is an empty list rather than an error.
 *
 * The Published ID Set comes from cache when available; a miss, error, or
 * malformed value falls back to the same three finds as before (fail-open),
 * and a successful load refills the cache. See docs/adr/0002.
 */
export const publishedSearchAccess: Access = async ({ req }): Promise<AccessResult> => {
  if (isReindexRequest(req)) return true
  // Outside the try on purpose: resolution throws only on a partly-configured
  // env, which already fails startup at config load (see payload.config.ts).
  // Runtime Redis failures from get/set below fail open to Postgres, and the
  // purge path swallows even config errors so publishes are never blocked.
  const cache = resolvePublishedIdSetCache()
  let sets: PublishedIdSet | null = null
  try {
    sets = parsePublishedIdSet(await cache.get())
  } catch (error) {
    req.payload.logger.error(
      { err: summarizeCacheError(error) },
      'Published ID Set cache read failed; reading published ids from the database',
    )
  }
  if (!sets) {
    sets = await loadPublishedIdSets(req)
    try {
      await cache.set(sets)
    } catch (error) {
      req.payload.logger.error(
        { err: summarizeCacheError(error) },
        'Published ID Set cache write failed; continuing without the cache',
      )
    }
  }
  const clauses: Where[] = []
  for (const collection of indexedCollections) {
    if (sets[collection].length > 0)
      clauses.push({
        and: [
          { 'doc.relationTo': { equals: collection } },
          { 'doc.value': { in: sets[collection] } },
        ],
      })
  }
  return clauses.length > 0 ? { or: clauses } : { id: { equals: 0 } }
}
