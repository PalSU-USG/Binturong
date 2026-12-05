import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it } from 'vitest'

import { staffSignInOrigin } from '@/auth/supabaseRequest'

const originalServerUrl = process.env.NEXT_PUBLIC_SERVER_URL
const originalNodeEnv = process.env.NODE_ENV

afterEach(() => {
  process.env.NEXT_PUBLIC_SERVER_URL = originalServerUrl
  ;(process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv
})

const makeRequest = (host: string) =>
  new NextRequest(`http://${host}/auth/google`, { headers: { host } })

describe('staffSignInOrigin', () => {
  it('accepts localhost and 127.0.0.1 on the same port in non-production', () => {
    process.env.NEXT_PUBLIC_SERVER_URL = 'http://localhost:3000'
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'development'

    expect(staffSignInOrigin(makeRequest('localhost:3000'))).toBe('http://localhost:3000')
    expect(staffSignInOrigin(makeRequest('127.0.0.1:3000'))).toBe('http://127.0.0.1:3000')
  })

  it('rejects different ports, non-loopback hosts, and loopback twin in production', () => {
    process.env.NEXT_PUBLIC_SERVER_URL = 'http://localhost:3000'
    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'development'

    expect(staffSignInOrigin(makeRequest('127.0.0.1:3001'))).toBeNull()
    expect(staffSignInOrigin(makeRequest('evil.example:3000'))).toBeNull()

    ;(process.env as Record<string, string | undefined>).NODE_ENV = 'production'
    expect(staffSignInOrigin(makeRequest('127.0.0.1:3000'))).toBeNull()
    expect(staffSignInOrigin(makeRequest('localhost:3000'))).toBe('http://localhost:3000')
  })
})
