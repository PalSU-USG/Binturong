import { createLocalReq, getPayload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import config from '../../src/payload.config.js'
import { authorizeScheduling } from '../../src/jobs/authorizeScheduling'
import { seedTestUser, cleanupTestUser, testUser } from '../helpers/seedUser'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

// Seam S1 (TDD): scheduling authorization accepts a future publication date.
// Bug: the shared test helper scheduled at Date.now()-1000 (past), so every
// operational-access scheduling test failed with "Choose a publication date
// in the future" against correct production validation.
describe('scheduling authorization (future date seam)', () => {
  let payload: Awaited<ReturnType<typeof getPayload>>
  const created: { collection: string; id: number }[] = []

  beforeAll(async () => {
    await seedTestUser()
    payload = await getPayload({ config })
  }, 120_000)

  afterAll(async () => {
    for (const r of created.reverse()) {
      await payload
        .delete({ collection: r.collection as never, id: r.id, overrideAccess: true })
        .catch(() => {})
    }
    await cleanupTestUser()
    await payload.destroy()
  })

  it('accepts a future schedule date and queues the job', async () => {
    const user = (
      await payload.find({
        collection: 'users',
        where: { email: { equals: testUser.email } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
    const req = await createLocalReq({ user: { ...user, collection: 'users' } as never }, payload)
    const doc = await payload.create({
      collection: 'posts',
      data: {
        title: `S1 future-date probe ${Date.now()}`,
        slug: `s1-future-${Date.now()}`,
        generateSlug: false,
        content: {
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
                  {
                    mode: 'normal',
                    text: 'probe',
                    type: 'text',
                    style: '',
                    detail: 0,
                    format: 0,
                    version: 1,
                  },
                ],
              },
            ],
          },
        },
        _status: 'draft',
      } as never,
      req,
      draft: true,
    })
    created.push({ collection: 'posts', id: doc.id as number })

    const result = await authorizeScheduling({
      req,
      importMap: {},
      permissions: {},
      cookies: new Map(),
      doc: { relationTo: 'posts', value: String(doc.id) },
      type: 'publish',
      date: new Date(Date.now() + 60_000),
    } as never)
    expect(result.message).toBeTruthy()
    const jobs = await payload.find({
      collection: 'payload-jobs',
      where: { 'input.doc.value': { equals: String(doc.id) } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    expect(jobs.totalDocs).toBe(1)
  })

  it('rejects a past schedule date (production guard stays intact)', async () => {
    const user = (
      await payload.find({
        collection: 'users',
        where: { email: { equals: testUser.email } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
    const req = await createLocalReq({ user: { ...user, collection: 'users' } as never }, payload)
    await expect(
      authorizeScheduling({
        req,
        importMap: {},
        permissions: {},
        cookies: new Map(),
        doc: { relationTo: 'posts', value: '1' },
        type: 'publish',
        date: new Date(Date.now() - 1000),
      } as never),
    ).rejects.toMatchObject({ status: 400 })
  })
})
