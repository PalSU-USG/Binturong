import {
  APIError,
  commitTransaction,
  initTransaction,
  killTransaction,
  type PayloadRequest,
} from 'payload'
import { getActiveAccount } from '@/access/activeAccount'
import { hasRole } from '@/access/roles'
import { lockAccounts } from '@/collections/Users/accountProvisioning'
import {
  latestPublicationVersion,
  serialID,
  validRevisionProof,
  versionHash,
  type RevisionProof,
} from '@/jobs/publicationRevision'
import {
  assertOfficialPreflight,
  clearOfficialPreflight,
  matchesOfficialPreflight,
  preflightOfficialPublication,
} from '@/storage/officialPublication'
import { isDomainCollection, type DomainCollection } from './domainCollections'
import { clearPreservedLastEditedBy, preserveLastEditedBy } from '@/fields/lastEditedBy'
import { validateDomainPublication } from './validateDomainPublication'
import { validateDomainWithdrawal } from './protectDomainReferences'
import { purgePublishedIdSet } from '@/search/publishedIdSetCache'
import { isIndexedCollection } from '@/search/searchTargets'

export type { RevisionProof } from '@/jobs/publicationRevision'
export type TransitionInput = {
  collection: DomainCollection
  documentID: string | number
  action: 'publish' | 'withdraw' | 'restore'
  expected: RevisionProof
  restore?: RevisionProof
}
type Grant = {
  collection: DomainCollection
  documentID: string | number
  data: Record<string, unknown>
  used: boolean
}
const grants = new WeakMap<PayloadRequest, Grant>()
export const hasDomainTransition = (req: PayloadRequest) => grants.has(req)

export function consumeDomainTransition(
  req: PayloadRequest,
  collection: string,
  id: unknown,
  data: unknown,
): boolean {
  const grant = grants.get(req)
  if (
    !grant ||
    grant.used ||
    grant.collection !== collection ||
    String(grant.documentID) !== String(id) ||
    grant.data !== data
  )
    return false
  grant.used = true
  return true
}

export async function historicalDomainVersion(
  req: PayloadRequest,
  collection: DomainCollection,
  documentID: string | number,
  versionID: string | number,
) {
  if (!serialID(documentID) || !serialID(versionID))
    throw new APIError('Choose a valid record and historical version', 400)
  const result = await req.payload.findVersions({
    collection,
    req,
    overrideAccess: false,
    depth: 0,
    limit: 1,
    where: { and: [{ id: { equals: versionID } }, { parent: { equals: documentID } }] },
  })
  const version = result.docs[0]
  if (!version) throw new APIError('The reviewed version does not belong to this record', 409)
  const id =
    process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'
      ? String(version.id)
      : Number(version.id)
  return { ...version, id, hash: versionHash(version) }
}

