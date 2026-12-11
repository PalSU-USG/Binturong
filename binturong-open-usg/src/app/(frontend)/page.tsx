import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import React from 'react'

import { HomePage } from '@/components/home/HomePage'
import { getHomeData } from '@/home/getHomeData'
import { siteDescription, siteName } from '@/utilities/mergeOpenGraph'

// ISR every 60s keeps clock-based notice/upcoming windows fresh without paying a DB round-trip
// on every visit; publish, withdrawal, restore and Header edits invalidate '/' immediately.
export const dynamic = 'force-static'
export const revalidate = 60

export default async function Page() {
  const payload = await getPayload({ config: configPromise })
  return <HomePage data={await getHomeData(payload)} />
}

export const metadata: Metadata = {
  title: { absolute: siteName },
  description: siteDescription,
}
