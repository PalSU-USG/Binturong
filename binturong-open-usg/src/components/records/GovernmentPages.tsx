import configPromise from '@payload-config'
import { Facebook, Instagram, Linkedin, Mail, Twitter, Youtube } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { DestinationList } from '@/components/DestinationList'
import { Media } from '@/components/Media'
import { RecordFilters } from '@/components/records/RecordFilters'
import { SectionLayout } from '@/components/SectionLayout'
import {
  listOffices,
  listOrganizations,
  listParticipatingCsgs,
  readOffice,
  readOrganizationChart,
} from '@/records/governmentQueries'
import { listAcademicYears } from '@/records/recordQueries'
import { safeUrl } from '@/utilities/safeUrl'
import { formatLongDate } from './format'

const linkClass = 'inline-flex min-h-[var(--target-hit)] items-center underline'
const officeHref = (slug: string) => `/government/offices/${encodeURIComponent(slug)}`
const getPayloadClient = () => getPayload({ config: configPromise })

function Shell({
  title,
  path,
  trail = [],
  children,
}: {
  title: string
  path: string
  trail?: { label: string; href?: string }[]
  children: React.ReactNode
}) {
  return (
    <SectionLayout
      currentLabel={title}
      currentPath={path}
      fallback={{ label: 'Government', href: '/government' }}
      section="government"
      title={title}
      trail={path === '/government' ? [] : [...trail, { label: title }]}
    >
      <div className="pt-6">{children}</div>
    </SectionLayout>
  )
}

export function GovernmentHome() {
  return (
    <Shell path="/government" title="Government">
      <DestinationList
        items={[
          {
            href: '/government/organizational-chart',
            title: 'Organizational chart',
            description: 'Published organizations, with the people in each.',
          },
          {
            href: '/government/offices',
            title: 'Offices',
            description: 'Each published office, its branch and the people who have held it.',
          },
          {
            href: '/government/participating-csgs',
            title: 'Participating CSGs',
            description: 'The participating student governments and their published records.',
          },
        ]}
      />
    </Shell>
  )
}

export async function OrganizationalChartPage() {
  const organizations = await listOrganizations(await getPayloadClient())
  return (
    <Shell path="/government/organizational-chart" title="Organizational chart">
      {organizations.length === 0 ? (
        <p role="status">No organizations have been published yet.</p>
      ) : (
        <DestinationList
          items={organizations.map((organization) => ({
            href: `/government/organizational-chart/${encodeURIComponent(organization.slug)}`,
            title: organization.name,
            description: 'People and offices in this organization.',
          }))}
        />
      )}
    </Shell>
  )
}

const termRange = (start: string | null, end: string | null) => {
  const s = formatLongDate(start)
  const e = formatLongDate(end)
  if (s && e) return `${s} to ${e}`
  if (s) return `From ${s}`
  if (e) return `Until ${e}`
  return 'Term dates not recorded'
}

