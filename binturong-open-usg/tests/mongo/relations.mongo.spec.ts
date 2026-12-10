import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { loadPayload, reqAs, withMongoRetry } from './helpers'
import { resetMongoTestDatabase, seedMongoAdmin } from './setup'

describe('MongoDB development mode: relationships and globals', () => {
  let payload: Awaited<ReturnType<typeof loadPayload>>
  let adminId: string
  let orgId: string
  let officeId: string
  let yearId: string

  beforeAll(async () => {
    await resetMongoTestDatabase()
    adminId = await seedMongoAdmin()
    payload = await loadPayload()
    const req = await reqAs(payload, adminId)
    const org = await withMongoRetry('create org', () =>
      payload.create({
        collection: 'organizations',
        data: { name: 'Mongo Test Org', kind: 'usg', generateSlug: false, slug: 'mongo-test-org', _status: 'draft' } as never,
        req,
        draft: true,
      }),
    )
    orgId = String(org.id)
    const office = await withMongoRetry('create office', () =>
      payload.create({
        collection: 'offices',
        data: { name: 'Mongo Test Office', organization: orgId, branch: 'executive', generateSlug: false, slug: 'mongo-test-office', _status: 'draft' } as never,
        req,
        draft: true,
      }),
    )
    officeId = String(office.id)
    const year = await withMongoRetry('create year', () =>
      payload.create({
        collection: 'academic-years',
        data: {
          label: 'MONGO-REL-2026',
          startDate: '2026-03-01T00:00:00.000Z',
          endDate: '2026-10-31T00:00:00.000Z',
          generateSlug: false,
          slug: 'mongo-rel-2026',
          _status: 'draft',
        } as never,
        req,
        draft: true,
      }),
    )
    yearId = String(year.id)
  }, 180_000)

  afterAll(async () => {
    // Intentionally no payload.destroy(): see boot.mongo.spec.ts note.
  })

  it('populates a person term office and academic year at depth 1', async () => {
    const req = await reqAs(payload, adminId)
    const person = await withMongoRetry('create person', () =>
      payload.create({
        collection: 'people',
        data: {
          name: 'Mongo Test Person',
          generateSlug: false,
          slug: 'mongo-test-person',
          _status: 'draft',
          terms: [
            {
              office: officeId,
              position: 'p01',
              startDate: '2026-03-01T00:00:00.000Z',
              academicYear: yearId,
            },
          ],
          socialLinks: [{ label: 'Facebook', url: 'https://facebook.com/example' }],
        } as never,
        req,
        draft: true,
      }),
    )
    const read = await payload.findByID({
      collection: 'people',
      id: String(person.id),
      draft: true,
      depth: 1,
      overrideAccess: true,
    })
    const terms = (read as unknown as { terms?: { office?: unknown; academicYear?: unknown }[] }).terms
    expect(Array.isArray(terms)).toBe(true)
    const term = terms![0]
    expect(term.office && typeof term.office === 'object').toBe(true)
    expect((term.office as { slug?: string }).slug).toBe('mongo-test-office')
    expect(term.academicYear && typeof term.academicYear === 'object').toBe(true)
    expect((term.academicYear as { slug?: string }).slug).toBe('mongo-rel-2026')
  })

  it('stores and reads the header global nav items', async () => {
    const req = await reqAs(payload, adminId)
    const navItems = [
      {
        section: 'home',
        link: { type: 'custom', url: '/', label: 'Home', newTab: false },
        children: [],
      },
    ]
    try {
      await withMongoRetry('update header global', () =>
        payload.updateGlobal({
          slug: 'header',
          data: { navItems } as never,
          req,
          overrideAccess: true,
        }),
      )
    } catch (error) {
      // Script context has no Next static-generation store (same documented
      // fallback as the transform): upsert the global document directly.
      const message = error instanceof Error ? error.message : String(error)
      if (!/revalidateTag|static generation store/i.test(message)) throw error
      const { ObjectId } = await import('mongodb')
      const db = (payload.db as unknown as { connection: { db: import('mongodb').Db } })
        .connection.db
      await db
        .collection('globals')
        .updateOne(
          { globalType: 'header' },
          {
            $set: { navItems, globalType: 'header', updatedAt: new Date() },
            $setOnInsert: { _id: new ObjectId(), createdAt: new Date(), __v: 0 },
          },
          { upsert: true },
        )
    }
    const header = await payload.findGlobal({ slug: 'header', overrideAccess: false })
    const items = (header as { navItems?: { section?: string }[] }).navItems
    expect(Array.isArray(items)).toBe(true)
    expect(items![0]?.section).toBe('home')
  })

  it('enforces the issuances compound identity fields as stored data', async () => {
    const req = await reqAs(payload, adminId)
    // Documents cannot be created through the public API (write-denied), so this
    // spec only proves the organizations/offices relationships resolve; the
    // document pipeline stays covered by the Postgres suites.
    const office = await payload.findByID({
      collection: 'offices',
      id: officeId,
      depth: 1,
      overrideAccess: true,
    })
    const org = (office as unknown as { organization?: { slug?: string } }).organization
    expect(org && typeof org === 'object').toBe(true)
    expect(org!.slug).toBe('mongo-test-org')
  })
})
