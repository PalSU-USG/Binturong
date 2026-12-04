import Image from 'next/image'
import React from 'react'

import type { HomeData } from '@/home/getHomeData'
import { siteDescription } from '@/utilities/mergeOpenGraph'
import {
  Empty,
  EntryList,
  HomeNoticeBlock,
  HomeSection,
  IssuanceList,
  LinkList,
  QuickAccessStrip,
  SmartLink,
  UpdateList,
  actionClass,
} from './HomeSections'

/** Statement wording is owner-approved; it is the page's single h1. */
export const HOME_STATEMENT = siteDescription

/**
 * Institutional front page with alternating band rhythm (Akademya quick-access strip,
 * GOV.UK 2/3 + 1/3 editorial split, full-bleed USG brown Transparency band, and
 * warm-tinted Issuances ledger). Preserves the canonical h2 order and honest empty states.
 */
export function HomePage({ data }: { data: HomeData }) {
  return (
    <>
      {/* The statement sits on a solid deep-rust band so its contrast never depends on the photo
          (checked in design-tokens.int.spec.ts). */}
      <section
        aria-labelledby="home-statement"
        className="relative isolate flex min-h-[clamp(16rem,38vh,24rem)] items-end"
      >
        <Image
          alt=""
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_20%]"
          fetchPriority="high"
          height={768}
          priority
          sizes="100vw"
          src="/brand/campus-gate.png"
          width={1024}
        />
        <div className="w-full bg-brand-deep py-4 text-center text-on-brand-deep md:py-5">
          <div className="container">
            <h1
              className="mx-auto max-w-[64rem] text-[clamp(1.75rem,1.2rem+2.2vw,3rem)] font-semibold leading-tight [overflow-wrap:anywhere]"
              id="home-statement"
            >
              {HOME_STATEMENT}
            </h1>
          </div>
        </div>
      </section>

      {data.notice && <HomeNoticeBlock notice={data.notice} />}

      <QuickAccessStrip />

      {/* Band 1: Full-width Latest updates (featured lead card + 3-up photo cards). */}
      <div className="container py-12">
        <HomeSection
          all={{ label: 'All updates', href: '/posts' }}
          className="pt-0"
          id="home-updates"
          title="Latest updates"
        >
          {data.updates.length ? (
            <>
              {!data.updatesFresh && (
                <Empty>No updates in the last 30 days; showing the most recent.</Empty>
              )}
              <UpdateList entries={data.updates} />
            </>
          ) : (
            <Empty>No updates have been published yet.</Empty>
          )}
        </HomeSection>
      </div>

      {/* Band 2: Warm tinted split band — Student services (left) & GPOA (right). */}
      <div className="border-y border-border bg-card">
        <div className="container py-12">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <HomeSection className="pt-0" id="home-services" title="Student services">
              {data.services.length ? (
                <LinkList compact links={data.services} surface="background" />
              ) : (
                <Empty>No student service links have been published yet.</Empty>
              )}
            </HomeSection>

            <HomeSection
              all={{ label: 'All activities', href: '/activities' }}
              className="pt-0"
              id="home-activities"
              title="General plan of activities"
            >
              {data.activities.length ? (
                <EntryList compact entries={data.activities} surface="background" />
              ) : (
                <Empty>No upcoming activities have been published.</Empty>
              )}
            </HomeSection>
          </div>
        </div>
      </div>

      {/* Band 3: Full-bleed PalSU USG deep-brown authority band for Transparency & Public Records. */}
      <div className="border-y-2 border-accent-gold bg-brand-deep text-on-brand-deep">
        <div className="container py-12">
          <HomeSection
            all={{ label: 'All reports', href: '/transparency' }}
            className="pt-0"
            id="home-transparency"
            inverted
            title="Transparency"
          >
            {data.transparency.length ? (
              <LinkList inverted links={data.transparency} />
            ) : (
              <p className="m-0 text-on-brand-deep/85">
                No transparency links have been published yet.
              </p>
            )}
          </HomeSection>
        </div>
      </div>

      {/* Band 4: Clean paper surface for the Latest issuances ledger. */}
      {data.records && (
        <div className="container py-12">
          <HomeSection className="pt-0" id="home-records" title="Latest issuances">
            {data.records.length ? (
              <>
                <IssuanceList entries={data.records} />
                <p className="m-0 mt-4 text-right">
                  <SmartLink className={actionClass} href="/archives">
                    Browse all records<span aria-hidden="true">&nbsp;→</span>
                  </SmartLink>
                </p>
              </>
            ) : (
              <Empty>No issuances have been published yet.</Empty>
            )}
          </HomeSection>
        </div>
      )}
    </>
  )
}
