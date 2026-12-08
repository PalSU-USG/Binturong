import { slugField, ValidationError, type FieldHook, type RowField } from 'payload'
import { slugify } from 'payload/shared'
import { hasDomainKey } from '@/collections/shared/hasDomainKey'
import { plainSlug } from './plainSlug'

const uniqueDomainSlug =
  (useAsSlug: 'name' | 'label' | 'title'): FieldHook =>
  async ({ collection, data, originalDoc, req, value }) => {
    if (!collection) return value
    let canonical: { id: number; slug?: string; publishedAt?: string } | null | undefined
    if (originalDoc?.id) {
      // The enclosing write holds authority; native draft selection can return an older tied version.
      canonical = await req.payload.db.findOne<{
        id: number
        slug?: string
        publishedAt?: string
      }>({
        collection: collection.slug,
        where: { id: { equals: originalDoc.id } },
        select: { slug: true, publishedAt: true },
        req,
      })
      if (canonical?.publishedAt && canonical.slug !== value)
        throw new ValidationError({
          collection: collection.slug,
          req,
          errors: [
            {
              path: 'slug',
              message:
                'The published slug is permanent. A correction requires a redirect migration.',
            },
          ],
        })
    }
    // A first save before the name exists leaves the stock generator with an empty slug and
    // turns its checkbox off. Fill only an empty slug, and never after first publication.
    let next = value
    if ((typeof next !== 'string' || !next.trim()) && !canonical?.publishedAt) {
      const source =
        (data as Record<string, unknown> | undefined)?.[useAsSlug] ??
        (originalDoc as Record<string, unknown> | undefined)?.[useAsSlug]
      if (typeof source === 'string' && source.trim()) next = slugify(source)
    }
    if (typeof next !== 'string' || !next) return next
    if (await hasDomainKey(req, collection.slug, { slug: { equals: next } }, originalDoc?.id))
      throw new ValidationError({
        collection: collection.slug,
        req,
        errors: [
          { path: 'slug', message: 'This slug is already used by another record or draft.' },
        ],
      })
    return next
  }

export function domainSlug(useAsSlug: 'name' | 'label' | 'title'): RowField {
  return plainSlug(
    slugField({
      useAsSlug,
      overrides: (row) => ({
        ...row,
        fields: row.fields.map((field) =>
          field.type === 'text' && field.name === 'slug'
            ? {
                ...field,
                hooks: {
                  ...field.hooks,
                  beforeChange: [
                    ...(field.hooks?.beforeChange ?? []),
                    uniqueDomainSlug(useAsSlug),
                  ],
                },
              }
            : field.type === 'checkbox' && field.name === 'generateSlug'
              ? {
                  ...field,
                  hooks: {
                    ...field.hooks,
                    beforeChange: [
                      async (args) => {
                        const generate = args.value === true
                        let value = args.value
                        for (const hook of field.hooks?.beforeChange ?? [])
                          value = await hook({ ...args, value })
                        if (generate)
                          await uniqueDomainSlug(useAsSlug)({ ...args, value: args.data?.slug })
                        return value
                      },
                    ],
                  },
                }
              : field,
        ),
      }),
    }),
  )
}
