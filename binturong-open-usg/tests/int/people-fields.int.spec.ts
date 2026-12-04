import { describe, expect, it, vi } from 'vitest'
import type { Field } from 'payload'

import config from '@/payload.config'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

describe('people fields', () => {
  it('requires a text position inside terms', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const terms = people!.fields.find(
      (f): f is Extract<Field, { type: 'array' }> => 'name' in f && f.name === 'terms' && f.type === 'array',
    )
    expect(terms).toBeDefined()
    const position = terms!.fields.find((f) => 'name' in f && f.name === 'position')
    expect(position).toBeDefined()
    expect(position!.type).toBe('text')
    expect((position as { required?: boolean }).required).toBe(true)
  })
})

describe('people fields', () => {
  it('requires a corporateEmail email field at person level', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const corporateEmail = people!.fields.find((f) => 'name' in f && f.name === 'corporateEmail')
    expect(corporateEmail).toBeDefined()
    expect(corporateEmail!.type).toBe('email')
    expect((corporateEmail as { required?: boolean }).required).toBe(true)
  })
})

describe('people fields', () => {
  it('requires a profilePicture upload related to media at person level', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const profilePicture = people!.fields.find((f) => 'name' in f && f.name === 'profilePicture')
    expect(profilePicture).toBeDefined()
    expect(profilePicture!.type).toBe('upload')
    expect((profilePicture as { relationTo?: string }).relationTo).toBe('media')
    expect((profilePicture as { required?: boolean }).required).toBe(true)
  })
})

describe('people fields', () => {
  it('requires a socialLinks array at person level with required inner url', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const socialLinks = people!.fields.find(
      (f): f is Extract<Field, { type: 'array' }> => 'name' in f && f.name === 'socialLinks' && f.type === 'array',
    )
    expect(socialLinks).toBeDefined()
    expect(socialLinks!.type).toBe('array')
    expect((socialLinks as { required?: boolean }).required).toBe(true)
    const url = socialLinks!.fields.find((f) => 'name' in f && f.name === 'url')
    expect(url).toBeDefined()
    expect((url as { required?: boolean }).required).toBe(true)
  })
})

describe('people fields', () => {
  it('all four required profile details are present on the people collection', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const byName = (n: string) => people!.fields.find((f) => 'name' in f && f.name === n)

    const corporateEmail = byName('corporateEmail')
    expect(corporateEmail?.type).toBe('email')
    expect((corporateEmail as { required?: boolean }).required).toBe(true)

    const profilePicture = byName('profilePicture')
    expect(profilePicture?.type).toBe('upload')
    expect((profilePicture as { relationTo?: string }).relationTo).toBe('media')
    expect((profilePicture as { required?: boolean }).required).toBe(true)

    const socialLinks = byName('socialLinks')
    expect(socialLinks?.type).toBe('array')
    expect((socialLinks as { required?: boolean }).required).toBe(true)

    const terms = byName('terms') as Extract<Field, { type: 'array' }>
    const position = terms.fields.find((f) => 'name' in f && f.name === 'position')
    expect(position?.type).toBe('text')
    expect((position as { required?: boolean }).required).toBe(true)
  })
})
