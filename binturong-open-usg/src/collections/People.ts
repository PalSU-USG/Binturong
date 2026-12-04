import { setLastEditedBy } from '@/fields/lastEditedBy'
import {
  domainHistory,
  retainDomainAudit,
  domainTransitionComponents,
} from './shared/domainPublicationFields'
import { domainTransitionEndpoints } from './shared/domainTransitionEndpoints'
import type { CollectionConfig } from 'payload'
import { authenticated } from '@/access/authenticated'
import { getActiveAccount } from '@/access/activeAccount'
import { deleteDraftContent, readPublishedOrStaff } from '@/access/contentAccess'
import { plainFields } from '@/admin/plainFields'
import { protectDomainWrites } from './shared/protectDomainWrites'
import { protectDomainReferences, validateDomainReferences } from './shared/protectDomainReferences'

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
          access: { read: async ({ req }) => Boolean(await getActiveAccount(req)) },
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
            { name: 'position', type: 'text' },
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
        { name: 'profilePicture', type: 'upload', relationTo: 'media' },
      ],
      {
        name: { label: 'Full name', help: 'The name as it should appear on the site.' },
        corporateEmail: {
          label: 'Official email',
          help: 'Optional. Visible to signed-in staff only, not on the public site.',
        },
        terms: {
          label: 'Positions held',
          help: 'Each time this person held an office. Add one row per position.',
        },
        'terms.office': { label: 'Office', help: 'The office held.' },
        'terms.position': { label: 'Position', help: 'The role or position held.' },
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
