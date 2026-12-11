import { afterEach, describe, expect, it, vi } from 'vitest'

import { populateAuthors } from '@/collections/Posts/hooks/populateAuthors'

const ID_A = '665f1a2b3c4d5e6f7a8b9c0d'
const ID_B = '665f1a2b3c4d5e6f7a8b9c0e'
const ID_MISSING = '665f1a2b3c4d5e6f7a8b9c0f'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('populateAuthors', () => {
  it('loads authors in one batched find in Mongo mode, preserving order and duplicates', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const find = vi.fn(async () => ({
      docs: [
        { id: ID_A, name: 'Author A' },
        { id: ID_B, name: 'Author B' },
      ],
    }))
    const findByID = vi.fn(async () => {
      throw new Error('findByID must not be used in Mongo mode')
    })
    const doc = { authors: [ID_A, ID_MISSING, { id: ID_B }, ID_A] } as never
    const result = await populateAuthors({ doc, req: { payload: { find, findByID } } } as never)
    expect(find).toHaveBeenCalledTimes(1)
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: [ID_A, ID_MISSING, ID_B] } },
        // Author privacy boundary: only the name field leaves the users collection.
        select: { name: true },
      }),
    )
    expect(findByID).not.toHaveBeenCalled()
    expect((result as { populatedAuthors: unknown }).populatedAuthors).toEqual([
      { id: ID_A, name: 'Author A' },
      { id: ID_B, name: 'Author B' },
      { id: ID_A, name: 'Author A' },
    ])
  })

  it('keeps the per-author loop in Postgres mode', async () => {
    vi.stubEnv('PAYLOAD_DB', 'postgres')
    const find = vi.fn(async () => ({ docs: [] }))
    const findByID = vi.fn(async ({ id }: { id: string }) =>
      id === ID_MISSING ? null : { id, name: `Author ${String(id)}` },
    )
    const doc = { authors: [ID_A, ID_MISSING, ID_B] } as never
    const result = await populateAuthors({ doc, req: { payload: { find, findByID } } } as never)
    expect(find).not.toHaveBeenCalled()
    expect(findByID).toHaveBeenCalledTimes(3)
    expect((result as { populatedAuthors: unknown }).populatedAuthors).toEqual([
      { id: ID_A, name: `Author ${ID_A}` },
      { id: ID_B, name: `Author ${ID_B}` },
    ])
  })
})
