import { afterEach, describe, expect, it, vi } from 'vitest'

import { getActiveAccount, invalidateActiveAccount } from '@/access/activeAccount'

const MONGO_ID = '665f1a2b3c4d5e6f7a8b9c0d'

function stubReq() {
  const find = vi.fn(async () => ({ docs: [{ id: MONGO_ID, role: 'publisher', disabled: false }] }))
  const req = {
    user: { id: MONGO_ID, collection: 'users' },
    payload: { find },
  } as never
  return { req, find }
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('getActiveAccount memoization (Mongo mode only)', () => {
  it('serves repeated checks in one request from a single users query', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const { req, find } = stubReq()
    const first = await getActiveAccount(req)
    const second = await getActiveAccount(req)
    const third = await getActiveAccount(req)
    expect(first?.role).toBe('publisher')
    expect(second).toEqual(first)
    expect(third).toEqual(first)
    expect(find).toHaveBeenCalledTimes(1)
  })

  it('refetches after invalidation in the same request', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const { req, find } = stubReq()
    await getActiveAccount(req)
    invalidateActiveAccount(req)
    await getActiveAccount(req)
    expect(find).toHaveBeenCalledTimes(2)
  })

  it('does not share the memo across requests', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const first = stubReq()
    const second = stubReq()
    await getActiveAccount(first.req)
    await getActiveAccount(second.req)
    expect(first.find).toHaveBeenCalledTimes(1)
    expect(second.find).toHaveBeenCalledTimes(1)
  })

  it('does not memoize a failed lookup', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const { req, find } = stubReq()
    find.mockRejectedValueOnce(new Error('connection reset'))
    await expect(getActiveAccount(req)).rejects.toThrow('connection reset')
    await expect(getActiveAccount(req)).resolves.toMatchObject({ role: 'publisher' })
    expect(find).toHaveBeenCalledTimes(2)
  })

  it('keeps the uncached path in Postgres mode', async () => {
    vi.stubEnv('PAYLOAD_DB', 'postgres')
    const { req, find } = stubReq()
    await getActiveAccount(req)
    await getActiveAccount(req)
    expect(find).toHaveBeenCalledTimes(2)
  })
})
