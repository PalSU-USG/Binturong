import { sql } from '@payloadcms/db-postgres'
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
    if (process.env.PAYLOAD_DB?.trim().toLowerCase() !== 'mongodb') {
      const transaction = (
        req.payload.db as unknown as {
          sessions?: Record<string, { db?: unknown } | undefined>
        }
      ).sessions?.[transactionID]?.db
      if (
        !transaction ||
        typeof transaction !== 'object' ||
        !('execute' in transaction) ||
        typeof transaction.execute !== 'function'
      )
        throw new APIError('Draft deletion requires a database transaction', 500)
      const tableName = req.payload.db.tableNameMap.get(
        args.collection.config.slug.replaceAll('-', '_'),
      )
      const table = tableName && req.payload.db.tables[tableName]
      if (!table) throw new APIError('The collection database table is unavailable', 500)
      // Recheck the status under a row lock, after any concurrent publication commits.
      await transaction.execute(sql`select id from ${table} where id = ${id} for update`)
    } else {
      // MongoDB has no SELECT FOR UPDATE: re-read inside the caller's transaction
      // (concurrent-commit race window is a documented prototype deviation).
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
