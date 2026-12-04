import type { PayloadRequest } from 'payload'

import { getActiveAccount } from '@/access/activeAccount'
import { hasRole, type UserRole } from '@/access/roles'
import { adminCopy } from '@/admin/copy'

export type ManagedAccount = {
  id: number | string
  name: string
  email: string
  role: UserRole
  disabled: boolean
  href: string
}

export type PendingAccessRequest = {
  id: number | string
  email: string
  name: string
  requestedAt: string
}

export type FailedDocumentItem = {
  id: number | string
  title: string
  href: string
}

export type SiteManagementData = {
  accounts: ManagedAccount[]
  requests: PendingAccessRequest[]
  failedDocuments: FailedDocumentItem[]
  isSuperAdmin: boolean
}

export type SiteManagementResult =
  | { ok: true; data: SiteManagementData }
  | { ok: false; error: string }

/**
 * Loads Accounts, Access requests, and failed PDF uploads for the Site management view.
 * Enforces active admin (or super-admin) authority and uses overrideAccess: false on every read.
 */
export async function loadSiteManagementData(req: PayloadRequest): Promise<SiteManagementResult> {
  try {
    const actor = await getActiveAccount(req)
    if (!actor || !hasRole(actor.role, 'admin')) {
      return { ok: false, error: 'Only administrators can view site management.' }
    }

    const [usersRes, requestsRes, failedDocsRes] = await Promise.all([
      req.payload.find({
        collection: 'users',
        sort: '-createdAt',
        limit: 100,
        depth: 0,
        overrideAccess: false,
        req,
      }),
      req.payload.find({
        collection: 'access-requests',
        sort: '-requestedAt',
        limit: 100,
        depth: 0,
        overrideAccess: false,
        req,
      }),
      req.payload.find({
        collection: 'documents',
        where: { state: { equals: 'failed' } },
        sort: '-updatedAt',
        limit: 20,
        depth: 0,
        overrideAccess: false,
        req,
      }),
    ])

    const accounts: ManagedAccount[] = usersRes.docs.map((doc) => ({
      id: doc.id,
      name: typeof doc.name === 'string' && doc.name.trim() ? doc.name : 'Unnamed staff',
      email: String(doc.email ?? ''),
      role: doc.role as UserRole,
      disabled: Boolean(doc.disabled),
      href: `/admin/collections/users/${doc.id}`,
    }))

    const requests: PendingAccessRequest[] = requestsRes.docs.map((doc) => ({
      id: doc.id,
      email: String(doc.email ?? ''),
      name: typeof doc.name === 'string' && doc.name.trim() ? doc.name : 'Staff applicant',
      requestedAt: String(doc.requestedAt ?? doc.createdAt ?? ''),
    }))

    const failedDocuments: FailedDocumentItem[] = failedDocsRes.docs.map((doc) => ({
      id: doc.id,
      title: typeof doc.title === 'string' && doc.title.trim() ? doc.title : `Document #${doc.id}`,
      href: `/admin/collections/documents/${doc.id}`,
    }))

    return {
      ok: true,
      data: {
        accounts,
        requests,
        failedDocuments,
        isSuperAdmin: hasRole(actor.role, 'super_admin'),
      },
    }
  } catch {
    return { ok: false, error: adminCopy.loadError }
  }
}
