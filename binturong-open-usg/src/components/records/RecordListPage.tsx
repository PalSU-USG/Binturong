import configPromise from '@payload-config'
import Link from 'next/link'
import { getPayload } from 'payload'
import React from 'react'

import { SectionLayout } from '@/components/SectionLayout'
import { issuanceTypes, parseRecordFilters, type RecordScope } from '@/records/recordFilters'
import {
  listAcademicYears,
  listActivities,
  listRecords,
  type YearOption,
} from '@/records/recordQueries'
import type { NavItem } from '@/Header/resolveNavigation'
import { RecordFilters } from './RecordFilters'
import { RecordList } from './RecordList'

export type SearchParams = Record<string, string | string[] | undefined>

/**
 * One server-rendered query view. A failed read throws to the route's error boundary; it is never
 * rendered as an empty list. Rendered per request, so a withdrawn record disappears immediately.
 */
export async function RecordListPage({
  scope,
  activities = false,
  fixedType,
  title,
  intro,
  basePath,
  section,
  fallback,
  trail = [],
  searchParams,
}: {
  scope: RecordScope
  activities?: boolean
  /** Issuance type the page always lists; the URL cannot change it. */
  fixedType?: (typeof issuanceTypes)[number]['value']
  title: string
  intro?: string
  basePath: string
  section: NavItem['section']
  fallback: { label: string; href: string }
  trail?: { label: string; href?: string }[]
  searchParams: Promise<SearchParams>
}) {
  const { type: _ignored, ...params } = await searchParams
  // Activities have no record types and fixed-type pages set their own, so a type parameter is
  // ignored. The fixed type goes to the query only, so links and "Clear filters" leave it out.
  const filters = parseRecordFilters(
    activities || fixedType ? params : { ...params, type: _ignored },
    scope,
  )
  const payload = await getPayload({ config: configPromise })
  const [list, years] = await Promise.all([
    activities
      ? listActivities(payload, filters)
      : listRecords(payload, scope, fixedType ? { ...filters, type: fixedType } : filters),
    listAcademicYears(payload) as Promise<YearOption[]>,
  ])
  const withType = !activities && !fixedType && scope !== 'financial' && scope !== 'accomplishment'
  const currentFilters = { ...filters, csg: list.selectedCsg?.slug ?? null }
  const heading = list.selectedCsg ? `${list.selectedCsg.name} records` : title
  const selectedYear = years.find((year) => year.slug === filters.year)
  return (
    <SectionLayout
      branch={scope === 'legislative' || scope === 'judicial' ? scope : undefined}
      currentLabel={title}
      currentPath={basePath}
      fallback={fixedType ? fallback : { label: fallback.label }}
      intro={intro}
      section={section}
      title={heading}
      trail={
        list.selectedCsg
          ? [...trail, { label: title, href: basePath }, { label: list.selectedCsg.name }]
          : title === fallback.label
            ? []
            : [...trail, { label: title }]
      }
    >
      <div className="pt-6">
        {list.selectedCsg && (
          <Link
            className="mb-3 inline-flex min-h-[var(--target-hit)] items-center underline"
            href={basePath}
          >
            View all CSG records
          </Link>
        )}
        <RecordFilters
          action={basePath}
          filters={currentFilters}
          withType={withType}
          years={years}
        />
        {list.notices.length > 0 && (
          <ul className="mt-4" role="status">
            {list.notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        )}
        <div className="mt-6">
          <RecordList
            basePath={basePath}
            clearLabel={scope === 'financial' ? 'Show all years' : undefined}
            emptyText={
              scope === 'financial' ? 'No financial reports have been published yet.' : undefined
            }
            filteredEmptyText={
              scope === 'financial' && selectedYear
                ? `No financial reports have been published for ${selectedYear.label}.`
                : undefined
            }
            filters={currentFilters}
            list={list}
          />
        </div>
      </div>
    </SectionLayout>
  )
}
