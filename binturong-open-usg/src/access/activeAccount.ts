import type { PayloadRequest } from 'payload'

import type { User } from '@/payload-types'
import { hasRole } from './roles'

export async function getActiveAccount(
  req: PayloadRequest,
): Promise<Pick<User, 'id' | 'role' | 'disabled'> | null> {
  const id = req.user?.id
  // PROTOTYPE (branch prototype/mongo-migration): Mongo users have ObjectId string
  // IDs. Legacy Postgres serial IDs remain accepted so branch code paths shared
  // with mainline shapes do not silently reject numeric IDs.
  const validMongoID = typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id)
  const validLegacyID =
    typeof id === 'number' && Number.isSafeInteger(id) && id >= 1 && id <= 2_147_483_647
  if (req.user?.collection !== 'users' || (!validMongoID && !validLegacyID)) {
    return null
  }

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
