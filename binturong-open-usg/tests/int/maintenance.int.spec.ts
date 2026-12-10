import { NextRequest } from 'next/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { proxy } from '@/proxy'

const request = (path: string, method = 'GET') =>
  new NextRequest(new URL(path, 'http://localhost:3000'), { method })

afterEach(() => vi.unstubAllEnvs())

describe('maintenance mode', () => {
  it.each(['/', '/search', '/admin', '/sitemap.xml'])('shows a non-cacheable maintenance page at %s', async (path) => {
    vi.stubEnv('MAINTENANCE_MODE', '1')
    const response = await proxy(request(path))
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('retry-after')).toBe('300')
    expect(await response.text()).toContain('<h1>Site maintenance</h1>')
  })

  it('returns JSON for API writes and no body for HEAD', async () => {
    vi.stubEnv('MAINTENANCE_MODE', '1')
    const api = await proxy(request('/api/posts', 'POST'))
    expect(api.status).toBe(503)
    expect(await api.json()).toEqual({ error: 'Site maintenance' })
    const head = await proxy(request('/', 'HEAD'))
    expect(head.status).toBe(503)
    expect(await head.text()).toBe('')
  })

  it.each(['1\n', ' 1\r\n'])('trims trailing whitespace or newlines on MAINTENANCE_MODE=%j', async (flag) => {
    vi.stubEnv('MAINTENANCE_MODE', flag)
    const response = await proxy(request('/'))
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('no-store')
  })

  it.each([undefined, '0', 'false'])('passes requests through when the flag is %s', async (flag) => {
    vi.stubEnv('MAINTENANCE_MODE', flag)
    expect((await proxy(request('/'))).headers.get('x-middleware-next')).toBe('1')
  })

  it.each(['/brand/usg-emblem.png', '/brand/campus-gate.png'])(
    'allows fetching the maintenance illustration at %s',
    async (path) => {
      vi.stubEnv('MAINTENANCE_MODE', '1')
      for (const method of ['GET', 'HEAD']) {
        expect((await proxy(request(path, method))).headers.get('x-middleware-next')).toBe('1')
      }
      expect((await proxy(request(path, 'POST'))).status).toBe(503)
    },
  )
})
