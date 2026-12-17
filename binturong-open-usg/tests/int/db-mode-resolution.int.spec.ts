import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, relative } from 'node:path'

import { describe, expect, it } from 'vitest'

import { isMongoMode, resolveMongoConfig } from '@/db/mode'

// Seam: Mongo connection-string resolution at the env boundary (src/db/mode.ts).
// Invariant (commit 6c1fbad): Mongo mode with no usable connection string
// fails clearly at startup instead of handing mongoose a garbage URL.
describe('resolveMongoConfig blank URI handling', () => {
  it('fails clearly when the only Mongo URI is whitespace', () => {
    expect(() => resolveMongoConfig({ PAYLOAD_DB: 'mongodb', MONGODB_URI: '   ' })).toThrow(
      /no MongoDB connection string/i,
    )
  })

  it('skips a blank MONGODB_URI and uses the next valid candidate', () => {
    const { mongoURL } = resolveMongoConfig({
      PAYLOAD_DB: 'mongodb',
      MONGODB_URI: '  ',
      DATABASE_URL: 'mongodb+srv://user:pass@cluster0.example.net/',
    })
    expect(mongoURL).toBeDefined()
    expect(new URL(mongoURL!).pathname).toBe('/binturong_mongo_proto')
  })

  it('fails clearly when the only Mongo URI is garbage, not a MongoDB URL', () => {
    expect(() => resolveMongoConfig({ PAYLOAD_DB: 'mongodb', MONGODB_URI: 'not-a-url' })).toThrow(
      /no MongoDB connection string/i,
    )
  })

  it('fails clearly on a garbage DATABASE_URL in local scope instead of using the default', () => {
    expect(() =>
      resolveMongoConfig({
        PAYLOAD_DB: 'mongodb',
        MONGODB_SCOPE: 'local',
        DATABASE_URL: 'not-a-url',
      }),
    ).toThrow(/no MongoDB connection string/i)
  })

  it('accepts a multi-host Mongo URI that the URL parser rejects', () => {
    const uri = 'mongodb://host-a:27017,host-b:27017/db?replicaSet=rs0'
    expect(() => resolveMongoConfig({ PAYLOAD_DB: 'mongodb', MONGODB_URI: uri })).not.toThrow()
    expect(resolveMongoConfig({ PAYLOAD_DB: 'mongodb', MONGODB_URI: uri }).mongoURL).toBe(uri)
  })

  it('resolves the canonical mode for every env combination', () => {
    expect(isMongoMode({ PAYLOAD_DB: ' MongoDB ' })).toBe(true)
    expect(
      isMongoMode({ PAYLOAD_DB: 'postgres', VERCEL_ENV: 'production', MONGODB_URI: 'x' }),
    ).toBe(false)
    expect(isMongoMode({ VERCEL_ENV: 'production', MONGODB_URI: 'mongodb://host/db' })).toBe(true)
    expect(isMongoMode({ VERCEL_ENV: 'production', DATABASE_URL: 'mongodb://host/db' })).toBe(true)
    expect(isMongoMode({ MONGODB_URI: 'mongodb://host/db' })).toBe(false)
    expect(isMongoMode({})).toBe(false)
  })

  it('leaves no inline PAYLOAD_DB checks outside the canonical helper and config', () => {
    const srcDir = fileURLToPath(new URL('../../src', import.meta.url))
    const allowed = new Set(['db/mode.ts', 'payload.config.ts'])
    const offenders: string[] = []
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) walk(full)
        else if (/\.(ts|tsx)$/.test(entry.name)) {
          const rel = relative(srcDir, full)
          if (!allowed.has(rel) && /PAYLOAD_DB/.test(readFileSync(full, 'utf8')))
            offenders.push(rel)
        }
      }
    }
    walk(srcDir)
    expect(offenders).toEqual([])
  })

  it('local scope falls back to the replica-set default when DATABASE_URL is blank', () => {
    const { mongoURL } = resolveMongoConfig({
      PAYLOAD_DB: 'mongodb',
      MONGODB_SCOPE: 'local',
      DATABASE_URL: '  ',
    })
    expect(mongoURL).toBe('mongodb://127.0.0.1:27017/binturong_mongo_proto?replicaSet=rs0')
  })
})
