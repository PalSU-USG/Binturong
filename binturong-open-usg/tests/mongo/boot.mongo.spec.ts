import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { loadPayload, reqAs, withMongoRetry } from './helpers'
import { resetMongoTestDatabase, seedMongoAdmin } from './setup'

describe('MongoDB development mode: boot and identity', () => {
  let payload: Awaited<ReturnType<typeof loadPayload>>
  let adminId: string

  beforeAll(async () => {
    await resetMongoTestDatabase()
    adminId = await seedMongoAdmin()
    payload = await loadPayload()
  }, 180_000)

  afterAll(async () => {
    // Intentionally no payload.destroy(): getPayload caches one instance and
    // destroy disconnects the shared mongoose client for later spec files.
  })

  it('boots on the throwaway test database with the Mongo adapter', async () => {
    const db = (payload.db as unknown as { connection?: { db?: { databaseName?: string } } })
      .connection?.db
    expect(db?.databaseName).toBe('binturong_mongo_test')
  })

  it('signs in the seeded super-admin with its real password', async () => {
    const { seededAdminPassword } = await import('./setup')
    expect(seededAdminPassword).toBeTruthy()
    const login = await payload.login({
      collection: 'users',
      data: { email: 'mongo-test-admin@example.com', password: seededAdminPassword! },
    })
    expect(login.token).toBeTruthy()
    expect(String(login.user?.id)).toBe(adminId)
  })

  it('rejects a wrong password', async () => {
    await expect(
      payload.login({
        collection: 'users',
        data: { email: 'mongo-test-admin@example.com', password: 'definitely-wrong-password' },
      }),
    ).rejects.toBeTruthy()
  })

  it('resolves the active account through getActiveAccount with a string ID', async () => {
    const { getActiveAccount } = await import('../../src/access/activeAccount')
    const req = await reqAs(payload, adminId)
    const actor = await getActiveAccount(req)
    expect(actor?.id).toBe(adminId)
    expect(actor?.role).toBe('super_admin')
  })

  it('keeps sessions working after login (findByID as the seeded admin)', async () => {
    const self = await payload.findByID({
      collection: 'users',
      id: adminId,
      depth: 0,
      overrideAccess: true,
    })
    expect(self.email).toBe('mongo-test-admin@example.com')
    expect(typeof self.id).toBe('string')
  })

  it('creates an academic year draft through the real write path', async () => {
    const req = await reqAs(payload, adminId)
    const created = await withMongoRetry('create academic-year', () =>
      payload.create({
        collection: 'academic-years',
        data: {
          label: 'MONGO-TEST-2026',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: '2026-12-31T00:00:00.000Z',
          generateSlug: false,
          slug: 'mongo-test-2026',
          _status: 'draft',
        } as never,
        req,
        draft: true,
      }),
    )
    expect(typeof created.id).toBe('string')
    const read = await payload.findByID({
      collection: 'academic-years',
      id: String(created.id),
      draft: true,
      depth: 0,
      overrideAccess: true,
    })
    expect(read.slug).toBe('mongo-test-2026')
  })
})
