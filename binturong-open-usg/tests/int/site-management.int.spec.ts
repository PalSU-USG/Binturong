import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createLocalReq, getPayload, type Payload, type PayloadRequest } from 'payload'

import config from '@/payload.config'
import { loadSiteManagementData } from '@/admin/siteManagement/queries'
import { createAccessFixtures, removeTestAccounts } from '../helpers/accessFixtures'

describe('site management', () => {
  let payload: Payload
  let fixtures: Awaited<ReturnType<typeof createAccessFixtures>>

  beforeAll(async () => {
    payload = await getPayload({ config })
    fixtures = await createAccessFixtures(payload)
  })

  afterAll(async () => {
    if (fixtures) {
      await removeTestAccounts(
        payload,
        Object.values(fixtures.users).map(({ id }) => id),
      )
    }
  })

  const reqFor = async (role: 'editor' | 'publisher' | 'admin' | 'super_admin') =>
    createLocalReq({ user: { ...fixtures.users[role], collection: 'users' } }, payload)

  it('registers the siteManagement view as an exact route', async () => {
    const resolved = await config
    const view = resolved.admin?.components?.views?.siteManagement as
      | { path?: string; exact?: boolean }
      | undefined
    expect(view).toMatchObject({ path: '/site-management', exact: true })
  })

  it('refuses anonymous, editor and publisher access', async () => {
    const anonymous = { payload, user: null } as unknown as PayloadRequest
    expect((await loadSiteManagementData(anonymous)).ok).toBe(false)
    expect((await loadSiteManagementData(await reqFor('editor'))).ok).toBe(false)
    expect((await loadSiteManagementData(await reqFor('publisher'))).ok).toBe(false)
  })

  it('loads real accounts, access requests and failed PDFs for admin and super_admin', async () => {
    const adminRes = await loadSiteManagementData(await reqFor('admin'))
    expect(adminRes.ok).toBe(true)
    if (adminRes.ok) {
      expect(adminRes.data.isSuperAdmin).toBe(false)
      expect(Array.isArray(adminRes.data.accounts)).toBe(true)
      expect(Array.isArray(adminRes.data.requests)).toBe(true)
      expect(Array.isArray(adminRes.data.failedDocuments)).toBe(true)
    }

    const superRes = await loadSiteManagementData(await reqFor('super_admin'))
    expect(superRes.ok).toBe(true)
    if (superRes.ok) {
      expect(superRes.data.isSuperAdmin).toBe(true)
      expect(superRes.data.accounts.length).toBeGreaterThan(0)
    }
  })
})
