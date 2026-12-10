import type { DefaultDocumentIDType, Payload, Where } from 'payload'
import type { Media } from '@/payload-types'
import { comparePositions, resolvePosition } from '@/collections/People/positions'

import { resolveHolders, type Holder } from './holders'
import type { Branch, OfficeInput } from './officeTree'

const base = { overrideAccess: false, draft: false, depth: 0 } as const
const published: Where = { _status: { equals: 'published' } }
const relId = (value: unknown): DefaultDocumentIDType | null => {
  const id = value && typeof value === 'object' ? (value as { id?: unknown }).id : value
  if (typeof id === 'string' && id)
    return id as unknown as DefaultDocumentIDType
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
    ? (id as unknown as DefaultDocumentIDType)
    : null
}
const branchOf = (v: unknown): Branch | null =>
  v === 'executive' || v === 'legislative' || v === 'judicial' ? v : null
const usable = (slug: unknown): slug is string =>
  typeof slug === 'string' && slug.length > 0 && slug.length <= 200 && !slug.includes('\0')

/** Published offices of published USG organizations. Anything unpublished is absent. */
export async function listOffices(payload: Payload): Promise<OfficeInput[]> {
  const orgs = await payload.find({
    collection: 'organizations',
    ...base,
    pagination: false,
    select: { kind: true },
    where: { and: [published, { kind: { equals: 'usg' } }] },
  })
  const ids = orgs.docs.map((o) => o.id)
  if (!ids.length) return []
  const { docs } = await payload.find({
    collection: 'offices',
    ...base,
    pagination: false,
    sort: 'name',
    select: { name: true, slug: true, branch: true, parent: true },
    where: { and: [published, { organization: { in: ids } }] },
  })
  return docs.flatMap((o) =>
    usable(o.slug)
      ? [
          {
            id: String(o.id) as unknown as DefaultDocumentIDType,
            name: o.name,
            slug: o.slug,
            branch: branchOf(o.branch),
            parent: (relId(o.parent) ?? null) as OfficeInput['parent'],
          },
        ]
      : [],
  )
}

export type OfficePage = {
  name: string
  slug: string
  branch: Branch | null
  organization: string | null
  parent: { name: string; slug: string } | null
  children: { name: string; slug: string }[]
  holders: Holder[]
}

export type OrganizationEntry = { id: DefaultDocumentIDType; name: string; slug: string }

/** Published organizations with a usable slug. An entry that cannot open is not listed. */
export async function listOrganizations(payload: Payload): Promise<OrganizationEntry[]> {
  const { docs } = await payload.find({
    collection: 'organizations',
    ...base,
    pagination: false,
    sort: 'name',
    select: { name: true, slug: true },
    where: published,
  })
  return docs.flatMap((o) =>
    usable(o.slug)
      ? [{ id: String(o.id) as unknown as DefaultDocumentIDType, name: o.name, slug: o.slug }]
      : [],
  )
}

export type OrganizationTerm = {
  key: string
  personName: string
  position: string | null
  officeName: string
  startDate: string | null
  endDate: string | null
  profilePicture: Media | DefaultDocumentIDType | null
  corporateEmail: string | null
  socialLinks: { label: string | null; url: string }[]
}

export type OrganizationChart = {
  name: string
  slug: string
  terms: OrganizationTerm[]
}

const dateText = (value: unknown): string | null =>
  typeof value === 'string' && value ? value : null

/** One published organization with one card per published person term in its offices. */
export async function readOrganizationChart(
  payload: Payload,
  slug: string,
  yearSlug: string | null = null,
): Promise<OrganizationChart | null> {
  if (!usable(slug)) return null
  const found = await payload.find({
    collection: 'organizations',
    ...base,
    limit: 1,
    where: { and: [{ slug: { equals: slug } }, published] },
  })
  const org = found.docs[0]
  if (!org || !usable(org.slug)) return null

  let yearID: DefaultDocumentIDType | null = null
  if (yearSlug) {
    const year = await payload.find({
      collection: 'academic-years',
      ...base,
      limit: 1,
      where: { and: [{ slug: { equals: yearSlug } }, published] },
    })
    yearID = year.docs[0] ? String(year.docs[0].id) as unknown as DefaultDocumentIDType : null
    if (!yearID) return { name: org.name, slug: org.slug, terms: [] }
  }

  const offices = await payload.find({
    collection: 'offices',
    ...base,
    pagination: false,
    sort: 'name',
    select: { name: true },
    where: { and: [published, { organization: { equals: org.id } }] },
  })
  const officeNames = new Map(
    offices.docs.map((o) => [String(o.id) as unknown as DefaultDocumentIDType, o.name]),
  )
  if (!officeNames.size) return { name: org.name, slug: org.slug, terms: [] }

  const people = await payload.find({
    collection: 'people',
    ...base,
    depth: 1,
    pagination: false,
    sort: 'name',
    select: {
      name: true,
      terms: true,
      profilePicture: true,
      corporateEmail: true,
      socialLinks: true,
    },
    where: { and: [published, { 'terms.office': { in: [...officeNames.keys()] } }] },
  })
  const terms: OrganizationTerm[] = []
  for (const person of people.docs)
    for (const term of person.terms ?? []) {
      const officeID = relId(term.office)
      if (!officeID || !officeNames.has(officeID)) continue
      if (yearID && relId(term.academicYear) !== yearID) continue
      terms.push({
        key: `${person.id}-${term.id ?? `${officeID}-${terms.length}`}`,
        personName: person.name ?? '',
        position: resolvePosition(term.position, term.positionOther),
        officeName: officeNames.get(officeID)!,
        startDate: dateText(term.startDate),
        endDate: dateText(term.endDate),
        profilePicture: (person.profilePicture ?? null) as OrganizationTerm['profilePicture'],
        corporateEmail:
          typeof person.corporateEmail === 'string' && person.corporateEmail.trim()
            ? person.corporateEmail.trim()
            : null,
        socialLinks: (person.socialLinks ?? []).flatMap((link) =>
          typeof link?.url === 'string' && link.url.trim()
            ? [
                {
                  label:
                    typeof link.label === 'string' && link.label.trim() ? link.label.trim() : null,
                  url: link.url,
                },
              ]
            : [],
        ),
      })
    }
  terms.sort(comparePositions)
  return { name: org.name, slug: org.slug, terms }
}

