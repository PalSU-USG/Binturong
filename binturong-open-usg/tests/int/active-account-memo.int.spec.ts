import { afterEach, describe, expect, it, vi } from 'vitest'

import { getActiveAccount, invalidateActiveAccount } from '@/access/activeAccount'
import { Users } from '@/collections/Users'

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

  it('does not serve a cached account after the request user changes', async () => {
    vi.stubEnv('PAYLOAD_DB', 'mongodb')
    const otherID = '665f1a2b3c4d5e6f7a8b9c0e'
    const find = vi
      .fn()
      .mockResolvedValueOnce({ docs: [{ id: MONGO_ID, role: 'publisher', disabled: false }] })
      .mockResolvedValueOnce({ docs: [{ id: otherID, role: 'editor', disabled: false }] })
    const req = {
      user: { id: MONGO_ID, collection: 'users' },
      payload: { find },
    } as never
    await expect(getActiveAccount(req)).resolves.toMatchObject({ role: 'publisher' })
    ;(req as { user: { id: string } }).user.id = otherID
    await expect(getActiveAccount(req)).resolves.toMatchObject({ id: otherID, role: 'editor' })
    expect(find).toHaveBeenCalledTimes(2)
  })

  it('keeps the uncached path in Postgres mode', async () => {
    vi.stubEnv('PAYLOAD_DB', 'postgres')
    const { req, find } = stubReq()
    await getActiveAccount(req)
    await getActiveAccount(req)
    expect(find).toHaveBeenCalledTimes(2)
  })

  it('registers memo invalidation on Users write hooks', () => {
    const hookNames = (hooks: unknown) =>
      (Array.isArray(hooks) ? hooks : []).map((hook) =>
        typeof hook === 'function' ? hook.name : '',
      )
    expect(hookNames(Users.hooks?.afterChange)).toContain('invalidateAccountAfterChange')
    expect(hookNames(Users.hooks?.afterDelete)).toContain('invalidateAccountAfterDelete')
  })
})
