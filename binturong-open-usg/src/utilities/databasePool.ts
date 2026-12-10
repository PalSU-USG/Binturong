import type { postgresAdapter } from '@payloadcms/db-postgres'

type PoolOptions = Parameters<typeof postgresAdapter>[0]['pool']

/**
 * node-postgres pool options, read from env only.
 *
 * Locally (no VERCEL) the pool is unchanged: just the connection string, pg's default size.
 * On Vercel each function instance keeps its own pool, so it defaults to 5 connections with a
 * short idle timeout; DATABASE_POOL_MAX overrides the size anywhere. DATABASE_SSL_CA (the
 * Supabase root certificate, PEM) turns on certificate-verified TLS; without it TLS follows
 * DATABASE_URL as before, so local Docker without SSL keeps working.
 *
 * Neon hosts (*.neon.tech) require TLS: a URL without any ssl parameter gets
 * verified TLS by default, and an explicit sslmode=disable is rejected here
 * instead of failing obscurely at connect time. An explicit sslmode (Neon
 * console strings carry sslmode=require) is passed through untouched.
 */
export const databasePool = (
  env: Record<string, string | undefined> = process.env,
): PoolOptions => {
  // NEONDB_URL is the single-variable Neon option: used only when DATABASE_URL is unset,
  // so existing DATABASE_URL deployments are unaffected by a stray NEONDB_URL.
  const connectionString = env.DATABASE_URL || env.NEONDB_URL || ''
  const pool: PoolOptions = { connectionString }

  const max = env.DATABASE_POOL_MAX?.trim()
  if (max) {
    if (!/^\d+$/.test(max) || Number(max) < 1 || Number(max) > 100)
      throw new Error('DATABASE_POOL_MAX must be a whole number from 1 to 100')
    pool.max = Number(max)
  } else if (env.VERCEL === '1') pool.max = 5

  if (env.VERCEL === '1') pool.idleTimeoutMillis = 5_000

  const ca = env.DATABASE_SSL_CA?.trim().replaceAll('\\n', '\n')
  if (ca) {
    // node-postgres lets SSL settings in the URL replace this ssl object entirely.
    const url = URL.parse(connectionString)
    if (connectionString && !url)
      throw new Error('DATABASE_URL must be a valid URL when DATABASE_SSL_CA is set')
    const params = url?.searchParams ?? new URLSearchParams()
    if ([...params.keys()].some((key) => /^ssl(mode|cert|key|rootcert|negotiation)?$/i.test(key)))
      throw new Error('Remove SSL parameters from DATABASE_URL when DATABASE_SSL_CA is set')
    pool.ssl = { ca, rejectUnauthorized: true }
  } else if (connectionString) {
    const url = URL.parse(connectionString)
    const hostname = url?.hostname.toLowerCase()
    if (url && hostname?.endsWith('.neon.tech')) {
      const params = url.searchParams
      const sslDisabled =
        params.get('sslmode')?.toLowerCase() === 'disable' ||
        ['0', 'false'].includes(params.get('ssl')?.toLowerCase() ?? '')
      if (sslDisabled) {
        throw new Error('Neon requires TLS: remove sslmode=disable from DATABASE_URL')
      }
      const hasSslParam = [...params.keys()].some((key) =>
        /^ssl(mode|cert|key|rootcert|negotiation)?$/i.test(key),
      )
      if (!hasSslParam) pool.ssl = { rejectUnauthorized: true }
    }
  }

  return pool
}
