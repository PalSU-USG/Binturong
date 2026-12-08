import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const listOffices = vi.fn()
const listOrganizations = vi.fn()
const readOffice = vi.fn()
const readOrganizationChart = vi.fn()
const listParticipatingCsgs = vi.fn()
const readPublicActivity = vi.fn()
vi.mock('@/records/governmentQueries', () => ({
  listOffices: (...a: unknown[]) => listOffices(...a),
  listOrganizations: (...a: unknown[]) => listOrganizations(...a),
  readOffice: (...a: unknown[]) => readOffice(...a),
  readOrganizationChart: (...a: unknown[]) => readOrganizationChart(...a),
  listParticipatingCsgs: (...a: unknown[]) => listParticipatingCsgs(...a),
}))
vi.mock('@/records/recordQueries', () => ({
  readPublicActivity: (...a: unknown[]) => readPublicActivity(...a),
  listAcademicYears: async () => [
    { slug: '2026-2027', label: '2026-2027' },
    { slug: '2025-2026', label: '2025-2026' },
  ],
}))
vi.mock('payload', async (importOriginal) => ({
  ...(await importOriginal<typeof import('payload')>()),
  getPayload: async () => ({}),
}))
vi.mock('@payload-config', () => ({ default: {} }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
}))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) =>
    React.createElement('a', { href }, children),
}))
vi.mock('@/components/RichText', () => ({ default: () => React.createElement('p', null, 'RICH') }))
vi.mock('@/components/Media', () => ({
  Media: ({
    resource,
    imgClassName,
  }: {
    resource: { url?: string; alt?: string }
    imgClassName?: string
  }) => React.createElement('img', { src: resource.url, alt: resource.alt, className: imgClassName }),
}))
vi.mock('@/components/SectionLayout', () => ({
  SectionLayout: ({ children, title }: { children: React.ReactNode; title: string }) =>
    React.createElement('div', null, React.createElement('h1', null, title), children),
}))
vi.mock('@/components/PayloadRedirects', () => ({
  PayloadRedirects: ({ url }: { url: string }) => {
    throw new Error(`NOT_FOUND ${url}`)
  },
}))

import { ActivityDetailPage } from '@/components/records/ActivityDetail'
import {
  OfficeDetailPage,
  OfficesDirectoryPage,
  OrganizationalChartPage,
  OrganizationChartPage,
  ParticipatingCsgsPage,
} from '@/components/records/GovernmentPages'

const html = async (element: Promise<React.ReactElement> | React.ReactElement) =>
  renderToStaticMarkup(await element)

