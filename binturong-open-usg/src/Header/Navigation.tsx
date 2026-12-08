import { draftMode } from 'next/headers'
import React from 'react'

import { getCachedGlobal } from '@/utilities/getGlobals'
import { PrimaryNavigation } from './PrimaryNavigation'
import { MinimalNavigation } from './MinimalNavigation'
import { resolveNavigation } from './resolveNavigation'

export { MinimalNavigation }

/** Empty configuration and failed reads are different states; neither falls back to draft data. */
export async function HeaderNavigation() {
  // Staff preview shows unavailable destinations as text; read outside the try so Next's
  // dynamic-rendering signals are never swallowed.
  const { isEnabled: review } = await draftMode()
  let items: ReturnType<typeof resolveNavigation>
  try {
    items = resolveNavigation(await getCachedGlobal('header', 1)(), { review })
  } catch (error) {
    console.error(
      'Header navigation unavailable:',
      error instanceof Error ? error.message : 'unknown error',
    )
    return <MinimalNavigation unavailable />
  }
  return items.length ? <PrimaryNavigation items={items} /> : <MinimalNavigation />
}
