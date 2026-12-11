import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { purgePublishedIdSet } from './publishedIdSetCache'

/**
 * Collection-hook purges for indexed sources (posts, issuances, reports).
 * Deliberately NOT gated on `context.disableRevalidate` (unlike Next.js
 * revalidation): seed and tests set that flag, and a missed purge there would
 * leave stale published ids until the TTL. These run pre-commit, so the
 * transactional lifecycle paths also purge again after commit — see ADR 0002.
 */
export const purgePublishedIdSetAfterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await purgePublishedIdSet(req.payload.logger)
  return doc
}

export const purgePublishedIdSetAfterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await purgePublishedIdSet(req.payload.logger)
  return doc
}
