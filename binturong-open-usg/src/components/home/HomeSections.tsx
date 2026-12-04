import Link from 'next/link'
import React from 'react'

import type { HomeEntry, HomeLink, HomeNotice } from '@/home/getHomeData'
import { formatInstantDate, formatLongDate } from '@/components/records/format'

const sectionTitle =
  'border-l-4 border-brand pl-3 text-[length:var(--text-section)] font-semibold leading-tight [overflow-wrap:anywhere]'
const linkClass =
  'group inline-flex min-h-[var(--target-hit)] items-center text-link underline underline-offset-4 transition-colors hover:text-foreground'
export const actionClass = `${linkClass} font-heading font-semibold`
const metaClass = 'text-[length:var(--text-meta)] text-muted-foreground'
const rowClass =
  'grid gap-x-6 gap-y-1.5 border-t border-border px-2 py-4 transition-colors first:border-t-0 hover:bg-card/60'

const rowDate = (entry: HomeEntry) =>
  (entry.instant ? formatInstantDate : formatLongDate)(entry.date)

/** Internal paths use the router; anything else is a plain anchor. */
export function SmartLink({
  href,
  newTab = false,
  className,
  children,
}: {
  href: string
  newTab?: boolean
  className?: string
  children: React.ReactNode
}) {
  if (!newTab && href.startsWith('/') && !href.startsWith('//'))
    return (
      <Link className={className} href={href}>
        {children}
      </Link>
    )
  return (
    <a
      className={className}
      href={href}
      {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
      {newTab && <span className="sr-only"> (opens in a new tab)</span>}
    </a>
  )
}

export function HomeSection({
  id,
  title,
  all,
  children,
}: {
  id: string
  title: string
  all?: { label: string; href: string }
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="pt-12">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-border pb-3">
        <h2 className={sectionTitle} id={id}>
          {title}
        </h2>
        {all && (
          <SmartLink className={actionClass} href={all.href}>
            {all.label}
            <span
              aria-hidden="true"
              className="inline-block transition-transform group-hover:translate-x-0.5"
            >
              &nbsp;→
            </span>
          </SmartLink>
        )}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-muted-foreground">{children}</p>
}

/** Yellow notice band, full width; only rendered when a notice qualifies. */
export function HomeNoticeBlock({ notice }: { notice: HomeNotice }) {
  const date = formatInstantDate(notice.date)
  return (
    <section aria-labelledby="home-notice" className="bg-status-warning-bg text-status-warning-fg">
      <div className="container py-3 text-center">
        <h2
          className="inline text-[length:var(--text-label)] font-semibold uppercase tracking-wide"
          id="home-notice"
        >
          Official notice
        </h2>
        <span aria-hidden="true"> · </span>
        <span className="font-heading text-[length:var(--text-record-title)] font-semibold [overflow-wrap:anywhere]">
          <SmartLink className="underline underline-offset-4" href={notice.href}>
            {notice.title}
          </SmartLink>
        </span>
        {date && (
          <span className="block text-[length:var(--text-meta)]">
            <time dateTime={notice.date ?? undefined}>{date}</time>
          </span>
        )}
      </div>
    </section>
  )
}

function TypeTag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-sm border border-border bg-card px-2 py-0.5 font-heading text-[length:var(--text-label)] font-semibold uppercase tracking-wide text-muted-foreground">
      {children}
    </span>
  )
}

