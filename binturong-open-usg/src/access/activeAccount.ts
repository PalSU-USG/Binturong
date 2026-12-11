import type { PayloadRequest } from 'payload'

import { isMongoMode } from '@/db/mode'
import type { User } from '@/payload-types'
import { hasRole } from './roles'

type ActiveAccount = Pick<User, 'id' | 'role' | 'disabled'> | null

// Payload core resolves permissions for every collection and field on each
// admin request, and nearly all of those checks funnel into this function.
// In Mongo mode the result is memoized per request (one users query serves
// the whole request instead of ~90). The memo dies with the request, so
// revocation still applies from the next request; account writes within a
// request invalidate it via invalidateActiveAccount (see protectAccounts
// afterChange/afterDelete hooks and withAccountProvisioning).
// Keyed by request and stamped with the user id it was fetched for, so a
// request whose user is swapped mid-flight never serves another account.
const accountMemo = new WeakMap<
  PayloadRequest,
  { id: string | number; pending: Promise<ActiveAccount> }
>()

export function invalidateActiveAccount(req: PayloadRequest): void {
  accountMemo.delete(req)
}

async function fetchActiveAccount(
  req: PayloadRequest,
  id: string | number,
): Promise<ActiveAccount> {
  const { docs } = await req.payload.find({
    collection: 'users',
    where: { id: { equals: id } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
    select: { role: true, disabled: true },
  })
  const account = docs[0]
  return account?.disabled === false && hasRole(account.role, 'editor')
    ? { id: account.id, role: account.role, disabled: account.disabled }
    : null
}

export async function getActiveAccount(
  req: PayloadRequest,
): Promise<Pick<User, 'id' | 'role' | 'disabled'> | null> {
  const id = req.user?.id
  // Mongo users have ObjectId string IDs; Postgres serial IDs stay accepted so
  // shared paths never silently reject numeric IDs.
  const validMongoID = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
  const validLegacyID =
    typeof id === 'number' && Number.isSafeInteger(id) && id >= 1 && id <= 2_147_483_647
  if (req.user?.collection !== 'users' || (!validMongoID && !validLegacyID)) {
    return null
  }

  if (!isMongoMode()) return fetchActiveAccount(req, id)
  const cached = accountMemo.get(req)
  if (cached && cached.id === id) return cached.pending
  const pending = fetchActiveAccount(req, id)
  const entry = { id, pending }
  accountMemo.set(req, entry)
  // A failed lookup must not poison the rest of the request.
  pending.catch(() => {
    if (accountMemo.get(req) === entry) accountMemo.delete(req)
  })
  return pending
}
