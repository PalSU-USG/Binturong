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
      {/* Full-bleed campus gate hero with a flush bottom deep-rust statement band so the gate
          arch and buntings read cleanly above it while keeping 8.4:1 text contrast. */}
      <section aria-labelledby="home-statement">
        <div className="home-campus-hero relative isolate flex min-h-[clamp(16rem,36vw,32rem)] items-end pt-36 lg:min-h-[clamp(22rem,50svh,32rem)]">
          <Image
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_28%]"
            fetchPriority="high"
            height={768}
            priority
            sizes="100vw"
            src="/brand/campus-gate.png"
            width={1024}
          />
          <div className="w-full border-t-2 border-accent-gold bg-brand-deep py-4 text-center text-on-brand-deep md:py-5">
            <div className="container">
              <h1
                className="mx-auto my-0 max-w-[64rem] text-[clamp(1.5rem,1.1rem+2vw,2.75rem)] font-semibold leading-tight [overflow-wrap:anywhere]"
                id="home-statement"
              >
                {HOME_STATEMENT}
              </h1>
            </div>
          </div>
        </div>
        <QuickAccessStrip />
      </section>

      {data.notice && <HomeNoticeBlock notice={data.notice} />}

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
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2">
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
