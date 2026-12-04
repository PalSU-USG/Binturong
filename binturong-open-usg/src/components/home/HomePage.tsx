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
      {/* Split institutional hero on deep USG brown: keeps the campus gate arch 100% framed at
          every viewport width (375px to ultrawide) and guarantees 8.4:1 text contrast. */}
      <section aria-labelledby="home-statement" className="bg-brand-deep text-on-brand-deep">
        <div className="container grid items-center gap-6 py-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10 lg:py-9">
          <div className="min-w-0 text-center lg:text-left">
            <h1
              className="m-0 text-[clamp(1.625rem,1.15rem+2vw,2.75rem)] font-semibold leading-tight [overflow-wrap:anywhere]"
              id="home-statement"
            >
              {HOME_STATEMENT}
            </h1>
          </div>
          <div className="overflow-clip rounded-md border border-accent-gold/70 bg-brand-deep">
            <Image
              alt=""
              className="aspect-[16/10] w-full object-cover object-[50%_38%]"
              fetchPriority="high"
              height={768}
              priority
              sizes="(min-width: 64rem) 44vw, 100vw"
              src="/brand/campus-gate.png"
              width={1024}
            />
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
