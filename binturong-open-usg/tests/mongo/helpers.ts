import { createLocalReq, getPayload } from 'payload'
// Config is imported lazily by callers via getPayload({ config }) so each spec
// file controls reset/seed ordering; this helper only assembles requests.
import config from '../../src/payload.config.js'

export { config }

export async function loadPayload() {
  return getPayload({ config })
}

export async function reqAs(payload: Awaited<ReturnType<typeof loadPayload>>, userId: string) {
  const user = await payload.findByID({
    collection: 'users',
    id: userId,
    depth: 0,
    overrideAccess: true,
  })
  return createLocalReq({ user: { ...(user as object), collection: 'users' } as never }, payload)
}

export const TRANSIENT_MONGO =
  /catalog changes|please retry|IX lock|WriteConflict|Unable to acquire|ETIMEDOUT|ECONNRESET/i

export async function withMongoRetry<T>(label: string, fn: () => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (!TRANSIENT_MONGO.test(message) || attempt >= 4) throw error
      // First writes on not-yet-created collections inside Mongo transactions
      // surface transient catalog/lock errors; retry with a fresh attempt.
      await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)))
      void label
    }
  }
}
