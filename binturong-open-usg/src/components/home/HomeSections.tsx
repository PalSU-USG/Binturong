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

const quickLinks = [
  {
    label: 'Archives',
    detail: 'Orders, resolutions & memoranda',
    href: '/archives',
  },
  {
    label: 'Transparency',
    detail: 'Financial & accomplishment reports',
    href: '/transparency',
  },
  {
    label: 'Government',
    detail: 'Officers, offices & commissions',
    href: '/government',
  },
  {
    label: 'Search',
    detail: 'Find records & notices',
    href: '/search',
  },
] as const

/** Akademya-inspired 4-tile quick-access band directly below the hero. */
export function QuickAccessStrip() {
  return (
    <nav
      aria-label="Quick access"
      className="border-b border-border border-t-2 border-t-brand bg-card"
    >
      <div className="container py-4">
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((item) => (
            <li key={item.href}>
              <SmartLink
                className="group flex h-full items-center justify-between gap-3 rounded-md border border-border bg-background px-4 py-3 no-underline transition-colors hover:border-link"
                href={item.href}
              >
                <span className="min-w-0">
                  <span className="block font-heading text-[length:var(--text-body)] font-semibold text-foreground transition-colors group-hover:text-link">
                    {item.label}
                  </span>
                  <span className="block text-[length:var(--text-label)] text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="shrink-0 font-semibold text-link transition-transform group-hover:translate-x-1"
                >
                  →
                </span>
              </SmartLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  )
}

export function HomeSection({
  id,
  title,
  all,
  className = 'pt-12',
  inverted = false,
  children,
}: {
  id: string
  title: string
  all?: { label: string; href: string }
  className?: string
  inverted?: boolean
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className={className}>
      <div
        className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b pb-3 ${
          inverted ? 'border-accent-gold' : 'border-border'
        }`}
      >
        <h2
          className={
            inverted
              ? 'border-l-4 border-accent-gold pl-3 text-[length:var(--text-section)] font-semibold leading-tight text-on-brand-deep [overflow-wrap:anywhere]'
              : sectionTitle
          }
          id={id}
        >
          {title}
        </h2>
        {all && (
          <SmartLink
            className={
              inverted
                ? 'group inline-flex min-h-[var(--target-hit)] items-center font-heading font-semibold text-on-brand-deep underline underline-offset-4 transition-opacity hover:opacity-85'
                : actionClass
            }
            href={all.href}
          >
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

/** Latest updates: Option B featured lead card + Option A 3-up photo cards below. */
export function UpdateList({ entries }: { entries: HomeEntry[] }) {
  const [lead, ...rest] = entries
  if (!lead) return null
  const leadDate = rowDate(lead)

  return (
    <div className="space-y-6">
      <article
        className={`grid gap-6 rounded-md border border-border border-l-4 border-l-brand bg-card p-5 transition-colors hover:border-link${
          lead.image ? ' md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:items-center' : ''
        }`}
      >
        {lead.image && (
          <SmartLink
            className="block overflow-clip rounded-sm border border-border bg-muted"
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
        <ul
          className={`m-0 grid list-none items-start gap-5 p-0 sm:grid-cols-2${
            rest.length >= 3 ? ' lg:grid-cols-3' : ''
          }`}
        >
          {rest.map((entry) => {
            const date = rowDate(entry)
            return (
              <li
                className={`flex flex-col overflow-clip rounded-md border border-border bg-card transition-colors hover:border-link${
                  entry.image ? '' : ' border-t-4 border-t-brand'
                }`}
                key={entry.key}
              >
                {entry.image && (
                  <SmartLink
                    className="block overflow-clip border-b border-border bg-muted"
                    href={entry.href}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      alt={entry.image.alt}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                      loading="lazy"
                      src={entry.image.url}
                    />
                  </SmartLink>
                )}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    {entry.label && <TypeTag>{entry.label}</TypeTag>}
                    {date && (
                      <p className={`${metaClass} m-0`}>
                        <span className="sr-only">{entry.dateLabel}: </span>
                        <time dateTime={entry.date ?? undefined}>{date}</time>
                      </p>
                    )}
                  </div>
                  <h3 className="m-0 mt-2.5 font-heading text-[length:var(--text-record-title)] font-semibold leading-snug [overflow-wrap:anywhere]">
                    <SmartLink
                      className="text-foreground underline-offset-4 transition-colors hover:text-link hover:underline"
                      href={entry.href}
                    >
                      {entry.title}
                    </SmartLink>
                  </h3>
                  {entry.meta && (
                    <p className={`${metaClass} m-0 mt-1.5 [overflow-wrap:anywhere]`}>
                      {entry.meta}
                    </p>
                  )}
                  <p className="m-0 mt-auto flex flex-wrap items-center gap-x-5 pt-4">
                    <SmartLink className={actionClass} href={entry.href}>
                      {entry.kind === 'record' ? 'Record' : 'Read update'}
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
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** Activities: calendar date block, linked title and time/place. */
export function EntryList({
  entries,
  compact = false,
  surface = 'card',
}: {
  entries: HomeEntry[]
  compact?: boolean
  surface?: 'card' | 'background'
}) {
  const cardBg = surface === 'background' ? 'bg-background' : 'bg-card'
  const badgeBg = surface === 'background' ? 'bg-card' : 'bg-background'
  return (
    <ul className={`m-0 grid list-none gap-3 p-0${compact ? '' : ' sm:grid-cols-2'}`}>
      {entries.map((entry) => {
        const date = rowDate(entry)
        const parts = date ? date.split(' ') : []
        const hasDateBlock = parts.length >= 3
        return (
          <li
            className={`flex items-start gap-4 rounded-md border border-border ${cardBg} p-4 transition-colors hover:border-link`}
            key={entry.key}
          >
            {hasDateBlock && (
              <div
                aria-hidden="true"
                className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-sm border border-border ${badgeBg} px-1.5 py-2 text-center font-heading`}
              >
                <span className="text-[length:var(--text-record-title)] font-bold leading-none text-link">
                  {parts[0]}
                </span>
                <span className="mt-1 text-[length:var(--text-label)] font-semibold uppercase leading-none text-muted-foreground">
                  {parts[1]?.slice(0, 3)}
                </span>
              </div>
            )}
            <div className="min-w-0 flex-1">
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
              {entry.meta && (
                <p className={`${metaClass} m-0 mt-1 [overflow-wrap:anywhere]`}>{entry.meta}</p>
              )}
            </div>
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
export function LinkList({
  links,
  compact = false,
  inverted = false,
  surface = 'card',
}: {
  links: HomeLink[]
  compact?: boolean
  inverted?: boolean
  surface?: 'card' | 'background'
}) {
  const cardBg = surface === 'background' ? 'bg-background' : 'bg-card'
  return (
    <ul
      className={`m-0 grid list-none gap-3 p-0${
        compact ? '' : links.length <= 2 ? ' sm:grid-cols-2' : ' sm:grid-cols-2 lg:grid-cols-3'
      }`}
    >
      {links.map((link) => (
        <li key={`${link.label}-${link.href}`}>
          <SmartLink
            className={
              inverted
                ? 'group flex min-h-[var(--target-hit)] items-center justify-between gap-4 rounded-md border border-accent-gold bg-brand-deep px-5 py-4 font-heading font-semibold text-on-brand-deep no-underline transition-colors hover:bg-brand hover:text-on-brand'
                : `group flex min-h-[var(--target-hit)] items-center justify-between gap-4 rounded-md border border-border ${cardBg} px-5 py-4 font-heading font-semibold text-foreground no-underline transition-colors hover:border-link hover:text-link`
            }
            href={link.href}
            newTab={link.newTab}
          >
            <span>{link.label}</span>
            <span
              aria-hidden="true"
              className={
                inverted
                  ? 'text-accent-gold transition-transform group-hover:translate-x-1 group-hover:text-on-brand'
                  : 'text-link transition-transform group-hover:translate-x-1'
              }
            >
              →
            </span>
          </SmartLink>
        </li>
      ))}
    </ul>
  )
}
