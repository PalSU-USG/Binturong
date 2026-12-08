import { describe, expect, it, vi } from 'vitest'
import type { Field } from 'payload'

import config from '@/payload.config'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

describe('people fields', () => {
  it('offers the ordered position list, Other, and a conditional custom title', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const terms = people!.fields.find(
      (f): f is Extract<Field, { type: 'array' }> => 'name' in f && f.name === 'terms' && f.type === 'array',
    )
    expect(terms).toBeDefined()
    const position = terms!.fields.find(
      (f): f is Extract<Field, { type: 'select' }> => 'name' in f && f.name === 'position',
    )
    expect(position?.type).toBe('select')
    expect(position?.options[0]).toMatchObject({ label: 'President', value: 'p01' })
    expect(position?.options[1]).toMatchObject({ label: 'Vice President', value: 'p36' })
    expect(position?.options.at(-1)).toMatchObject({ label: 'Other', value: 'other' })
    const other = terms!.fields.find((f) => 'name' in f && f.name === 'positionOther')
    expect(other?.type).toBe('text')
  })
})

describe('people fields', () => {
  it('supports an optional corporateEmail email field at person level', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const corporateEmail = people!.fields.find((f) => 'name' in f && f.name === 'corporateEmail')
    expect(corporateEmail).toBeDefined()
    expect(corporateEmail!.type).toBe('email')
    expect((corporateEmail as { required?: boolean }).required).toBeFalsy()
  })
})

describe('people fields', () => {
  it('supports an optional profilePicture upload related to media at person level', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const profilePicture = people!.fields.find((f) => 'name' in f && f.name === 'profilePicture')
    expect(profilePicture).toBeDefined()
    expect(profilePicture!.type).toBe('upload')
    expect((profilePicture as { relationTo?: string }).relationTo).toBe('media')
    expect((profilePicture as { required?: boolean }).required).not.toBe(true)
  })
})

describe('people fields', () => {
  it('supports an optional socialLinks array at person level with required inner url', async () => {
    const resolved = await config
    const people = resolved.collections.find((c) => c.slug === 'people')
    expect(people).toBeDefined()
    const socialLinks = people!.fields.find(
      (f): f is Extract<Field, { type: 'array' }> => 'name' in f && f.name === 'socialLinks' && f.type === 'array',
    )
    expect(socialLinks).toBeDefined()
    expect(socialLinks!.type).toBe('array')
    expect((socialLinks as { required?: boolean }).required).toBeFalsy()
    const url = socialLinks!.fields.find((f) => 'name' in f && f.name === 'url')
    expect(url).toBeDefined()
    expect((url as { required?: boolean }).required).toBe(true)
  })
})
