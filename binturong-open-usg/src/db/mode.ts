type Env = Record<string, string | undefined>

// Dual-database modes (runtime-exclusive; restart to switch):
// - PAYLOAD_DB=mongodb -> MongoDB mode (opt-in via dev:mongodb /
//   build:mongodb scripts). URL precedence: MONGODB_URI (Atlas SRV), then
//   DATABASE_URL when it is a MongoDB connection string; local scope
//   falls back to the single-node replica set default.
// - otherwise -> Postgres mode (default; Supabase Postgres).
// Deployment exception: the Vercel build wrapper sets PAYLOAD_DB only for
// the build process; serverless functions re-evaluate this with project
// env. So in a Vercel runtime (VERCEL_ENV set) with a MongoDB connection
// string present (MONGODB_URI or a mongodb:// DATABASE_URL) and
// PAYLOAD_DB unset, MongoDB mode is selected. Explicit PAYLOAD_DB
// always wins; local unset stays Postgres (URI presence alone never
// flips local dev).
const isMongoConnectionString = (value: string | undefined) =>
  /^mongodb(\+srv)?:\/\//i.test(value?.trim() || '')
function computeMode(env: Env) {
  const payloadDB = env.PAYLOAD_DB?.trim().toLowerCase()
  const mongoMode =
    payloadDB === 'mongodb' ||
    (payloadDB !== 'postgres' &&
      Boolean(env.VERCEL_ENV) &&
      Boolean(env.MONGODB_URI?.trim() || isMongoConnectionString(env.DATABASE_URL)))
  // MONGODB_SCOPE=local forces the local replica set even when a URI is set
  // (dev:mongodb defaults to local; Atlas requires an explicit scope change).
  const mongoScopeLocal = env.MONGODB_SCOPE?.trim().toLowerCase() === 'local'
  return { mongoMode, mongoScopeLocal }
}

export function isMongoMode(env: Env = process.env): boolean {
  return computeMode(env).mongoMode
}

// Atlas SRV URIs often carry no database path; mongoose would default to
// `test`. Inject the prototype database name into the path when missing.
const withDatabase = (raw: string | undefined): string | undefined => {
  if (!raw) return raw
  try {
    const u = new URL(raw)
    if (!u.pathname || u.pathname === '/') u.pathname = '/binturong_mongo_proto'
    return u.toString()
  } catch {
    return raw
  }
}

// Blank candidates (unset, empty, or whitespace-only) never win: the next
// configured name applies, and a blank-only set stays undefined so the
// clear missing-URI error below fires instead of a garbage URL reaching
// mongoose.
const firstConfiguredUrl = (env: Env, names: readonly string[]): string | undefined =>
  names.map((name) => env[name]?.trim() || undefined).find((value) => value !== undefined)

// The URL parser rejects comma-separated multi-host URIs that mongoose
// accepts, so those pass on shape alone instead of a successful parse.
const isUsableMongoUrl = (value: string): boolean => {
  if (!/^mongodb(\+srv)?:\/\/.+/i.test(value)) return false
  try {
    new URL(value)
    return true
  } catch {
    return value.includes(',')
  }
}

export function resolveMongoConfig(env: Env = process.env) {
  const { mongoMode, mongoScopeLocal } = computeMode(env)
  // Local scope: honor an explicit mongodb:// DATABASE_URL (tests point it
  // at the throwaway test database); a Postgres DATABASE_URL is ignored so
  // the seeded prototype default still applies.
  const databaseUrl = env.DATABASE_URL?.trim() || undefined
  const localCandidate =
    databaseUrl && !/^postgres(ql)?:\/\//i.test(databaseUrl) ? databaseUrl : undefined
  const candidate = mongoScopeLocal
    ? localCandidate
    : firstConfiguredUrl(env, ['MONGODB_URI', 'DATABASE_URL'])
  // A configured but unusable value is a misconfiguration, not a missing
  // one: skipping the local default lets the clear startup error below fire.
  const usable = candidate !== undefined && isUsableMongoUrl(candidate) ? candidate : undefined
  const mongoURL = mongoMode
    ? usable
      ? withDatabase(usable)
      : candidate === undefined && mongoScopeLocal
        ? 'mongodb://127.0.0.1:27017/binturong_mongo_proto?replicaSet=rs0'
        : undefined
    : undefined
  if (mongoMode && !mongoURL)
    throw new Error(
      'MongoDB mode is selected but no MongoDB connection string is set; set MONGODB_URI (Atlas) or DATABASE_URL to a mongodb:// connection string',
    )
  return { mongoMode, mongoScopeLocal, mongoURL }
}
