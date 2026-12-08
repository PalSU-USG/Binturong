import { setLastEditedBy } from '@/fields/lastEditedBy'
import { OTHER_POSITION, positionOptions } from './People/positions'
import {
  domainHistory,
  retainDomainAudit,
  domainTransitionComponents,
} from './shared/domainPublicationFields'
import { domainTransitionEndpoints } from './shared/domainTransitionEndpoints'
import type { CollectionConfig, PayloadRequest } from 'payload'
import { authenticated } from '@/access/authenticated'
import { deleteDraftContent, readPublishedOrStaff } from '@/access/contentAccess'
import { plainFields } from '@/admin/plainFields'
import { protectDomainWrites } from './shared/protectDomainWrites'
import { protectDomainReferences, validateDomainReferences } from './shared/protectDomainReferences'

/** Profile picture: only these formats, at most 5 MB. Checked on the referenced media record. */
export const PROFILE_PICTURE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const PROFILE_PICTURE_MAX_BYTES = 5 * 1024 * 1024

export async function validateProfilePicture(
  value: unknown,
  { req }: { req?: PayloadRequest },
): Promise<true | string> {
  // Absence is handled by `required`; only validate a supplied picture.
  if (value === undefined || value === null || value === '') return true

  const id =
    typeof value === 'number' || typeof value === 'string'
      ? value
      : typeof value === 'object' && 'id' in (value as { id?: unknown })
        ? (value as { id?: unknown }).id
        : null
  if (id === null || id === undefined || id === '')
    return 'Profile picture must reference a media item.'

  let media: { mimeType?: string | null; filesize?: number | null } | null = null
  try {
    media = (await req!.payload.findByID({
      collection: 'media',
      id: id as number | string,
      depth: 0,
      overrideAccess: true,
      req,
    })) as { mimeType?: string | null; filesize?: number | null } | null
  } catch {
    media = null
  }
  if (!media) return 'Profile picture must reference an existing media item.'

  const mime = (media.mimeType ?? '').toLowerCase()
  if (!PROFILE_PICTURE_MIME_TYPES.includes(mime as (typeof PROFILE_PICTURE_MIME_TYPES)[number])) {
    return 'Profile picture must be a JPEG, PNG, or WebP image.'
  }
  if (typeof media.filesize !== 'number' || media.filesize > PROFILE_PICTURE_MAX_BYTES) {
    return 'Profile picture must be no larger than 5 MB.'
  }
  return true
}

export const People: CollectionConfig = {
  slug: 'people',
  endpoints: domainTransitionEndpoints('people'),
  labels: { singular: 'Person', plural: 'People' },
  admin: {
    group: 'People & Offices',
    description: 'Officials and members shown on the site.',
    components: domainTransitionComponents,
    useAsTitle: 'name',
    defaultColumns: ['name', '_status'],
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
        { name: 'name', type: 'text', required: true },
        {
          name: 'corporateEmail',
          type: 'email',
          // Official contact address, public on published people. Drafts stay staff-only via
          // the collection read rule.
          access: { read: () => true },
        },
        {
          name: 'terms',
          type: 'array',
          fields: [
            {
              name: 'office',
              type: 'relationship',
              relationTo: 'offices',
              required: true,
              index: true,
            },
            {
              name: 'position',
              type: 'select',
              options: [...positionOptions, { label: 'Other', value: OTHER_POSITION }],
            },
            {
              name: 'positionOther',
              type: 'text',
              admin: {
                condition: (_data, siblingData) => siblingData?.position === OTHER_POSITION,
              },
            },
            { name: 'startDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
            { name: 'endDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
            {
              name: 'academicYear',
              type: 'relationship',
              relationTo: 'academic-years',
              index: true,
            },
          ],
        },
        {
          name: 'socialLinks',
          type: 'array',
          fields: [
            { name: 'label', type: 'text' },
            { name: 'url', type: 'text', required: true },
          ],
        },
        {
          name: 'profilePicture',
          type: 'upload',
          relationTo: 'media',
          validate: validateProfilePicture,
        },
      ],
      {
        name: { label: 'Full name', help: 'The name as it should appear on the site.' },
        corporateEmail: {
          label: 'Official email',
          help: 'Optional. Use an official contact address intended for the public site.',
        },
        terms: {
          label: 'Positions held',
          help: 'Each time this person held an office. Add one row per position.',
        },
        'terms.office': { label: 'Office', help: 'The office held.' },
        'terms.position': {
          label: 'Position',
          help: 'The role or position held. Choose Other to type one not listed.',
          options: Object.fromEntries(positionOptions.map(({ label, value }) => [value, label])),
        },
        'terms.positionOther': {
          label: 'Other position',
          help: 'The position title when it is not in the list.',
        },
        'terms.startDate': {
          label: 'Started on',
          help: 'Optional. The first day in this position.',
        },
        'terms.endDate': {
          label: 'Ended on',
          help: 'Optional. Leave empty if the person still holds it.',
        },
        'terms.academicYear': {
          label: 'Academic year',
          help: 'Optional. The school year of this position.',
        },
        socialLinks: {
          label: 'Links',
          help: 'Optional. Public profiles or contact links for this person.',
        },
        'socialLinks.label': {
          label: 'Link label',
          help: 'Optional. Short name such as Facebook or Email.',
        },
        'socialLinks.url': {
          label: 'Link address',
          help: 'The full web address for this link.',
        },
        profilePicture: {
          label: 'Profile photo',
          help: 'Optional. A photo shown alongside this person on the site.',
        },
      },
    ),
    ...domainHistory('name'),
  ],
  hooks: {
    beforeOperation: [protectDomainWrites, protectDomainReferences],
    beforeChange: [retainDomainAudit, setLastEditedBy, validateDomainReferences],
  },
  versions: { drafts: { autosave: false, schedulePublish: true }, maxPerDoc: 50 },
}
