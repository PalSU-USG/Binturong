import { createHash } from 'node:crypto'
import { APIError, type PayloadRequest } from 'payload'
import type { DomainCollection } from '@/collections/shared/domainCollections'

export type PublicationCollection = 'pages' | 'posts' | DomainCollection
export type RevisionProof = {
  versionID: import('payload').DefaultDocumentIDType
  versionHash: string
}
// Dual-mode ID admission: MongoDB development mode uses ObjectId hex strings;
// Postgres development mode keeps the legacy serial semantics (safe int32,
// numeric strings accepted at boundaries). Mode is chosen once at process start.
const isMongoMode = () => process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'
export const positiveID = (value: unknown): value is string | number => {
  if (isMongoMode()) return typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value)
  if (typeof value === 'number') return Number.isSafeInteger(value) && value > 0
  if (typeof value === 'string')
    return /^[1-9][0-9]*$/.test(value) && Number(value) <= Number.MAX_SAFE_INTEGER
  return false
}
// Postgres serial IDs are int32 numbers (baseline semantics: numeric strings
// are NOT serial IDs — callers coerce at boundaries); forgery tests pin this.
export const serialID = (value: unknown): value is string | number => {
  if (isMongoMode()) return positiveID(value)
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 2_147_483_647
  )
}
// NOTE: PG positiveID (above) deliberately accepts numeric strings up to
// MAX_SAFE_INTEGER for boundary parsing; serialID is the strict int32 gate.
export function validRevisionProof(value: unknown): value is RevisionProof {
  if (!value || typeof value !== 'object') return false
  const proof = value as Partial<RevisionProof>
  return (
    serialID(proof.versionID) &&
    typeof proof.versionHash === 'string' &&
    /^[a-f0-9]{64}$/.test(proof.versionHash)
  )
}
export const versionHash = (version: { version: unknown; updatedAt: string }) =>
  createHash('sha256')
    .update(JSON.stringify({ version: version.version, updatedAt: version.updatedAt }))
    .digest('hex')

export async function latestPublicationVersion<T extends PublicationCollection>(
  req: PayloadRequest,
  collection: T,
  documentID: string | number,
) {
  const result = await req.payload.findVersions({
    collection,
    where: { parent: { equals: documentID } },
    // Postgres mode keeps the legacy numeric ordering (ties broken by serial id);
    // Mongo mode orders by updatedAt/createdAt (ObjectIds carry no numeric order).
    sort: isMongoMode() ? ['-updatedAt', '-createdAt'] : ['-updatedAt', '-id'],
    depth: 0,
    limit: 1,
    overrideAccess: false,
    req,
  })
  const version = result.docs[0]
  if (!version) throw new APIError('Save the document before reviewing it', 409)
  // Mongo mode: string IDs. Postgres mode: numeric IDs (legacy semantics).
  const id = isMongoMode() ? String(version.id) : Number(version.id)
  return { ...version, id, hash: versionHash(version) }
}
