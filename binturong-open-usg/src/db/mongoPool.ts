type Env = Record<string, string | undefined>

/**
 * Mongoose connection pool options, read from env only.
 *
 * Every serverless instance keeps its own pool, so this is a per-instance
 * connection budget, not a shared one. Atlas limits the whole cluster (an M0
 * allows 500 connections) while Mongoose defaults to 100 per instance, so a
 * handful of warm instances can exhaust the cluster on their own. A small
 * pool, no idle floor, and a short idle timeout keep instances well under it.
 * MONGODB_POOL_MAX overrides the size for larger deployments.
 */
export const mongoPoolOptions = (env: Env = process.env) => {
  const raw = env.MONGODB_POOL_MAX?.trim()
  let maxPoolSize = 5
  if (raw) {
    if (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 100)
      throw new Error('MONGODB_POOL_MAX must be a whole number from 1 to 100')
    maxPoolSize = Number(raw)
  }
  return { maxPoolSize, minPoolSize: 0, maxIdleTimeMS: 10_000 }
}