export async function transitionDomainRecord(req: PayloadRequest, input: TransitionInput) {
  if (
    !input ||
    !isDomainCollection(input.collection) ||
    !serialID(input.documentID) ||
    !['publish', 'withdraw', 'restore'].includes(input.action) ||
    !validRevisionProof(input.expected) ||
    (input.action === 'restore' ? !validRevisionProof(input.restore) : input.restore !== undefined)
  )
    throw new APIError('Choose a saved record, action and reviewed revision', 400)
  // Provider I/O happens here, before any transaction or lock. A caller that already holds a
  // transaction must have preflighted its own request; otherwise the locked recheck fails closed.
  if (!req.transactionID && !matchesOfficialPreflight(req, input))
    await preflightOfficialPublication(req, input)
  const ownsTransaction = await initTransaction(req)
  const transactionID = await req.transactionID
  const requireTransaction = async () => {
    // Postgres mode keeps the adapter-session presence check; Mongo mode relies
    // on transaction identity (adapter session shape differs).
    const isMongo = process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'
    if (
      !transactionID ||
      (await req.transactionID) !== transactionID ||
      (!isMongo && !req.payload.db.sessions?.[transactionID])
    )
      throw new APIError('The publication transaction was aborted', 500)
  }
  try {
    await requireTransaction()
    await lockAccounts(req)
    const actor = await getActiveAccount(req)
    if (!actor || !hasRole(actor.role, 'publisher'))
      throw new APIError('Publishing permission is required', 403)
    const { collection, documentID, action, expected, restore } = input
    const current = await latestPublicationVersion(req, collection, documentID)
    const canonical = await req.payload.findByID({
      collection,
      id: documentID,
      draft: false,
      depth: 0,
      overrideAccess: false,
      req,
    })
    const audit = current.version.lastTransition
    const status: 'draft' | 'published' = action === 'withdraw' ? 'draft' : 'published'
    const reviewedProof =
      action === 'withdraw'
        ? {
            versionID: canonical.lastTransition?.reviewedVersionID,
            versionHash: canonical.lastTransition?.reviewedVersionHash,
          }
        : (restore ?? expected)
    if (!validRevisionProof(reviewedProof))
      throw new APIError('The published revision has no reviewed publication provenance', 409)
    if (String(current.id) !== String(expected.versionID) || current.hash !== expected.versionHash) {
      // Postgres mode: legacy numeric-id preceding lookup. Mongo mode: ObjectIds
      // have no numeric order, so preceding is the next snapshot after the head.
      const isMongo = process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'
      const previous = isMongo
        ? await req.payload.findVersions({
            collection,
            req,
            overrideAccess: false,
            depth: 0,
            limit: 5,
            sort: ['-updatedAt', '-createdAt'],
            where: { parent: { equals: documentID } },
          })
        : await req.payload.findVersions({
            collection,
            req,
            overrideAccess: false,
            depth: 0,
            limit: 1,
            sort: '-id',
            where: {
              and: [{ parent: { equals: documentID } }, { id: { less_than: current.id } }],
            },
          })
      const preceding = isMongo
        ? previous.docs.find((doc) => String(doc.id) !== String(current.id))
        : previous.docs[0]
      if (
        audit &&
        String(audit.actorID) === String(actor.id) &&
        audit.action === action &&
        String(audit.expectedVersionID) === String(expected.versionID) &&
        audit.expectedVersionHash === expected.versionHash &&
        String(audit.reviewedVersionID) === String(reviewedProof.versionID) &&
        audit.reviewedVersionHash === reviewedProof.versionHash &&
        current.version._status === status &&
        canonical._status === status &&
        canonical.lastTransition?.at === audit.at &&
        preceding &&
        String(preceding.id) === String(expected.versionID) &&
        versionHash(preceding) === expected.versionHash
      ) {
        if (ownsTransaction) {
          await commitTransaction(req)
          // Post-commit purge closes the pre-commit refill race (ADR 0002). When the
          // caller owns the transaction (scheduled publication), its commit purges.
          if (isIndexedCollection(collection)) await purgePublishedIdSet(req.payload.logger)
        }
        return { documentID, action, alreadyApplied: true }
      }
      throw new APIError('The reviewed revision changed. Review the saved record again.', 409)
    }
    const historical = restore
      ? await historicalDomainVersion(req, collection, documentID, restore.versionID)
      : undefined
    if (historical && historical.hash !== restore?.versionHash)
      throw new APIError('The reviewed historical revision changed', 409)
    if (action === 'withdraw' && canonical._status !== 'published')
      throw new APIError('Only a published record can be withdrawn', 409)
    if (
      action === 'withdraw' &&
      !['publish', 'restore'].includes(canonical.lastTransition?.action ?? '')
    )
      throw new APIError('The published revision has no reviewed publication provenance', 409)
    const candidate = {
      ...(action === 'withdraw' ? canonical : (historical?.version ?? current.version)),
    } as Record<string, unknown>
    if (action === 'withdraw') {
      if (collection === 'organizations' || collection === 'offices')
        await validateDomainWithdrawal(req, collection, String(documentID))
    } else {
      // Official files must be preflighted for exactly this reviewed revision.
      assertOfficialPreflight(req, input)
      await validateDomainPublication(req, collection, candidate, { ...canonical })
    }
    const at = new Date().toISOString()
    for (const field of ['id', 'createdAt', 'updatedAt', 'lastTransition', 'publishedAt'])
      delete candidate[field]
    const data = {
      ...candidate,
      generateSlug: false,
      _status: status,
      publishedAt: canonical.publishedAt ?? (action === 'withdraw' ? null : at),
      lastTransition: {
        action,
        actorID: (process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'
          ? String(actor.id)
          : actor.id) as import('payload').DefaultDocumentIDType,
        at,
        reviewedVersionID: (process.env.PAYLOAD_DB?.trim().toLowerCase() ===
        'mongodb'
          ? String(reviewedProof.versionID)
          : reviewedProof.versionID) as import('payload').DefaultDocumentIDType,
        reviewedVersionHash: reviewedProof.versionHash,
        expectedVersionID: (process.env.PAYLOAD_DB?.trim().toLowerCase() ===
        'mongodb'
          ? String(expected.versionID)
          : expected.versionID) as import('payload').DefaultDocumentIDType,
        expectedVersionHash: expected.versionHash,
      },
    }
    grants.set(req, { collection, documentID, data, used: false })
    preserveLastEditedBy(req, candidate.lastEditedBy)
    await req.payload.update({
      collection,
      id: documentID,
      data,
      depth: 0,
      draft: false,
      overrideAccess: false,
      req,
    })
    await requireTransaction()
    if (ownsTransaction) {
      await commitTransaction(req)
      if (isIndexedCollection(collection)) await purgePublishedIdSet(req.payload.logger)
    }
    return { documentID, action, alreadyApplied: false }
  } catch (error) {
    await killTransaction(req)
    if (transactionID && req.payload.db.sessions?.[transactionID])
      await req.payload.db.rollbackTransaction(transactionID)
    throw error
  } finally {
    grants.delete(req)
    clearPreservedLastEditedBy(req)
    clearOfficialPreflight(req)
  }
}