export async function OrganizationChartPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  let slug = ''
  try {
    slug = decodeURIComponent((await params).slug ?? '')
  } catch {
    notFound()
  }
  const raw = (await searchParams)?.year
  const requested = Array.isArray(raw) ? raw[0] : raw
  const payload = await getPayloadClient()
  const years = await listAcademicYears(payload)
  const selected =
    requested === ''
      ? null
      : requested && years.some((year) => year.slug === requested)
        ? requested
        : (years[0]?.slug ?? null)
  const organization = await readOrganizationChart(payload, slug, selected)
  if (!organization) notFound()
  return (
    <Shell
      path={`/government/organizational-chart/${organization.slug}`}
      title={organization.name}
      trail={[{ label: 'Organizational chart', href: '/government/organizational-chart' }]}
    >
      <div className="mb-6">
        <RecordFilters
          action={`/government/organizational-chart/${encodeURIComponent(organization.slug)}`}
          filters={{ page: 1, year: selected, type: null, csg: null, notices: [] }}
          years={years}
          withType={false}
        />
      </div>
      {organization.terms.length === 0 ? (
        <p role="status">No people have been published for this organization yet.</p>
      ) : (
        <>
          <h2 className="text-xl font-semibold">People</h2>
          <ul className="flex list-none flex-wrap justify-center gap-4 p-0">
          {organization.terms.map((term) => {
            const links = term.socialLinks.flatMap((social) => {
              const href = safeUrl(social.url)
              if (!href) return []
              const label = social.label ?? href
              const key = label.toLowerCase()
              const Icon = key.includes('facebook')
                ? Facebook
                : key.includes('twitter') || key === 'x'
                  ? Twitter
                  : key.includes('instagram')
                    ? Instagram
                    : key.includes('linkedin')
                      ? Linkedin
                      : key.includes('youtube')
                        ? Youtube
                        : null
              return [{ href, label, Icon }]
            })
            const email = term.corporateEmail ? safeUrl(`mailto:${term.corporateEmail}`) : null
            return (
              <li
                className="flex w-[13.5rem] flex-col overflow-hidden rounded-lg border-2 border-primary bg-card text-card-foreground md:w-[16rem]"
                key={term.key}
              >
                {term.profilePicture &&
                typeof term.profilePicture === 'object' &&
                term.profilePicture.url ? (
                  <Media
                    alt={term.personName ? `Portrait of ${term.personName}` : ''}
                    resource={term.profilePicture}
                    pictureClassName="block w-full"
                    imgClassName="aspect-[210/198] w-full object-cover"
                  />
                ) : null}
                <div className="flex flex-1 flex-col items-center p-3 text-center">
                  <h3 className="m-0 font-heading text-base font-semibold leading-tight">
                    {term.personName}
                  </h3>
                  <p className="m-0 text-xs text-muted-foreground">
                    {term.position ?? 'Position not recorded'}
                  </p>
                  <dl className="mt-2 grid gap-0.5 text-xs">
                    <dt className="sr-only">Office</dt>
                    <dd className="m-0">{term.officeName}</dd>
                    <dt className="sr-only">Term</dt>
                    <dd className="m-0 text-muted-foreground">
                      {termRange(term.startDate, term.endDate)}
                    </dd>
                  </dl>
                  {(email || links.length > 0) && (
                    <div className="mt-auto flex flex-wrap items-center justify-center gap-x-1 pt-2 text-sm">
                      {email && (
                        <a
                          aria-label={`Email ${term.personName}`}
                          className="inline-flex min-h-[var(--target-hit)] min-w-[var(--target-hit)] items-center justify-center text-link hover:bg-muted"
                          href={email}
                        >
                          <Mail aria-hidden="true" className="size-4" />
                        </a>
                      )}
                      {links.map((link) =>
                        link.Icon ? (
                          <a
                            aria-label={link.label}
                            className="inline-flex min-h-[var(--target-hit)] min-w-[var(--target-hit)] items-center justify-center text-link hover:bg-muted"
                            href={link.href}
                            key={link.href}
                            rel="noreferrer noopener"
                          >
                            <link.Icon aria-hidden="true" className="size-4" />
                          </a>
                        ) : (
                          <a
                            className="inline-flex min-h-[var(--target-hit)] items-center text-link underline underline-offset-4"
                            href={link.href}
                            key={link.href}
                            rel="noreferrer noopener"
                          >
                            {link.label}
                          </a>
                        ),
                      )}
                    </div>
                  )}
                </div>
              </li>
            )
          })}
          </ul>
        </>
      )}
    </Shell>
  )
}

export async function OfficesDirectoryPage() {
  const offices = await listOffices(await getPayloadClient())
  return (
    <Shell path="/government/offices" title="Offices">
      {offices.length === 0 ? (
        <p role="status">No offices have been published yet.</p>
      ) : (
        <DestinationList
          items={offices.map((office) => ({
            href: officeHref(office.slug),
            title: office.name,
          }))}
        />
      )}
    </Shell>
  )
}

const branchLabel = {
  executive: 'Executive',
  legislative: 'Legislative',
  judicial: 'Judicial',
} as const

