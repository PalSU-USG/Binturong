import {
  commitTransaction,
  createLocalReq,
  initTransaction,
  killTransaction,
  type Payload,
} from 'payload'
import { beforeAll, describe, expect, it } from 'vitest'

import { createFirstSuperAdmin } from '../../src/collections/Users/bootstrap'
import { loadPayload, withMongoRetry } from './helpers'
import { resetMongoTestDatabase } from './setup'

const password = 'first-admin-mongo-password'

describe('MongoDB first super-admin creation', () => {
  let payload: Payload

  beforeAll(async () => {
    await resetMongoTestDatabase()
    payload = await loadPayload()
  }, 180_000)

  async function attempt(email: string, apply: boolean) {
    return withMongoRetry(`first-admin:${email}:${apply}`, async () => {
      const req = await createLocalReq({}, payload)
      try {
        await initTransaction(req)
        const account = await createFirstSuperAdmin(req, {
          email,
          name: 'First Admin',
          password,
        })
        if (apply) await commitTransaction(req)
        else await killTransaction(req)
        return account
      } catch (error) {
        await killTransaction(req).catch(() => undefined)
        throw error
      }
    })
  }

  it('rolls back a dry run without creating an account', async () => {
    const account = await attempt('first-admin-dry@example.invalid', false)
    expect(account.email).toBe('first-admin-dry@example.invalid')
    expect(account.role).toBe('super_admin')
    const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
    expect(totalDocs).toBe(0)
  })

  it('creates the first super-admin and signs in with its password', async () => {
    const account = await attempt('first-admin@example.invalid', true)
    expect(account.role).toBe('super_admin')
    expect(account.disabled).toBe(false)
    const login = await payload.login({
      collection: 'users',
      data: { email: 'first-admin@example.invalid', password },
    })
    expect(login.token).toBeTruthy()
    expect(String(login.user?.id)).toBe(String(account.id))
  })

  it('refuses a second first-account creation', async () => {
    await expect(attempt('first-admin-second@example.invalid', true)).rejects.toThrow(
      'Accounts already exist',
    )
  })
})