describe('government and activity pages', () => {
  beforeEach(() => {
    for (const m of [
      listOffices,
      listOrganizations,
      readOffice,
      readOrganizationChart,
      listParticipatingCsgs,
      readPublicActivity,
    ])
      m.mockReset()
  })

  it('show_honest_empty_states', async () => {
    listOffices.mockResolvedValue([])
    listOrganizations.mockResolvedValue([])
    listParticipatingCsgs.mockResolvedValue([])
    expect(await html(OrganizationalChartPage())).toContain(
      'No organizations have been published yet.',
    )
    expect(await html(OfficesDirectoryPage())).toContain('No offices have been published yet.')
    expect(await html(ParticipatingCsgsPage())).toContain(
      'No participating CSGs have been published yet.',
    )
  })

  it('lists only organizations that have a usable slug', async () => {
    listOrganizations.mockResolvedValue([
      { id: 1, name: 'USG Executive', slug: 'usg-executive' },
    ])
    const out = await html(OrganizationalChartPage())
    expect(out).toContain('href="/government/organizational-chart/usg-executive"')
    expect(out).toContain('USG Executive')
    expect(out).toContain('site-destination-title')
    expect(out).toContain('People and offices in this organization.')
    expect(out).toContain('aria-hidden="true" class="site-destination-arrow"')
    expect(out).not.toContain('No web address yet')
  })

  it('renders one card per published person term inside an organization', async () => {
    readOrganizationChart.mockResolvedValue({
      name: 'USG Executive',
      slug: 'usg-executive',
      terms: [
        {
          key: 'p1-t1',
          personName: 'Juan Dela Cruz',
          position: 'President',
          officeName: 'Office of the President',
          startDate: '2026-01-01T00:00:00.000Z',
          endDate: null,
          profilePicture: { url: '/api/media/file/portrait.jpg', alt: 'Portrait of Juan' },
          corporateEmail: 'juan@example.edu.ph',
          socialLinks: [
            { label: 'Facebook', url: 'https://facebook.com/juan' },
            { label: 'Discord', url: 'https://discord.gg/juan' },
            { label: 'Unsafe', url: 'javascript:alert(1)' },
          ],
        },
        {
          key: 'p1-t2',
          personName: 'Juan Dela Cruz',
          position: 'Senator',
          officeName: 'Senate',
          startDate: '2025-01-01T00:00:00.000Z',
          endDate: '2025-12-31T00:00:00.000Z',
          profilePicture: null,
          corporateEmail: null,
          socialLinks: [],
        },
      ],
    })
    const out = await html(OrganizationChartPage({ params: Promise.resolve({ slug: 'usg' }) }))
    expect(out).toContain('All years')
    expect(out.indexOf('2026-2027')).toBeLessThan(out.indexOf('2025-2026'))
    expect(readOrganizationChart).toHaveBeenCalledWith({}, 'usg', '2026-2027')
    expect(out).toContain('Juan Dela Cruz')
    expect(out).toContain('President')
    expect(out).toContain('Office of the President')
    expect(out).toContain('Senator')
    expect(out).toContain('From 1 January 2026')
    expect(out).toContain('src="/api/media/file/portrait.jpg"')
    expect(out).toContain('alt="Portrait of Juan"')
    expect(out).toContain('href="mailto:juan@example.edu.ph"')
    expect(out).toContain('juan@example.edu.ph')
    expect(out).toContain('href="https://facebook.com/juan"')
    expect(out).toContain('aria-label="Facebook"')
    expect(out).toContain('href="https://discord.gg/juan"')
    expect(out).toContain('>Discord<')
    expect(out).toContain('>Office of the President<')
    expect(out).toContain('justify-center')
    expect(out).toContain('aspect-[210/198]')
    expect(out).toContain('border-primary')
    expect(out).toContain('rounded-lg')
    expect(out).toContain('text-center')
    expect(out).not.toContain('Office of the President, From')
    expect(out).not.toContain('javascript:')
    expect(out).not.toContain('Unsafe')
  })

  it('uses All years when the year parameter is explicitly empty', async () => {
    readOrganizationChart.mockResolvedValue({ name: 'USG Executive', slug: 'usg', terms: [] })
    await html(
      OrganizationChartPage({
        params: Promise.resolve({ slug: 'usg' }),
        searchParams: Promise.resolve({ year: '' }),
      }),
    )
    expect(readOrganizationChart).toHaveBeenCalledWith({}, 'usg', null)
  })

  it('shows an honest empty state for an organization with no published people', async () => {
    readOrganizationChart.mockResolvedValue({ name: 'USG Executive', slug: 'usg', terms: [] })
    expect(await html(OrganizationChartPage({ params: Promise.resolve({ slug: 'usg' }) }))).toContain(
      'No people have been published for this organization yet.',
    )
  })

  it('returns not found for an unknown organization slug', async () => {
    readOrganizationChart.mockResolvedValue(null)
    await expect(
      html(OrganizationChartPage({ params: Promise.resolve({ slug: 'missing' }) })),
    ).rejects.toThrow('NOT_FOUND')
  })

  it('link_each_participating_csg_to_its_records', async () => {
    listParticipatingCsgs.mockResolvedValue([{ name: 'CSG One', slug: 'csg-one' }])
    expect(await html(ParticipatingCsgsPage())).toContain(
      'href="/archives/participating-csgs?csg=csg-one"',
    )
  })

  it('show_office_holders_with_unrecorded_dates_and_profile_details', async () => {
    readOffice.mockResolvedValue({
      name: 'Office',
      slug: 'office',
      branch: 'executive',
      organization: 'USG',
      parent: null,
      children: [],
      holders: [
        {
          name: 'Cur',
          start: '2026-06-01T12:00:00.000Z',
          end: null,
          academicYear: 'AY',
          current: true,
          // US1: published holders show all four details.
          position: 'President',
          profilePicture: { url: '/media/cur.png', alt: 'Cur portrait' },
          socialLinks: [{ label: 'Website', url: 'https://cur.example' }],
          corporateEmail: 'cur@example.org',
        },
        { name: 'Unk', start: null, end: null, academicYear: null, current: false },
      ],
    })
    const out = await html(OfficeDetailPage({ params: Promise.resolve({ slug: 'office' }) }))
    // preserved date assertions
    expect(out).toContain('Cur</span> (current)')
    expect(out).toContain('From 1 June 2026')
    expect(out).toContain('Term dates not recorded')
    // INVERTED (was: expect(out).not.toMatch(/mailto:|tel:|@/)):
    // published holder shows position title, profile picture, social links, corporate email
    expect(out).toContain('President')
    expect(out).toContain('src="/media/cur.png"')
    expect(out).toContain('alt="Cur portrait"')
    expect(out).toMatch(/mailto:cur@example\.org/)
    expect(out).toContain('cur@example.org')
    expect(out).toContain('href="https://cur.example"')
    expect(out).toContain('Website')
    // a holder lacking the four details renders none of them (and readOffice only returns published)
    const unk = out.slice(out.indexOf('Unk'))
    expect(unk).not.toContain('mailto:')
    expect(unk).not.toContain('President')
  })

  it('a term with no end date renders no end and no substituted or default date', async () => {
    readOffice.mockResolvedValue({
      name: 'Office', slug: 'office', branch: 'executive', organization: 'USG',
      parent: null, children: [],
      holders: [{
        name: 'Open', start: '2026-06-01T12:00:00.000Z', end: null, academicYear: null, current: true,
      }],
    })
    const out = await html(OfficeDetailPage({ params: Promise.resolve({ slug: 'office' }) }))
    // start shown, no end date rendered, nothing substituted or defaulted
    expect(out).toContain('From 1 June 2026')
    expect(out).not.toContain(' to ')
    expect(out).not.toContain('Until ')
  })

  it('return_not_found_for_missing_offices_and_activities_without_echoing_the_slug', async () => {
    readOffice.mockResolvedValue(null)
    readPublicActivity.mockResolvedValue(null)
    await expect(
      html(OfficeDetailPage({ params: Promise.resolve({ slug: 'secret-draft' }) })),
    ).rejects.toThrow('NOT_FOUND')
    await expect(
      html(OfficeDetailPage({ params: Promise.resolve({ slug: '%E0%A4%A' }) })),
    ).rejects.toThrow('NOT_FOUND')
    const error = await html(ActivityDetailPage({ params: Promise.resolve({ slug: 'x' }) })).catch(
      (e: Error) => e.message,
    )
    expect(error).toBe('NOT_FOUND /activities/x')
  })

  it('render_an_activity_and_omit_unset_fields', async () => {
    readPublicActivity.mockResolvedValue({
      id: 1,
      slug: 'a',
      title: 'Fair',
      eventDate: '2026-11-01T12:00:00.000Z',
      time: null,
      location: 'Hall',
      organization: null,
      academicYear: null,
      description: { root: {} },
      publishedAt: null,
      updatedAt: null,
    })
    const out = await html(ActivityDetailPage({ params: Promise.resolve({ slug: 'a' }) }))
    expect(out).toContain('1 November 2026')
    expect(out).toContain('Hall')
    for (const absent of ['Time', 'Organization', 'Academic year'])
      expect(out).not.toContain(`>${absent}</dt>`)
  })
})