export async function OfficeDetailPage({ params }: { params: Promise<{ slug?: string }> }) {
  let slug = ''
  try {
    slug = decodeURIComponent((await params).slug ?? '')
  } catch {
    notFound()
  }
  const office = await readOffice(await getPayloadClient(), slug)
  if (!office) notFound()
  return (
    <Shell
      path={`/government/offices/${office.slug}`}
      title={office.name}
      trail={[{ label: 'Offices', href: '/government/offices' }]}
    >
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-[max-content_1fr]">
        {office.branch && (
          <>
            <dt className="font-semibold">Branch</dt>
            <dd className="m-0">{branchLabel[office.branch]}</dd>
          </>
        )}
        {office.organization && (
          <>
            <dt className="font-semibold">Organization</dt>
            <dd className="m-0">{office.organization}</dd>
          </>
        )}
        {office.parent && (
          <>
            <dt className="font-semibold">Part of</dt>
            <dd className="m-0">
              <Link className={linkClass} href={officeHref(office.parent.slug)}>
                {office.parent.name}
              </Link>
            </dd>
          </>
        )}
      </dl>
      {office.children.length > 0 && (
        <section aria-labelledby="children-heading" className="mt-8">
          <h2 className="text-xl font-semibold" id="children-heading">
            Offices under this office
          </h2>
          <ul>
            {office.children.map((child) => (
              <li key={child.slug}>
                <Link className={linkClass} href={officeHref(child.slug)}>
                  {child.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby="holders-heading" className="mt-8">
        <h2 className="text-xl font-semibold" id="holders-heading">
          Office holders
        </h2>
        {office.holders.length === 0 ? (
          <p role="status">No office holders have been published for this office.</p>
        ) : (
          <ul className="mt-2">
            {office.holders.map((holder, index) => (
              <li className="py-2" key={`${holder.name}-${index}`}>
                {holder.profilePicture?.url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={holder.profilePicture.url}
                    alt={holder.profilePicture.alt ?? `Photo of ${holder.name}`}
                    className="mb-1 h-16 w-16 rounded object-cover"
                  />
                ) : null}
                <span className="font-semibold">{holder.name}</span>
                {holder.current && ' (current)'}
                {holder.position ? (
                  <span className="text-sm text-muted-foreground"> · {holder.position}</span>
                ) : null}
                <br />
                <span className="text-sm text-muted-foreground">
                  {termRange(holder.start, holder.end)}
                  {holder.academicYear ? ` · ${holder.academicYear}` : ''}
                </span>
                {holder.corporateEmail ? (
                  <>
                    <br />
                    <a className="text-sm" href={`mailto:${holder.corporateEmail}`}>
                      {holder.corporateEmail}
                    </a>
                  </>
                ) : null}
                {(holder.socialLinks ?? []).length > 0 ? (
                  <>
                    <br />
                    <span className="text-sm">
                      {(holder.socialLinks ?? []).map((link, i) => (
                        <a
                          className="mr-2"
                          href={link.url}
                          key={`${link.url}-${i}`}
                          rel="noreferrer noopener"
                        >
                          {link.label ?? link.url}
                        </a>
                      ))}
                    </span>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Shell>
  )
}

export async function ParticipatingCsgsPage() {
  const csgs = await listParticipatingCsgs(await getPayloadClient())
  return (
    <Shell path="/government/participating-csgs" title="Participating CSGs">
      {csgs.length === 0 ? (
        <p role="status">No participating CSGs have been published yet.</p>
      ) : (
        <ul className="m-0 list-none divide-y divide-border p-0">
          {csgs.map((csg) => (
            <li className="flex flex-wrap items-center justify-between gap-x-4 py-2" key={csg.slug}>
              <span className="font-semibold">{csg.name}</span>
              <Link
                className={linkClass}
                href={`/archives/participating-csgs?csg=${encodeURIComponent(csg.slug)}`}
              >
                View records<span className="sr-only"> for {csg.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  )
}
