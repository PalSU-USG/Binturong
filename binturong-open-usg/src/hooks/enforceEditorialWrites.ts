import { APIError, type CollectionBeforeOperationHook } from 'payload'

import { getActiveAccount } from '@/access/activeAccount'
import { hasRole } from '@/access/roles'
import { lockAccounts } from '@/collections/Users/accountProvisioning'

export async function enforceEditorialWrites({
  args,
  operation,
  overrideAccess,
  req,
}: Parameters<CollectionBeforeOperationHook>[0]): Promise<void> {
  if (!['create', 'update', 'delete', 'restoreVersion'].includes(operation)) return
  // Share the authority lock with scheduling, including draft autosaves and native bulk writes.
  await lockAccounts(req)
  if (overrideAccess) return
  const actor = await getActiveAccount(req)
  if (!actor) throw new APIError('An active staff account is required', 403)
  if (operation === 'delete') {
    const id = 'id' in args ? args.id : undefined
    if (!id) throw new APIError('Delete one draft at a time', 403)
    const transactionID = await req.transactionID
    if (!transactionID)
      throw new APIError('Draft deletion requires a database transaction', 500)
    // PROTOTYPE (branch prototype/mongo-migration): no SELECT FOR UPDATE on Mongo.
    // Re-read the row inside the caller's transaction; a concurrent commit after
    // this read is a documented prototype race window (spec follow-up: conditional
    // delete on _status inside the transaction).
    const existing = await req.payload.findByID({
      collection: args.collection.config.slug as never,
      id: String(id),
      draft: true,
      depth: 0,
      overrideAccess: true,
      disableErrors: true,
      req,
    })
    if (!existing) throw new APIError('The collection document is unavailable', 500)
  }
  if (hasRole(actor.role, 'publisher')) return

  const data = 'data' in args ? args.data : undefined
  if (
    (operation !== 'create' && operation !== 'update') ||
    !('draft' in args) ||
    args.draft !== true ||
    (data && '_status' in data && data._status === 'published') ||
    ('publishAllLocales' in args && args.publishAllLocales) ||
    ('unpublishAllLocales' in args && args.unpublishAllLocales) ||
    (operation === 'update' && (!('id' in args) || !args.id))
  ) {
    throw new APIError('Editors may only save individual drafts', 403)
  }
}
