import { setLastEditedBy } from '@/fields/lastEditedBy'
import {
  domainHistory,
  retainDomainAudit,
  domainTransitionComponents,
} from './shared/domainPublicationFields'
import { domainTransitionEndpoints } from './shared/domainTransitionEndpoints'
import { APIError, type CollectionConfig, type Payload } from 'payload'

import { authenticated } from '@/access/authenticated'
import { deleteDraftContent, readPublishedOrStaff } from '@/access/contentAccess'
import { plainFields } from '@/admin/plainFields'
import { protectDomainWrites } from './shared/protectDomainWrites'
import { protectDomainReferences, validateDomainReferences } from './shared/protectDomainReferences'

/** UTC calendar-day key, or null. Uniqueness is by date range, not label. */
const dayKey = (value: unknown): string | null => {
  if (typeof value !== 'string' && !(value instanceof Date)) return null
  const t = value instanceof Date ? value.getTime() : Date.parse(value)
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10)
}

/** FR-008: exactly one academic-year record per date range. No DB UNIQUE index. */
export const enforceAcademicYearUniqueness = async ({
  data,
  originalDoc,
  req,
  operation,
}: {
  data: { startDate?: unknown; endDate?: unknown }
  originalDoc?: { id?: number | string } | null
  req: { payload: Payload }
  operation: string
}): Promise<void> => {
  const start = dayKey(data.startDate)
  const end = dayKey(data.endDate)
  // Legacy rows with missing dates are not part of the uniqueness constraint.
  if (!start || !end) return
  const selfID = operation === 'update' ? (originalDoc?.id ?? null) : null
  const { docs } = await req.payload.find({
    collection: 'academic-years',
    depth: 0,
    draft: true,
    overrideAccess: true,
    pagination: false,
    req,
  })
  for (const doc of docs) {
    if (selfID !== null && String((doc as { id?: number | string }).id) === String(selfID))
      continue
    const d = doc as { startDate?: unknown; endDate?: unknown }
    if (dayKey(d.startDate) === start && dayKey(d.endDate) === end) {
      throw new APIError(
        'An academic year already exists for this date range. Choose the existing year instead of creating a duplicate.',
        400,
      )
    }
  }
}

export const AcademicYears: CollectionConfig = {
  slug: 'academic-years',
  endpoints: domainTransitionEndpoints('academic-years'),
  labels: { singular: 'Academic year', plural: 'Academic years' },
  admin: {
    group: 'Records',
    description: 'School years used to group records.',
    components: domainTransitionComponents,
    useAsTitle: 'label',
    defaultColumns: ['label', 'startDate', 'endDate', '_status'],
  },
  access: {
    create: authenticated,
    read: readPublishedOrStaff,
    readVersions: authenticated,
    update: authenticated,
    delete: deleteDraftContent,
  },
  fields: [
    ...plainFields(
      [
        { name: 'label', type: 'text', required: true },
        { name: 'startDate', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
        { name: 'endDate', type: 'date', required: true, admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
      ],
      {
        label: {
          label: 'Academic year',
          help: 'How the year is written, for example "2026-2027".',
        },
        startDate: { label: 'Starts on', help: 'The first day of the academic year.' },
        endDate: { label: 'Ends on', help: 'The last day of the academic year.' },
      },
    ),
    ...domainHistory('label'),
  ],
  hooks: {
    beforeOperation: [protectDomainWrites, protectDomainReferences],
    beforeChange: [
      retainDomainAudit,
      setLastEditedBy,
      validateDomainReferences,
      enforceAcademicYearUniqueness,
    ],
  },
  versions: { drafts: { autosave: false, schedulePublish: true }, maxPerDoc: 50 },
}
