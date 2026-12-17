// MongoDB index provisioner for this app's Atlas/local collections.
//
// Payload's Mongo adapter builds config-declared indexes asynchronously
// (autoIndex) and never drops stale ones, so indexes that queries need
// but field config does not declare must be created explicitly. This
// script is the explicit step: idempotent, safe to re-run, and it
// reports duplicate slugs instead of failing obscurely when a unique
// slug index cannot build over existing duplicate data.
//
// Usage (server-only env, never commit a real URI):
//   MONGODB_URI=mongodb+srv://... node scripts/mongo-indexes.mjs
//   MONGODB_URI=... node scripts/mongo-indexes.mjs --dry-run
// URI candidates in order: MONGODB_URI, then a mongodb:// DATABASE_URL.
// The database is taken from MONGODB_DB, else the URI path, else the
// prototype default used by payload.config.ts.
import { MongoClient } from 'mongodb'
import { pathToFileURL } from 'node:url'

// Payload's Mongo adapter appends a -createdAt fallback sort to any sort
// whose fields are not unique, so every sort-serving compound ends with
// createdAt:-1 to match the shape the adapter actually runs.
const PUBLISHED_SORT = { _status: 1, publishedAt: -1, _id: -1, createdAt: -1 }
const publishedTail = { publishedAt: -1, _id: -1, createdAt: -1 }

// Versions collections read by the admin dashboard (draft lists and counts)
// and the version history drawer. Payload only auto-creates single-field
// indexes on them, so every compound a query needs is declared here.
// (Mongoose pluralizes "_people_versions" to itself, unlike "people".)
const VERSION_COLLECTIONS = [
  '_latest_updates_versions',
  '_student_services_versions',
  '_general_activities_versions',
  '_issuances_versions',
  '_reports_versions',
  '_people_versions',
  '_offices_versions',
  '_organizations_versions',
  '_academic-years_versions',
]

// Domain records whose recent transitions the dashboard lists.
const DOMAIN_COLLECTIONS = [
  'organizations',
  'academic-years',
  'offices',
  'peoples',
  'general_activities',
  'issuances',
  'reports',
]

export const INDEX_PLAN = [
  // Records and public listings sort by publishedAt under a status filter.
  { collection: 'latest_updates', keys: PUBLISHED_SORT },
  { collection: 'latest_updates', keys: publishedTail },
  { collection: 'student_services', keys: PUBLISHED_SORT },
  { collection: 'student_services', keys: publishedTail },
  { collection: 'general_activities', keys: { _status: 1, eventDate: 1, _id: 1, createdAt: -1 } },
  {
    collection: 'general_activities',
    keys: { _status: 1, academicYear: 1, eventDate: -1, _id: -1, createdAt: -1 },
  },
  // The no-year activities listing sorts the same way without the
  // academicYear equality; the scoped compound above cannot serve it
  // because the adapter's -createdAt tail needs matching directions.
  {
    collection: 'general_activities',
    keys: { _status: 1, eventDate: -1, _id: -1, createdAt: -1 },
  },
  { collection: 'general_activities', keys: PUBLISHED_SORT },
  // Issuances/reports also list with no second filter: the scoped compounds
  // below cannot serve that sort, so the generic published sort is needed.
  { collection: 'issuances', keys: PUBLISHED_SORT },
  {
    collection: 'issuances',
    keys: { _status: 1, academicYear: 1, ...publishedTail },
  },
  {
    collection: 'issuances',
    keys: { _status: 1, organization: 1, ...publishedTail },
  },
  { collection: 'issuances', keys: { _status: 1, type: 1, ...publishedTail } },
  { collection: 'reports', keys: PUBLISHED_SORT },
  { collection: 'reports', keys: { _status: 1, academicYear: 1, ...publishedTail } },
  { collection: 'reports', keys: { _status: 1, type: 1, ...publishedTail } },
  { collection: 'reports', keys: { _status: 1, organization: 1, ...publishedTail } },
  // Government and people listings sort by name under status/scope filters.
  { collection: 'peoples', keys: { _status: 1, name: 1, createdAt: -1 } },
  { collection: 'peoples', keys: { _status: 1, 'terms.office': 1, name: 1, createdAt: -1 } },
  { collection: 'offices', keys: { _status: 1, organization: 1, name: 1, createdAt: -1 } },
  { collection: 'offices', keys: { _status: 1, parent: 1, name: 1, createdAt: -1 } },
  // Branch scope queries take the adapter default (-createdAt) sort.
  { collection: 'offices', keys: { _status: 1, branch: 1, createdAt: -1 } },
  { collection: 'organizations', keys: { _status: 1, name: 1, createdAt: -1 } },
  { collection: 'organizations', keys: { _status: 1, kind: 1, name: 1, createdAt: -1 } },
  // listAcademicYears sorts -startDate, -label: both directions must match.
  { collection: 'academic-years', keys: { _status: 1, startDate: -1, label: -1, createdAt: -1 } },
  // Search access and result ordering both key off the polymorphic doc.
  { collection: 'searches', keys: { 'doc.relationTo': 1, 'doc.value': 1 } },
  { collection: 'searches', keys: { 'doc.relationTo': 1, sortAt: -1, _id: -1, createdAt: -1 } },
  { collection: 'searches', keys: { sortAt: -1, _id: -1, createdAt: -1 } },
  { collection: 'searches', keys: { publishedAt: -1, _id: -1, createdAt: -1 } },
  // Document cleanup and dashboard filters.
  { collection: 'documents', keys: { state: 1, updatedAt: -1, createdAt: -1 } },
  { collection: 'documents', keys: { uploadActor: 1, state: 1, uploadExpiresAt: 1 } },
  // Admin draft/version lookups scope by parent, then [-updatedAt, -createdAt].
  ...VERSION_COLLECTIONS.map((collection) => ({
    collection,
    keys: { parent: 1, updatedAt: -1, createdAt: -1, _id: -1 },
  })),
  // Dashboard "recent changes" sorts domain records by transition time; the
  // adapter appends its -createdAt fallback sort.
  ...DOMAIN_COLLECTIONS.map((collection) => ({
    collection,
    keys: { 'lastTransition.at': -1, createdAt: -1 },
  })),
  // Dashboard draft lists read versions with latest: true, sorted
  // [-updatedAt, -createdAt]. The second compound serves lastEditedBy filters
  // ("my drafts"); the first still serves their sort as a prefix. The third
  // serves the publisher's oldest-first queue (updatedAt ascending plus the
  // adapter's -createdAt fallback), which a backward scan of the descending
  // compounds cannot satisfy (createdAt would come out ascending).
  ...VERSION_COLLECTIONS.flatMap((collection) => [
    {
      collection,
      keys: { latest: 1, 'version._status': 1, updatedAt: -1, createdAt: -1 },
    },
    {
      collection,
      keys: {
        latest: 1,
        'version._status': 1,
        'version.lastEditedBy': 1,
        updatedAt: -1,
        createdAt: -1,
      },
    },
    {
      collection,
      keys: { latest: 1, 'version._status': 1, updatedAt: 1, createdAt: -1 },
    },
  ]),
]

