import { MongoClient, ObjectId, type Db } from 'mongodb'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { ensureMongoIndexes } from '../../scripts/mongo-indexes.mjs'
import { resetMongoTestDatabase } from './setup'

// Seam: scripts/mongo-indexes.mjs INDEX_PLAN against the adapter-accurate
// sort shapes Payload's Mongo adapter actually runs (buildSortParam appends
// a -createdAt fallback to non-unique sorts). Assertions read the winning
// plan only: rejected candidate plans may contain SORT without the executed
// query sorting.
describe('Mongo index plan covers production sort shapes', () => {
  let client: MongoClient
  let db: Db

  const winningStages = (value: unknown): string[] =>
    typeof value === 'object' && value !== null
      ? [
          ...(typeof (value as { stage?: unknown }).stage === 'string'
            ? [(value as { stage: string }).stage]
            : []),
          ...Object.values(value as Record<string, unknown>).flatMap(winningStages),
        ]
      : []

  const expectIndexOnlySort = async (plan: unknown) => {
    const stages = winningStages(
      (plan as { queryPlanner?: { winningPlan?: unknown } }).queryPlanner?.winningPlan,
    )
    expect(stages).toContain('IXSCAN')
    expect(stages).not.toContain('SORT')
    expect(stages).not.toContain('COLLSCAN')
  }

  beforeAll(async () => {
    await resetMongoTestDatabase()
    client = new MongoClient(process.env.DATABASE_URL!)
    await client.connect()
    db = client.db()

    const now = Date.now()
    // listActivities without a year filter (recordQueries.ts): sort
    // ['-eventDate', '-id'] plus the adapter -createdAt fallback.
    await db.collection('general_activities').insertMany(
      Array.from({ length: 200 }, (_, i) => ({
        slug: `sort-seed-${i}`,
        _status: 'published',
        eventDate: new Date(now - i * 86_400_000),
        createdAt: new Date(now - i * 1000),
        updatedAt: new Date(now - i * 1000),
      })) as never,
    )
    // loadDrafts oldestFirst (admin/dashboard/queries.ts): draft versions
    // sorted 'updatedAt' plus the adapter -createdAt fallback.
    const parent = new ObjectId()
    await db.collection('_latest_updates_versions').insertMany(
      Array.from({ length: 200 }, (_, i) => ({
        parent,
        latest: true,
        version: { _status: 'draft' },
        updatedAt: new Date(now - i * 2000),
        createdAt: new Date(now - i * 3000),
      })) as never,
    )
    await ensureMongoIndexes(db)
  }, 180_000)

  afterAll(async () => {
    await client.close()
  })

  it('serves the no-year activities listing from an index (IXSCAN, no SORT)', async () => {
    await expectIndexOnlySort(
      await db
        .collection('general_activities')
        .find({ _status: 'published' })
        .sort({ eventDate: -1, _id: -1, createdAt: -1 })
        .limit(10)
        .explain('executionStats'),
    )
  })

  it('serves the oldest-first draft queue from an index (IXSCAN, no SORT)', async () => {
    await expectIndexOnlySort(
      await db
        .collection('_latest_updates_versions')
        .find({ latest: true, 'version._status': 'draft' })
        .sort({ updatedAt: 1, createdAt: -1 })
        .limit(10)
        .explain('executionStats'),
    )
  })
})
