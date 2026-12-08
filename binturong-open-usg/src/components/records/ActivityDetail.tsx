import configPromise from '@payload-config'
import type { Metadata } from 'next'
import { getPayload } from 'payload'
import React from 'react'

import { PayloadRedirects } from '@/components/PayloadRedirects'
import RichText from '@/components/RichText'
import { SectionLayout } from '@/components/SectionLayout'
import { readPublicActivity } from '@/records/recordQueries'
import { dateNode, RecordMetadata } from './RecordMetadata'
import { RecordNotice, type RecordNoticeData } from './RecordNotice'

const decode = (slug: string) => {
  try {
    return decodeURIComponent(slug)
  } catch {
    return ''
  }
}

export async function ActivityDetailPage({
  params,
  notice,
}: {
  params: Promise<{ slug?: string }>
  notice?: RecordNoticeData | null
}) {
  const slug = decode((await params).slug ?? '')
  const activity = await readPublicActivity(await getPayload({ config: configPromise }), slug)
  if (!activity) return <PayloadRedirects url={`/activities/${slug}`} />
  return (
    <SectionLayout
      currentLabel={activity.title}
      currentPath={`/activities/${activity.slug}`}
      fallback={{ label: 'Activities', href: '/activities' }}
      eyebrow="Activity"
      section={null}
      title={activity.title}
      trail={[{ label: activity.title }]}
    >
      <article className="max-w-[var(--measure)] pt-6">
        <RecordNotice notice={notice} />
        <RecordMetadata
          items={[
            { label: 'Date', value: dateNode(activity.eventDate) },
            { label: 'Time', value: activity.time },
            { label: 'Location', value: activity.location },
            { label: 'Organization', value: activity.organization },
            { label: 'Academic year', value: activity.academicYear },
          ]}
        />
        {activity.description && (
          <section aria-labelledby="about-heading" className="mt-10">
            <h2 className="mb-3 font-heading text-xl font-semibold" id="about-heading">
              About this activity
            </h2>
            <RichText className="mx-0 max-w-none" data={activity.description} enableGutter={false} />
          </section>
        )}
      </article>
    </SectionLayout>
  )
}

export async function activityMetadata(params: Promise<{ slug?: string }>): Promise<Metadata> {
  const activity = await readPublicActivity(
    await getPayload({ config: configPromise }),
    decode((await params).slug ?? ''),
  )
  return { title: activity ? `${activity.title} | Binturong` : 'Activity | Binturong' }
}
