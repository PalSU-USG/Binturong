import { describe, expect, it } from 'vitest'

import { mongoPoolOptions } from '@/db/mongoPool'

// Seam: Mongoose pool sizing at the env boundary. Each serverless instance
// keeps its own pool, and Mongoose defaults to 100 connections per instance,
// which exhausts an Atlas cluster (M0 allows 500) after a few warm instances.
describe('mongoPoolOptions', () => {
  it('caps the pool at five by default with no idle floor', () => {
    expect(mongoPoolOptions({})).toEqual({
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 10_000,
    })
  })

  it('accepts MONGODB_POOL_MAX within bounds', () => {
    expect(mongoPoolOptions({ MONGODB_POOL_MAX: ' 12 ' }).maxPoolSize).toBe(12)
  })

  it.each(['0', '101', 'five', '-1', '1.5'])('rejects MONGODB_POOL_MAX=%s', (value) => {
    expect(() => mongoPoolOptions({ MONGODB_POOL_MAX: value })).toThrow(
      'MONGODB_POOL_MAX must be a whole number from 1 to 100',
    )
  })
})
