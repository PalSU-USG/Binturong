import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

// Seam: Payload config database-mode selection at process start.
// Bug (production, dpl_2GzkXEEu): the build ran with --mongodb --atlas (wrapper
// set PAYLOAD_DB for the build process only), but Vercel serverless functions
// re-evaluate the config with project env where PAYLOAD_DB is unset, so the
// runtime silently fell back to Postgres while static pages came from Atlas.
// Expected: in a Vercel runtime (VERCEL_ENV set) with MONGODB_URI present and
// PAYLOAD_DB unset, MongoDB mode is selected; locally, unset stays Postgres.
describe('dev database mode selection (config/env boundary)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  async function adapterNameFor(env: Record<string, string | undefined>) {
    for (const [k, v] of Object.entries(env)) {
      if (v === undefined) vi.stubEnv(k, '')
      else vi.stubEnv(k, v)
    }
    vi.stubEnv('PAYLOAD_SECRET', 'synthetic-mode-selection-secret')
    vi.resetModules()
    const { default: config } = await import('../../src/payload.config.js')
    const sanitized = await config
    return (sanitized as { db?: { name?: string } }).db?.name
  }

  it('selects MongoDB in a Vercel runtime with MONGODB_URI and no PAYLOAD_DB', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: 'production',
      PAYLOAD_DB: undefined,
      MONGODB_SCOPE: undefined,
      MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.net/binturong_mongo_proto',
      MONGODB_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('mongoose')
  })

  it('selects MongoDB in a Vercel preview runtime with only MONGO_URI (template name)', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: 'preview',
      PAYLOAD_DB: undefined,
      MONGODB_SCOPE: undefined,
      MONGODB_URI: undefined,
      MONGO_URI: 'mongodb+srv://user:pass@cluster0.example.net/binturong_mongo_proto',
      MONGODB_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('mongoose')
  })

  it('selects MongoDB in a Vercel runtime with only MONGODB_URL', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: 'production',
      PAYLOAD_DB: undefined,
      MONGODB_SCOPE: undefined,
      MONGODB_URI: undefined,
      MONGO_URI: undefined,
      MONGODB_URL: 'mongodb://127.0.0.1:27017/binturong_mongo_proto?replicaSet=rs0',
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('mongoose')
  })

  it('fails clearly when MongoDB mode has no connection string at all', async () => {
    await expect(
      adapterNameFor({
        VERCEL_ENV: undefined,
        PAYLOAD_DB: 'mongodb',
        MONGODB_SCOPE: undefined,
        MONGODB_URI: undefined,
        MONGO_URI: undefined,
        MONGODB_URL: undefined,
        DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
      }),
    ).rejects.toThrow(/no MongoDB connection string/i)
  })

  it('keeps Postgres locally when PAYLOAD_DB is unset (no accidental flip)', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: undefined,
      PAYLOAD_DB: undefined,
      MONGODB_SCOPE: undefined,
      MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.net/binturong_mongo_proto',
      MONGODB_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('postgres')
  })

  it('honors explicit PAYLOAD_DB=mongodb locally', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: undefined,
      PAYLOAD_DB: 'mongodb',
      MONGODB_SCOPE: 'local',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.net/binturong_mongo_proto',
      MONGODB_URL: 'mongodb://127.0.0.1:27017/binturong_mongo_test?replicaSet=rs0',
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('mongoose')
  })

  it('honors explicit PAYLOAD_DB=postgres even in a Vercel runtime', async () => {
    const name = await adapterNameFor({
      VERCEL_ENV: 'production',
      PAYLOAD_DB: 'postgres',
      MONGODB_SCOPE: undefined,
      MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.net/binturong_mongo_proto',
      MONGODB_URL: undefined,
      DATABASE_URL: 'postgresql://postgres:pass@127.0.0.1:55322/binturong_test',
    })
    expect(name).toBe('postgres')
  })
})
