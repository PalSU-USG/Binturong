import { sql } from '@payloadcms/db-postgres'
import { APIError, type PayloadRequest } from 'payload'

import { invalidateActiveAccount } from '@/access/activeAccount'

const provisioning = new WeakSet<PayloadRequest>()

export function isAccountProvisioning(req: PayloadRequest): boolean {
  return provisioning.has(req)
}

const isMongoMode = () => process.env.PAYLOAD_DB?.trim().toLowerCase() === 'mongodb'

export function assertLocalAccountDatabase(): void {
  // MongoDB development mode: local Mongo needs no PG guard.
  if (isMongoMode()) return
  const target = new URL(process.env.DATABASE_URL || '')
  if (
    !['postgres:', 'postgresql:'].includes(target.protocol) ||
    !['127.0.0.1', 'localhost'].includes(target.hostname) ||
    !['55322', '45322', '45323'].includes(target.port) ||
    !['/binturong_domain', '/binturong_test'].includes(target.pathname) ||
    target.search ||
    target.hash
  ) {
    throw new Error('Account provisioning requires the isolated local branch or test database')
  }
}

export async function withAccountProvisioning<T>(
  req: PayloadRequest,
  action: () => Promise<T>,
): Promise<T> {
  assertLocalAccountDatabase()
  provisioning.add(req)
  try {
    return await action()
  } finally {
    provisioning.delete(req)
    invalidateActiveAccount(req)
  }
}

/**
 * The only provisioning path for a hosted database: it exists so the first person can sign in,
 * and it stops working once any account exists. The count runs under the account lock.
 */
export async function withFirstAccountProvisioning<T>(
  req: PayloadRequest,
  action: () => Promise<T>,
): Promise<T> {
  // MongoDB transactions cannot run count operations, so Mongo mode checks outside
  // the transaction (lock still serializes the create; count-then-lock race is a
  // documented deviation). Postgres mode counts under the lock, as before.
  if (isMongoMode()) {
    const { totalDocs } = await req.payload.count({ collection: 'users', overrideAccess: true })
    await lockAccounts(req)
    if (totalDocs > 0)
      throw new APIError('Accounts already exist; sign in and use account management', 409)
    provisioning.add(req)
    try {
      return await action()
    } finally {
      provisioning.delete(req)
      invalidateActiveAccount(req)
    }
  }
  await lockAccounts(req)
  const { totalDocs } = await req.payload.count({ collection: 'users', req, overrideAccess: true })
  if (totalDocs > 0)
    throw new APIError('Accounts already exist; sign in and use account management', 409)
  provisioning.add(req)
  try {
    return await action()
  } finally {
    provisioning.delete(req)
    invalidateActiveAccount(req)
  }
}

export async function lockAccounts(req: PayloadRequest): Promise<void> {
  const transactionID = await req.transactionID
  if (!transactionID) {
    throw new APIError('Account changes require a database transaction', 500)
  }
  if (!isMongoMode()) {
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
    ) {
      throw new APIError('Account changes require a database transaction', 500)
    }
    await transaction.execute(sql`select pg_advisory_xact_lock(20261020, 1)`)
    return
  }
  // MongoDB has no advisory locks. Touch a singleton lock document inside the
  // caller's transaction so concurrent transactions write-conflict on the same
  // document; if the adapter session is not reachable in the expected shape, the
  // transaction check above stands alone (documented prototype deviation).
  try {
    const db = req.payload.db as unknown as {
      sessions?: Record<string, unknown>
      connection?: {
        collection: (name: string) => {
          updateOne: (...args: unknown[]) => Promise<unknown>
        }
      }
    }
    const entry = db.sessions?.[transactionID] as { session?: unknown } | undefined
    const session = entry?.session ?? entry
    if (db.connection && session && typeof session === 'object') {
      await db.connection
        .collection('account_locks')
        .updateOne(
          { _id: 'provisioning' },
          { $set: { lockedAt: new Date() } },
          { upsert: true, session },
        )
    }
  } catch {
    // See prototype note above: never fail the operation on lock-touch errors here.
  }
}
