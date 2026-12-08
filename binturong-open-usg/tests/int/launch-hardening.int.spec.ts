import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { describe, expect, it, vi } from 'vitest'

import { runAdvancedSearch } from '@/search/query'
import { protectAccountChange } from '@/collections/Users/hooks/protectAccounts'
import type { User } from '@/payload-types'

const dirname = path.dirname(fileURLToPath(import.meta.url))

describe('launch hardening regressions', () => {
  it('traces pdf-lib for Vercel standalone builds in next.config.ts', () => {
    const configText = fs.readFileSync(path.resolve(dirname, '../../next.config.ts'), 'utf8')
    expect(configText).toContain('outputFileTracingIncludes')
    expect(configText).toContain('pdf-lib')
  })

  it('treats advanced search olderThan as inclusive through end of day (23:59:59.999Z)', async () => {
    let capturedWhere: unknown = null
    const payload = {
      find: vi.fn(async (args: { where?: unknown }) => {
        capturedWhere = args.where
        return { docs: [], totalDocs: 0, page: 1, totalPages: 1 }
      }),
    } as never

    await runAdvancedSearch(payload, {
      q: 'budget',
      type: 'all',
      titleOnly: false,
      postedBy: [],
      order: 'relevance',
      page: 1,
      newerThan: '2026-12-08',
      olderThan: '2026-12-08',
    })

    const serialized = JSON.stringify(capturedWhere)
    expect(serialized).toContain('2026-12-08T23:59:59.999Z')
  })

  it('blocks non-admin staff from changing their own email to transfer an SSO seat', async () => {
    const editor: User = {
      id: 42,
      email: 'editor@psu.palawan.edu.ph',
      role: 'editor',
      disabled: false,
      authRevision: 1,
      collection: 'users',
      updatedAt: '2026-12-08T00:00:00.000Z',
      createdAt: '2026-12-08T00:00:00.000Z',
    }
    const req = {
      user: editor,
      context: {},
      transactionID: 1,
      payload: {
        find: vi.fn(async () => ({ docs: [editor] })),
        findByID: vi.fn(async () => editor),
        db: {
          sessions: { 1: { db: { execute: vi.fn(async () => undefined) } } },
          drizzle: { execute: vi.fn(async () => undefined) },
        },
      },
    } as never

    // Self-updating name stays allowed
    await expect(
      protectAccountChange({
        data: { name: 'Updated Editor Name' },
        originalDoc: editor,
        operation: 'update',
        req,
      } as never),
    ).resolves.toBeDefined()

    // Self-updating email is forbidden for editor/publisher
    await expect(
      protectAccountChange({
        data: { email: 'other-student@psu.palawan.edu.ph' },
        originalDoc: editor,
        operation: 'update',
        req,
      } as never),
    ).rejects.toThrow(/permission/i)
  })
})
