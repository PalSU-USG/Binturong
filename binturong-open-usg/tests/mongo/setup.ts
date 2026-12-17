import { mkdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MongoClient } from 'mongodb'

// Mongo-mode test bootstrap (Vitest setup). Hard requirements, by design:
// - PAYLOAD_DB must be exactly "mongodb" (the test:mongodb script sets it).
// - Target is ALWAYS the local single-node replica set database
//   `binturong_mongo_test` — this setup refuses Atlas/hosted URIs and refuses
//   the seeded prototype database, then drops/recreates the test database so
//   every run starts empty, exactly like the Postgres test database flow.
const TEST_DB = 'binturong_mongo_test'
const LOCAL_URL = `mongodb://127.0.0.1:27017/${TEST_DB}?replicaSet=rs0`

if (process.env.PAYLOAD_DB?.trim().toLowerCase() !== 'mongodb') {
  throw new Error('Mongo test suite requires PAYLOAD_DB=mongodb (use: npm run test:mongodb)')
}
const existingDatabaseUrl = process.env.DATABASE_URL?.trim()
if (
  existingDatabaseUrl &&
  /^mongodb(\+srv)?:\/\//i.test(existingDatabaseUrl) &&
  existingDatabaseUrl !== LOCAL_URL
) {
  throw new Error(
    'Mongo test suite refuses hosted Mongo via DATABASE_URL; it always uses the local replica set',
  )
}
if (process.env.MONGODB_URI) {
  throw new Error(
    'Mongo test suite refuses hosted Mongo via MONGODB_URI; it always uses the local replica set',
  )
}
process.env.MONGODB_SCOPE = 'local'
process.env.DATABASE_URL = LOCAL_URL
delete process.env.MONGODB_URI
delete process.env.MONGODB_URL
delete process.env.MONGO_URI

// Shared non-DB secrets (PAYLOAD_SECRET etc.) come from the test env file,
// mirroring how the Postgres suite loads .env.test. The DB vars above always
// win: this suite never inherits a hosted Mongo URI from .env.
{
  const hereDir = dirname(fileURLToPath(import.meta.url))
  const candidates = [
    resolve(hereDir, '../../.env.mongo.test'),
    resolve(hereDir, '../../.env.test'),
  ]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
      if (!m) continue
      const [, key, raw] = m
      if (['DATABASE_URL', 'MONGODB_URI', 'MONGO_URI', 'PAYLOAD_DB'].includes(key)) continue
      if (!process.env[key]) process.env[key] = raw.trim()
    }
    break
  }
}

const here = dirname(fileURLToPath(import.meta.url))
void here
const passwordFile = resolve(here, '../../../tmp/opencode/proto-admin-password.txt')
const fallbackPasswordFile = '/tmp/opencode/proto-admin-password.txt'
const pwPath = existsSync(passwordFile) ? passwordFile : fallbackPasswordFile
// Self-sufficient: if the earlier probe password file is gone (tmp cleanup),
// generate a fresh test-only password and persist it (0600, /tmp only).
if (!existsSync(pwPath)) {
  const { randomBytes } = await import('node:crypto')
  const generated = randomBytes(18).toString('hex')
  const { writeFileSync } = await import('node:fs')
  writeFileSync(pwPath, `mongo-test-admin@example.com\n${generated}\n`, { mode: 0o600 })
}
export const seededAdminPassword = readFileSync(pwPath, 'utf8').split('\n')[1]?.trim()

export async function resetMongoTestDatabase(): Promise<void> {
  const client = new MongoClient(LOCAL_URL, { serverSelectionTimeoutMS: 15000 })
  try {
    await client.connect()
    await client.db(TEST_DB).dropDatabase()
    // Wait until the (re)created database is visible on the primary so the next
    // spec file's Payload boot cannot race a lagging catalog view.
    for (let i = 0; i < 40; i++) {
      const names = (await client.db().admin().listDatabases()).databases.map((d) => d.name)
      if (!names.includes(TEST_DB)) break
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
  } finally {
    await client.close().catch(() => {})
  }
}

export async function seedMongoAdmin(): Promise<string> {
  // Create the admin through Payload's own first-account path so credentials,
  // sessions, and indexing match production-created accounts exactly.
  const { commitTransaction, createLocalReq, getPayload, initTransaction, killTransaction } =
    await import('payload')
  const { createFirstSuperAdmin } = await import('../../src/collections/Users/bootstrap')
  const { default: config } = await import('../../src/payload.config.js')

  // NOTE: getPayload caches one instance per process and destroy() disconnects
  // the shared mongoose client. Seed through the SAME cached instance the specs
  // will use (via helpers.loadPayload) and never destroy between seed and tests.
  const { loadPayload } = await import('./helpers')
  for (let attempt = 0; ; attempt++) {
    const payload = await loadPayload()
    try {
      const existing = await payload.find({
        collection: 'users',
        where: { email: { equals: 'mongo-test-admin@example.com' } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
      if (existing.docs[0]) return String(existing.docs[0].id)
      const req = await createLocalReq({}, payload)
      await initTransaction(req)
      try {
        const account = await createFirstSuperAdmin(req, {
          email: 'mongo-test-admin@example.com',
          name: 'Mongo Test Admin',
          password: seededAdminPassword!,
        })
        await commitTransaction(req)
        return String(account.id)
      } catch (error) {
        await killTransaction(req)
        throw error
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (!/catalog changes|please retry|IX lock|WriteConflict/i.test(message) || attempt >= 4) {
        throw error
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)))
    }
  }
}

// Ensure the password file directory exists for later steps that reuse it.
mkdirSync('/tmp/opencode', { recursive: true })
