import { sql } from '@payloadcms/db-postgres'
import { APIError, type PayloadRequest } from 'payload'

const provisioning = new WeakSet<PayloadRequest>()

export function isAccountProvisioning(req: PayloadRequest): boolean {
  return provisioning.has(req)
}

export function markAccountProvisioning(req: PayloadRequest): void {
  provisioning.add(req)
}

export function assertLocalAccountDatabase(): void {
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
  await lockAccounts(req)
  const { totalDocs } = await req.payload.count({ collection: 'users', req, overrideAccess: true })
  if (totalDocs > 0)
    throw new APIError('Accounts already exist; sign in and use account management', 409)
  provisioning.add(req)
  try {
    return await action()
  } finally {
    provisioning.delete(req)
  }
}

export async function lockAccounts(req: PayloadRequest): Promise<void> {
  const transactionID = await req.transactionID
  const transaction = transactionID && req.payload.db.sessions?.[transactionID]?.db
  if (
    !transaction ||
    typeof transaction !== 'object' ||
    !('execute' in transaction) ||
    typeof transaction.execute !== 'function'
  ) {
    throw new APIError('Account changes require a database transaction', 500)
  }
  await transaction.execute(sql`select pg_advisory_xact_lock(20261020, 1)`)
}