const SLUG_COLLECTIONS = [
  'latest_updates',
  'student_services',
  'general_activities',
  'topics',
  'issuances',
  'reports',
  'peoples',
  'offices',
  'organizations',
  'academic-years',
]

const sameKeys = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export async function findDuplicateSlugs(db) {
  const names = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
  )
  const duplicates = {}
  for (const collection of SLUG_COLLECTIONS) {
    if (!names.has(collection)) continue
    const groups = await db
      .collection(collection)
      .aggregate([
        // $exists includes slug:null; a sparse unique index indexes nulls,
        // so repeated nulls block the build exactly like repeated strings.
        { $match: { slug: { $exists: true } } },
        { $group: { _id: '$slug', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ])
      .toArray()
    if (groups.length > 0)
      duplicates[collection] = groups.map((g) => ({ slug: g._id, count: g.count }))
  }
  return duplicates
}

export async function ensureMongoIndexes(db, { dryRun = false } = {}) {
  const report = { dryRun, created: [], existing: [], skipped: [], duplicateSlugs: {} }
  const names = new Set(
    (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
  )
  report.duplicateSlugs = await findDuplicateSlugs(db)

  const plan = [...INDEX_PLAN]
  for (const collection of SLUG_COLLECTIONS) {
    // A unique slug index cannot build over existing duplicates, and the
    // adapter's silent async failure is how those duplicates stayed hidden.
    if (report.duplicateSlugs[collection]?.length)
      report.skipped.push(`${collection}.slug (unique): duplicate slugs present`)
    else plan.push({ collection, keys: { slug: 1 }, options: { unique: true, sparse: true } })
  }

  for (const { collection, keys, options } of plan) {
    const label = `${collection} ${JSON.stringify(keys)}${options?.unique ? ' unique' : ''}`
    if (!names.has(collection)) {
      report.skipped.push(`${label}: collection missing`)
      continue
    }
    const existing = await db.collection(collection).indexes()
    // A non-unique index on the same keys does not satisfy a unique plan
    // entry; falling through lets createIndex report the conflict.
    if (
      existing.some((idx) => sameKeys(idx.key, keys) && (!options?.unique || idx.unique === true))
    ) {
      report.existing.push(label)
      continue
    }
    if (dryRun) {
      report.created.push(`${label} (dry-run)`)
      continue
    }
    try {
      await db.collection(collection).createIndex(keys, options ?? {})
      report.created.push(label)
    } catch (error) {
      if (error?.code === 85 || /IndexOptionsConflict|already exists/i.test(String(error?.message)))
        report.skipped.push(`${label}: conflicting index exists`)
      else throw error
    }
  }
  return report
}

async function main() {
  const dryRun = process.argv.includes('--dry-run')
  const databaseUrl = process.env.DATABASE_URL?.trim()
  const uri =
    process.env.MONGODB_URI ||
    (databaseUrl && /^mongodb(\+srv)?:\/\//i.test(databaseUrl) ? databaseUrl : undefined)
  if (!uri) {
    console.error(
      'mongo-indexes: set MONGODB_URI (Atlas) or DATABASE_URL to a mongodb:// connection string. Refusing to guess a server.',
    )
    process.exit(2)
  }
  const client = new MongoClient(uri)
  await client.connect()
  try {
    const fromUri = new URL(uri).pathname.replace(/^\//, '')
    const db = client.db(
      process.env.MONGODB_DB || (fromUri && fromUri !== 'test' ? fromUri : 'binturong_mongo_proto'),
    )
    const report = await ensureMongoIndexes(db, { dryRun })
    console.log(`database: ${db.databaseName}${dryRun ? ' (dry-run, nothing written)' : ''}`)
    for (const [collection, groups] of Object.entries(report.duplicateSlugs))
      console.log(`duplicate slugs in ${collection}: ${JSON.stringify(groups)}`)
    report.created.forEach((line) => console.log(`created: ${line}`))
    report.existing.forEach((line) => console.log(`exists:  ${line}`))
    report.skipped.forEach((line) => console.log(`skipped: ${line}`))
    console.log(
      `done: ${report.created.length} created/planned, ${report.existing.length} existing, ${report.skipped.length} skipped`,
    )
  } finally {
    await client.close()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
