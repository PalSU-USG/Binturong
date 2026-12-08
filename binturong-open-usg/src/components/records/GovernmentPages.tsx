import configPromise from '@payload-config'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import React from 'react'

import { DestinationList } from '@/components/DestinationList'
import { SectionLayout } from '@/components/SectionLayout'
import { listOffices, listParticipatingCsgs, readOffice } from '@/records/governmentQueries'
import { buildOfficeTree, type OfficeNode } from '@/records/officeTree'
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
            description: 'Published offices grouped by branch, with the offices under each.',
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

function Tree({ nodes }: { nodes: OfficeNode[] }) {
  return (
    <ul className="ml-0 list-none pl-0 [&_ul]:ml-4 [&_ul]:border-l [&_ul]:border-border [&_ul]:pl-4">
      {nodes.map((node) => (
        <li key={node.id}>
          <Link className={linkClass} href={officeHref(node.slug)}>
            {node.name}
          </Link>
          {node.children.length > 0 && <Tree nodes={node.children} />}
        </li>
      ))}
    </ul>
  )
}

export async function OrganizationalChartPage() {
  const groups = buildOfficeTree(await listOffices(await getPayloadClient()))
  return (
    <Shell path="/government/organizational-chart" title="Organizational chart">
      {groups.length === 0 ? (
        <p role="status">No offices have been published yet.</p>
      ) : (
        groups.map((group) => (
          <section aria-labelledby={`g-${group.label}`} className="mb-8" key={group.label}>
            <h2 className="text-xl font-semibold" id={`g-${group.label}`}>
              {group.label}
            </h2>
            <Tree nodes={group.roots} />
          </section>
        ))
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
  const range = (start: string | null, end: string | null) => {
    const s = formatLongDate(start)
    const e = formatLongDate(end)
    if (s && e) return `${s} to ${e}`
    if (s) return `From ${s}`
    if (e) return `Until ${e}`
    return 'Term dates not recorded'
  }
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
                  {range(holder.start, holder.end)}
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