/** Latest updates: featured lead item (with photo when available) + scannable ruled ledger. */
export function UpdateList({ entries }: { entries: HomeEntry[] }) {
  const [lead, ...rest] = entries
  if (!lead) return null
  const leadDate = rowDate(lead)

  return (
    <div className="space-y-4">
      <article
        className={`grid gap-5 rounded-md border border-border border-l-4 border-l-brand bg-card p-5 transition-colors hover:border-link${
          lead.image ? ' md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] md:items-center' : ''
        }`}
      >
        {lead.image && (
          <SmartLink
            className="block overflow-hidden rounded-sm border border-border bg-muted"
            href={lead.href}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              alt={lead.image.alt}
              className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
              loading="eager"
              src={lead.image.url}
            />
          </SmartLink>
        )}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {lead.label && <TypeTag>{lead.label}</TypeTag>}
            {leadDate && (
              <p className={`${metaClass} m-0`}>
                <span className="sr-only">{lead.dateLabel}: </span>
                <time dateTime={lead.date ?? undefined}>{leadDate}</time>
              </p>
            )}
          </div>
          <h3 className="m-0 mt-2 font-heading text-[length:var(--text-section)] font-semibold leading-snug [overflow-wrap:anywhere]">
            <SmartLink
              className="text-foreground underline-offset-4 transition-colors hover:text-link hover:underline"
              href={lead.href}
            >
              {lead.title}
            </SmartLink>
          </h3>
          {lead.meta && (
            <p className={`${metaClass} m-0 mt-1.5 [overflow-wrap:anywhere]`}>{lead.meta}</p>
          )}
          <p className="m-0 mt-3 flex flex-wrap items-center gap-x-5">
            <SmartLink className={actionClass} href={lead.href}>
              {lead.kind === 'record' ? 'Open record' : 'Read update'}
              <span className="sr-only">: {lead.title}</span>
              <span
                aria-hidden="true"
                className="inline-block transition-transform group-hover:translate-x-0.5"
              >
                &nbsp;→
              </span>
            </SmartLink>
            {lead.fileHref && (
              <a className={actionClass} href={lead.fileHref} download>
                PDF<span className="sr-only">: {lead.title}</span>
                <span aria-hidden="true">&nbsp;↓</span>
              </a>
            )}
          </p>
        </div>
      </article>

      {rest.length > 0 && (
        <ul className="m-0 list-none p-0">
          {rest.map((entry) => {
            const date = rowDate(entry)
            return (
              <li
                className={`${rowClass} items-center sm:grid-cols-[8.5rem_minmax(0,1fr)_auto]`}
                key={entry.key}
              >
                <p className={`${metaClass} m-0 pt-0.5`}>
                  {date ? (
                    <>
                      <span className="sr-only">{entry.dateLabel}: </span>
                      <time dateTime={entry.date ?? undefined}>{date}</time>
                    </>
                  ) : null}
                </p>
                <div className="flex min-w-0 items-center gap-4">
                  {entry.image && (
                    <SmartLink
                      className="hidden shrink-0 overflow-hidden rounded-sm border border-border bg-muted sm:block"
                      href={entry.href}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt={entry.image.alt}
                        className="h-16 w-24 object-cover"
                        loading="lazy"
                        src={entry.image.url}
                      />
                    </SmartLink>
                  )}
                  <div className="min-w-0">
                    {entry.label && <TypeTag>{entry.label}</TypeTag>}
                    <p className="m-0 mt-1 font-heading text-[length:var(--text-record-title)] font-semibold leading-snug [overflow-wrap:anywhere]">
                      <SmartLink
                        className="text-foreground underline-offset-4 transition-colors hover:text-link hover:underline"
                        href={entry.href}
                      >
                        {entry.title}
                      </SmartLink>
                    </p>
                    {entry.meta && (
                      <p className={`${metaClass} m-0 mt-0.5 [overflow-wrap:anywhere]`}>
                        {entry.meta}
                      </p>
                    )}
                  </div>
                </div>
                <p className="m-0 flex flex-wrap items-center gap-x-5">
                  <SmartLink className={actionClass} href={entry.href}>
                    {entry.kind === 'record' ? 'Record' : 'Read'}
                    <span className="sr-only">: {entry.title}</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform group-hover:translate-x-0.5"
                    >
                      &nbsp;→
                    </span>
                  </SmartLink>
                  {entry.fileHref && (
                    <a className={actionClass} href={entry.fileHref} download>
                      PDF<span className="sr-only">: {entry.title}</span>
                      <span aria-hidden="true">&nbsp;↓</span>
                    </a>
                  )}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Activities: date badge tile, linked title and time/place. */
export function EntryList({ entries }: { entries: HomeEntry[] }) {
  return (
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
      {entries.map((entry) => {
        const date = rowDate(entry)
        return (
          <li
            className="flex flex-col justify-between gap-2 rounded-md border border-border bg-card p-4 transition-colors hover:border-link"
            key={entry.key}
          >
            <div>
              {date && (
                <p className="m-0 font-heading text-[length:var(--text-label)] font-semibold uppercase tracking-wide text-link">
                  <span className="sr-only">{entry.dateLabel}: </span>
                  <time dateTime={entry.date ?? undefined}>{date}</time>
                </p>
              )}
              <p className="m-0 mt-1 font-heading text-[length:var(--text-record-title)] font-semibold leading-snug [overflow-wrap:anywhere]">
                <SmartLink
                  className="text-foreground underline-offset-4 transition-colors hover:text-link hover:underline"
                  href={entry.href}
                >
                  {entry.title}
                </SmartLink>
              </p>
            </div>
            {entry.meta && (
              <p className={`${metaClass} m-0 [overflow-wrap:anywhere]`}>{entry.meta}</p>
            )}
          </li>
        )
      })}
    </ul>
  )
}

/** Latest issuances: citation, linked title, date. */
export function IssuanceList({ entries }: { entries: HomeEntry[] }) {
  return (
    <ul className="m-0 list-none p-0">
      {entries.map((entry) => {
        const date = rowDate(entry)
        return (
          <li className={`${rowClass} sm:grid-cols-[11rem_minmax(0,1fr)_auto]`} key={entry.key}>
            <p className="m-0 font-heading font-semibold text-foreground [overflow-wrap:anywhere]">
              {entry.meta ?? entry.label}
            </p>
            <p className="m-0 min-w-0 [overflow-wrap:anywhere]">
              <SmartLink
                className="inline-block py-1 text-link underline underline-offset-4 transition-colors hover:text-foreground"
                href={entry.href}
              >
                {entry.title}
              </SmartLink>
            </p>
            <p className={`${metaClass} m-0`}>
              {date ? (
                <>
                  <span className="sr-only">{entry.dateLabel}: </span>
                  <time dateTime={entry.date ?? undefined}>{date}</time>
                </>
              ) : null}
            </p>
          </li>
        )
      })}
    </ul>
  )
}

/** Interactive service & transparency link cards. */
export function LinkList({ links }: { links: HomeLink[] }) {
  return (
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {links.map((link) => (
        <li key={`${link.label}-${link.href}`}>
          <SmartLink
            className="group flex min-h-[var(--target-hit)] items-center justify-between gap-4 rounded-md border border-border bg-card px-5 py-4 font-heading font-semibold text-foreground no-underline transition-colors hover:border-link hover:text-link"
            href={link.href}
            newTab={link.newTab}
          >
            <span>{link.label}</span>
            <span
              aria-hidden="true"
              className="text-link transition-transform group-hover:translate-x-1"
            >
              →
            </span>
          </SmartLink>
        </li>
      ))}
    </ul>
  )
}
