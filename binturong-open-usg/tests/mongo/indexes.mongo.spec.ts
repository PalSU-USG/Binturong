import { MongoClient, ObjectId, type Db } from 'mongodb'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { ensureMongoIndexes } from '../../scripts/mongo-indexes.mjs'
import { resetMongoTestDatabase } from './setup'

describe('Mongo index provisioner', () => {
  let client: MongoClient
  let db: Db

  beforeAll(async () => {
    await resetMongoTestDatabase()
    client = new MongoClient(process.env.DATABASE_URL!)
    await client.connect()
    db = client.db()
  }, 180_000)

  afterAll(async () => {
    await client.close()
  })

  it('plans without writing in dry-run mode', async () => {
    await db.collection('latest_updates').insertOne({ slug: 'one', _status: 'published' } as never)
    const report = await ensureMongoIndexes(db, { dryRun: true })
    expect(report.created.length).toBeGreaterThan(0)
    expect(report.created.every((line) => line.endsWith('(dry-run)'))).toBe(true)
    const indexes = await db.collection('latest_updates').indexes()
    expect(indexes.map((idx) => idx.name)).toEqual(['_id_'])
  })

  it('creates planned indexes, reports duplicates, and skips blocked uniques', async () => {
    await db
      .collection('topics')
      .insertMany([
        { slug: 'dup' },
        { slug: 'dup' },
        { slug: 'solo' },
        { slug: null },
        { slug: null },
      ] as never)
    await db.collection('issuances').insertOne({ slug: 'iss-1', _status: 'published' } as never)
    await db.collection('academic-years').insertOne({ slug: 'ay-1', _status: 'published' } as never)
    // Adapter pluralizes model "_people_versions" to itself; the provisioner
    // must target that physical name, not "_peoples_versions".
    await db.collection('_people_versions').insertOne({ parent: new ObjectId() } as never)
    const report = await ensureMongoIndexes(db)
    // Null slugs collide in a sparse unique index just like repeated strings.
    expect(report.duplicateSlugs.topics).toEqual(
      expect.arrayContaining([
        { slug: 'dup', count: 2 },
        { slug: null, count: 2 },
      ]),
    )
    expect(report.duplicateSlugs.topics).toHaveLength(2)
    expect(report.skipped.some((line) => line.includes('topics.slug (unique)'))).toBe(true)

    const postIndexes = await db.collection('latest_updates').indexes()
    const postKeys = postIndexes.map((idx) => JSON.stringify(idx.key))
    // Payload's Mongo adapter appends a -createdAt fallback sort, so the
    // compound must carry that tail to serve the real sort without SORT.
    expect(postKeys).toContain(
      JSON.stringify({ _status: 1, publishedAt: -1, _id: -1, createdAt: -1 }),
    )
    const slugIndex = postIndexes.find((idx) => JSON.stringify(idx.key) === '{"slug":1}')
    expect(slugIndex?.unique).toBe(true)
    expect(slugIndex?.sparse).toBe(true)

    const topicIndexes = await db.collection('topics').indexes()
    expect(topicIndexes.some((idx) => idx.unique === true)).toBe(false)

    // ESR review: the published-only records sort needs the generic
    // {_status, publishedAt desc, _id desc} compound on issuances, the
    // type-filtered records sort needs its type compound, and the
    // academic-years sort (-startDate, -label) needs label descending.
    const issuanceKeys = (await db.collection('issuances').indexes()).map((idx) =>
      JSON.stringify(idx.key),
    )
    expect(issuanceKeys).toContain(
      JSON.stringify({ _status: 1, publishedAt: -1, _id: -1, createdAt: -1 }),
    )
    expect(issuanceKeys).toContain(
      JSON.stringify({ _status: 1, type: 1, publishedAt: -1, _id: -1, createdAt: -1 }),
    )
    const yearKeys = (await db.collection('academic-years').indexes()).map((idx) =>
      JSON.stringify(idx.key),
    )
    expect(yearKeys).toContain(
      JSON.stringify({ _status: 1, startDate: -1, label: -1, createdAt: -1 }),
    )
    expect(yearKeys).not.toContain(JSON.stringify({ _status: 1, startDate: -1, label: 1 }))
    const peopleVersionKeys = (await db.collection('_people_versions').indexes()).map((idx) =>
      JSON.stringify(idx.key),
    )
    expect(peopleVersionKeys).toContain(
      JSON.stringify({ parent: 1, updatedAt: -1, createdAt: -1, _id: -1 }),
    )
  })

  it('serves the hot sorts from indexes (IXSCAN, no SORT stage)', async () => {
    const stageNames = (value: unknown): string[] =>
      typeof value === 'object' && value !== null
        ? [
            ...(typeof (value as { stage?: unknown }).stage === 'string'
              ? [(value as { stage: string }).stage]
              : []),
            ...Object.values(value as Record<string, unknown>).flatMap(stageNames),
          ]
        : []

    await db.collection('academic-years').insertMany(
      Array.from({ length: 200 }, (_, i) => ({
        slug: `ay-seed-${i}`,
        _status: 'published',
        startDate: new Date(2020 + (i % 8), 0, 1),
        label: `Year ${i}`,
        createdAt: new Date(Date.now() - i * 1000),
      })) as never,
    )
    await db.collection('latest_updates').insertMany(
      Array.from({ length: 200 }, (_, i) => ({
        slug: `seed-${i}`,
        _status: 'published',
        publishedAt: new Date(Date.now() - i * 60_000),
        createdAt: new Date(Date.now() - i * 1000),
      })) as never,
    )
    const parent = new ObjectId()
    await db.collection('_latest_updates_versions').insertMany(
      Array.from({ length: 200 }, (_, i) => ({
        parent,
        updatedAt: new Date(Date.now() - i * 2000),
        createdAt: new Date(Date.now() - i * 1000),
      })) as never,
    )
    await ensureMongoIndexes(db)

    // Adapter-accurate sorts: Payload appends -createdAt to these shapes.
    const expectIndexOnlySort = async (plan: unknown) => {
      const stages = stageNames(plan)
      expect(stages).toContain('IXSCAN')
      expect(stages).not.toContain('SORT')
      expect(stages).not.toContain('COLLSCAN')
    }
    await expectIndexOnlySort(
      await db
        .collection('academic-years')
        .find({ _status: 'published' })
        .sort({ startDate: -1, label: -1, createdAt: -1 })
        .limit(10)
        .explain('executionStats'),
    )
    await expectIndexOnlySort(
      await db
        .collection('latest_updates')
        .find({ _status: 'published' })
        .sort({ publishedAt: -1, _id: -1, createdAt: -1 })
        .limit(10)
        .explain('executionStats'),
    )
    await expectIndexOnlySort(
      await db
        .collection('_latest_updates_versions')
        .find({ parent })
        .sort({ updatedAt: -1, createdAt: -1 })
        .limit(10)
        .explain('executionStats'),
    )
  })

  it('is idempotent on a second run', async () => {
    const report = await ensureMongoIndexes(db)
    expect(report.created).toEqual([])
    expect(report.existing.length).toBeGreaterThan(0)
    expect(report.skipped.some((line) => line.includes('topics.slug (unique)'))).toBe(true)
  })
})
