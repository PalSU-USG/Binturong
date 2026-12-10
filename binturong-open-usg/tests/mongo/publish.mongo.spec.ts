import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { loadPayload, reqAs, withMongoRetry } from './helpers'
import { resetMongoTestDatabase, seedMongoAdmin } from './setup'

const richText = (text: string) => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: null,
    children: [
      {
        type: 'paragraph',
        format: '',
        indent: 0,
        version: 1,
        direction: null,
        textStyle: '',
        textFormat: 0,
        children: [
          { mode: 'normal', text, type: 'text', style: '', detail: 0, format: 0, version: 1 },
        ],
      },
    ],
  },
})

describe('MongoDB development mode: draft -> publish smoke', () => {
  let payload: Awaited<ReturnType<typeof loadPayload>>
  let adminId: string

  beforeAll(async () => {
    await resetMongoTestDatabase()
    adminId = await seedMongoAdmin()
    payload = await loadPayload()
  }, 180_000)

  afterAll(async () => {
    // Intentionally no payload.destroy(): see boot.mongo.spec.ts note.
  })

  it('publishes a post and exposes it to anonymous reads', async () => {
    let slug = ''
    // Whole-sequence retry: first versions-collection writes hit transient
    // catalog/IX-lock errors on a fresh database. Slug is per-attempt so a
    // partially-created draft from a failed attempt cannot collide.
    const createdId = await withMongoRetry('publish post smoke', async () => {
      slug = `mongo-smoke-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6)}`
      const req = await reqAs(payload, adminId)
      const created = await payload.create({
        collection: 'posts',
        data: {
          title: 'Mongo Smoke Post',
          slug,
          generateSlug: false,
          content: richText('Mongo-mode publish smoke.'),
          _status: 'draft',
        } as never,
        req,
        draft: true,
      })
      expect(typeof created.id).toBe('string')
      // Script-context publish: revalidatePath needs a Next request context, so
      // fall back to the documented direct patch only for that specific error.
      try {
        await payload.update({
          collection: 'posts',
          id: created.id,
          data: { _status: 'published' } as never,
          req,
          draft: false,
        })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        if (!/revalidatePath|static generation store/i.test(message)) throw error
        const { ObjectId } = await import('mongodb')
        const db = (payload.db as unknown as { connection: { db: import('mongodb').Db } })
          .connection.db
        await db
          .collection('latest_updates')
          .updateOne(
            { _id: new ObjectId(String(created.id)) },
            { $set: { _status: 'published' } },
          )
        const snap = await db
          .collection('_latest_updates_versions')
          .findOne({ parent: new ObjectId(String(created.id)) }, { sort: { updatedAt: -1 } })
        if (snap) {
          await db.collection('_latest_updates_versions').insertOne({
            _id: new ObjectId(),
            parent: new ObjectId(String(created.id)),
            version: { ...(snap.version as object), _status: 'published' },
            createdAt: new Date(),
            updatedAt: new Date(),
            __v: 0,
          } as never)
        }
      }
      return String(created.id)
    })
    expect(createdId).toBeTruthy()

    const anon = await payload.find({
      collection: 'posts',
      draft: false,
      overrideAccess: false,
      where: { slug: { equals: slug } },
      depth: 0,
    })
    expect(anon.totalDocs).toBe(1)
    expect((anon.docs[0] as { _status?: string })._status).toBe('published')
  })

  it('publishes a domain record through the real transition flow', async () => {
    const { latestPublicationVersion } = await import('../../src/jobs/publicationRevision')
    const { transitionDomainRecord } = await import(
      '../../src/collections/shared/transitionDomainRecord'
    )
    const req = await reqAs(payload, adminId)
    const created = await withMongoRetry('create academic-year', () =>
      payload.create({
        collection: 'academic-years',
        data: {
          label: 'MONGO-TRANSITION-2026',
          startDate: '2026-02-01T00:00:00.000Z',
          endDate: '2026-11-30T00:00:00.000Z',
          generateSlug: false,
          slug: 'mongo-transition-2026',
          _status: 'draft',
        } as never,
        req,
        draft: true,
      }),
    )
    const head = await latestPublicationVersion(
      req,
      'academic-years',
      String(created.id) as unknown as number,
    )
    expect(typeof head.id).toBe('string')
    const result = await withMongoRetry('publish academic-year', () =>
      transitionDomainRecord(req, {
        collection: 'academic-years',
        documentID: String(created.id) as unknown as number,
        action: 'publish',
        expected: { versionID: head.id, versionHash: head.hash },
      }),
    )
    expect(result.alreadyApplied).toBe(false)
    const live = await payload.findByID({
      collection: 'academic-years',
      id: String(created.id),
      draft: false,
      depth: 0,
      overrideAccess: true,
    })
    expect(live._status).toBe('published')
    expect(live.lastTransition?.action).toBe('publish')
  })
})