/** One published office with its published parent, children and holders. No person pages exist. */
export async function readOffice(
  payload: Payload,
  slug: string,
  now: Date = new Date(),
): Promise<OfficePage | null> {
  if (!usable(slug)) return null
  const found = await payload.find({
    collection: 'offices',
    ...base,
    limit: 1,
    where: { and: [{ slug: { equals: slug } }, published] },
  })
  const office = found.docs[0]
  if (!office || !usable(office.slug)) return null

  const parentID = relId(office.parent)
  const orgID = relId(office.organization)
  const [org, parent, children, people] = await Promise.all([
    orgID
      ? payload.find({
          collection: 'organizations',
          ...base,
          limit: 1,
          select: { name: true },
          where: { and: [{ id: { equals: orgID } }, published] },
        })
      : null,
    parentID
      ? payload.find({
          collection: 'offices',
          ...base,
          limit: 1,
          select: { name: true, slug: true },
          where: { and: [{ id: { equals: parentID } }, published] },
        })
      : null,
    payload.find({
      collection: 'offices',
      ...base,
      pagination: false,
      sort: 'name',
      select: { name: true, slug: true },
      where: { and: [{ parent: { equals: office.id } }, published] },
    }),
    payload.find({
      collection: 'people',
      ...base,
      pagination: false,
      select: {
        name: true,
        terms: true,
        corporateEmail: true,
        profilePicture: true,
        socialLinks: true,
      },
      where: { and: [{ 'terms.office': { equals: office.id } }, published] },
    }),
  ])
  const yearIDs = people.docs.flatMap((p) =>
    (p.terms ?? []).flatMap((t) =>
      String(relId(t.office)) === String(office.id) ? (relId(t.academicYear) ?? []) : [],
    ),
  )
  const years = yearIDs.length
    ? await payload.find({
        collection: 'academic-years',
        ...base,
        pagination: false,
        select: { label: true, startDate: true, endDate: true },
        where: { and: [{ id: { in: [...new Set(yearIDs)] } }, published] },
      })
    : null
  const yearById = new Map((years?.docs ?? []).map((y) => [y.id, y]))
  // `base` sets depth: 0, so profilePicture arrives as a raw media id; fetch those in one query.
  // Media has no draft status, so only the published filter is omitted (not applied) for it.
  const pictureIDs = people.docs.flatMap((p) => {
    const id = relId(p.profilePicture)
    return id ? [id] : []
  })
  const pictures = pictureIDs.length
    ? await payload.find({
        collection: 'media',
        ...base,
        pagination: false,
        select: { url: true, alt: true, mimeType: true },
        where: { id: { in: [...new Set(pictureIDs)] } },
      })
    : null
  const pictureById = new Map(
    (pictures?.docs ?? []).map((m) => [String(m.id) as unknown as DefaultDocumentIDType, m]),
  )
  const terms = people.docs.flatMap((p) => {
    const picId = relId(p.profilePicture)
    const pic = picId ? pictureById.get(picId) : undefined
    const profilePicture = pic
      ? { url: pic.url ?? null, alt: pic.alt ?? null }
      : null
    const socialLinks = (p.socialLinks ?? [])
      .filter((l) => typeof l.url === 'string' && /^(https?:\/\/|mailto:)/i.test(l.url.trim()))
      .map((l) => ({ label: l.label ?? null, url: l.url.trim() }))
    return (p.terms ?? [])
      .filter((t) => String(relId(t.office)) === String(office.id))
      .map((t) => ({
        name: p.name,
        startDate: t.startDate,
        endDate: t.endDate,
        academicYear: (() => {
          const ayId = relId(t.academicYear)
          return ayId ? (yearById.get(ayId) ?? null) : null
        })(),
        position: t.position,
        positionOther: t.positionOther,
        corporateEmail: p.corporateEmail ?? null,
        profilePicture,
        socialLinks,
      }))
  })
  const pick = (d?: { name: string; slug?: string | null }) =>
    d && usable(d.slug) ? { name: d.name, slug: d.slug } : null
  return {
    name: office.name,
    slug: office.slug,
    branch: branchOf(office.branch),
    organization: org?.docs[0]?.name ?? null,
    parent: pick(parent?.docs[0]),
    children: children.docs.flatMap((c) => pick(c) ?? []),
    holders: resolveHolders(terms, now),
  }
}

export type ParticipatingCsg = { name: string; slug: string }

/** Published CSGs marked as participating. Zero is a valid, honest answer. */
export async function listParticipatingCsgs(payload: Payload): Promise<ParticipatingCsg[]> {
  const { docs } = await payload.find({
    collection: 'organizations',
    ...base,
    pagination: false,
    sort: 'name',
    select: { name: true, slug: true },
    where: { and: [published, { kind: { equals: 'csg' } }, { participating: { equals: true } }] },
  })
  return docs.flatMap((o) => (usable(o.slug) ? [{ name: o.name, slug: o.slug }] : []))
}
