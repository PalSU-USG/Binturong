import { MongoClient, type Db } from 'mongodb'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { ensureMongoIndexes } from '../../scripts/mongo-indexes.mjs'
import { resetMongoTestDatabase } from './setup'

describe('Mongo index provisioner', () => {
  let client: MongoClient
  let db: Db

  beforeAll(async () => {
    await resetMongoTestDatabase()
    client = new MongoClient(process.env.MONGODB_URL!)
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
      .insertMany([{ slug: 'dup' }, { slug: 'dup' }, { slug: 'solo' }] as never)
    const report = await ensureMongoIndexes(db)
    expect(report.duplicateSlugs.topics).toEqual([{ slug: 'dup', count: 2 }])
    expect(report.skipped.some((line) => line.includes('topics.slug (unique)'))).toBe(true)

    const postIndexes = await db.collection('latest_updates').indexes()
    const postKeys = postIndexes.map((idx) => JSON.stringify(idx.key))
    expect(postKeys).toContain(JSON.stringify({ _status: 1, publishedAt: -1, _id: -1 }))
    const slugIndex = postIndexes.find((idx) => JSON.stringify(idx.key) === '{"slug":1}')
    expect(slugIndex?.unique).toBe(true)
    expect(slugIndex?.sparse).toBe(true)

    const topicIndexes = await db.collection('topics').indexes()
    expect(topicIndexes.some((idx) => idx.unique === true)).toBe(false)
  })

  it('is idempotent on a second run', async () => {
    const report = await ensureMongoIndexes(db)
    expect(report.created).toEqual([])
    expect(report.existing.length).toBeGreaterThan(0)
    expect(report.skipped.some((line) => line.includes('topics.slug (unique)'))).toBe(true)
  })
})
