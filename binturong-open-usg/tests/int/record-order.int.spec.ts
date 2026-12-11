import { afterEach, describe, expect, it, vi } from 'vitest'

import { compareListedRows } from '@/records/recordQueries'

const row = (id: string | number) =>
  ({
    id,
    collection: 'issuances',
    publishedAt: '2026-01-01T00:00:00.000Z',
  }) as never

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('compareListedRows id tie-break', () => {
  it('orders_postgres_ids_numerically_descending_not_lexicographically', () => {
    vi.stubEnv('PAYLOAD_DB', 'postgres')
    const sorted = [row(99), row(100), row(9)].sort(compareListedRows)
    expect(sorted.map((r) => (r as { id: number }).id)).toEqual([100, 99, 9])
  })

  it('orders_mongo_object_ids_lexicographically_descending', () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const low = '665f1a2b3c4d5e6f7a8b9c0d'
    const high = '665f1a2b3c4d5e6f7a8b9c0e'
    const sorted = [row(low), row(high)].sort(compareListedRows)
    expect(sorted.map((r) => (r as { id: string }).id)).toEqual([high, low])
  })
})
