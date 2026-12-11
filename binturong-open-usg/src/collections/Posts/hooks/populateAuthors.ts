import type { CollectionAfterReadHook } from 'payload'

import { isMongoMode } from '@/db/mode'

export const populateAuthors: CollectionAfterReadHook = async ({ doc, req, req: { payload } }) => {
  doc.populatedAuthors = []
  const ids = (doc.authors ?? [])
    .map((author: string | number | { id?: string | number | null } | null) =>
      typeof author === 'object' ? author?.id : author,
    )
    .filter(Boolean)
  if (!isMongoMode()) {
    for (const id of ids) {
      // Public author names are the only privileged user projection.
      const authorDoc = await payload.findByID({
        id,
        collection: 'users',
        overrideAccess: true,
        depth: 0,
        select: { name: true },
        disableErrors: true,
        req,
      })
      if (authorDoc) doc.populatedAuthors.push({ id: authorDoc.id, name: authorDoc.name })
    }
    return doc
  }
  if (ids.length === 0) return doc
  // One batched lookup instead of a sequential findByID per author. Mongo
  // ids are ObjectIds; a malformed ref must not fail the whole batch (the
  // Postgres loop above skips bad refs the same way).
  const uniqueIds = [
    ...new Set(
      ids.filter(
        (id: string | number): id is string =>
          typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id),
      ),
    ),
  ]
  if (uniqueIds.length === 0) return doc
  const { docs } = await payload.find({
    collection: 'users',
    where: { id: { in: uniqueIds } },
    limit: uniqueIds.length,
    depth: 0,
    overrideAccess: true,
    select: { name: true },
    req,
  })
  const byId = new Map(docs.map((authorDoc) => [String(authorDoc.id), authorDoc]))
  for (const id of ids) {
    const authorDoc = byId.get(String(id))
    if (authorDoc) doc.populatedAuthors.push({ id: authorDoc.id, name: authorDoc.name })
  }
  return doc
}
