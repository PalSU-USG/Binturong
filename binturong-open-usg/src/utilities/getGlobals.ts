import type { Config } from 'src/payload-types'

import configPromise from '@payload-config'
import { type DataFromGlobalSlug, type Payload, getPayload } from 'payload'
import { unstable_cache } from 'next/cache'

type Global = keyof Config['globals']

async function getGlobal<T extends Global>(
  slug: T,
  depth = 0,
  payload?: Payload,
): Promise<DataFromGlobalSlug<T>> {
  payload ??= await getPayload({ config: configPromise })

  const global = await payload.findGlobal({
    slug,
    overrideAccess: false,
    draft: false,
    depth,
  })

  return global
}

/**
 * Returns a unstable_cache function mapped with the cache tag for the slug
 */
export const getCachedGlobal = <T extends Global>(slug: T, depth = 0, payload?: Payload) =>
  unstable_cache(async () => getGlobal<T>(slug, depth, payload), [slug, String(depth)], {
    tags: [`global_${slug}`],
  })
