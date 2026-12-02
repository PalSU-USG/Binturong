import { describe, expect, it } from 'vitest'
import configPromise from '@/payload.config'

const config = await configPromise

describe('People date fields', () => {
  it('displays startDate with full month name and year', () => {
    const people = config.collections.find((c) => c.slug === 'people')!
    const termsArray = people.fields.find(
      (f) => 'name' in f && f.name === 'terms',
    ) as { fields: Array<{ name: string; admin?: { date?: { displayFormat?: string } } }> }
    const startDate = termsArray.fields.find((f) => 'name' in f && f.name === 'startDate')!
    expect(startDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
  })

  it('displays endDate with full month name and year', () => {
    const people = config.collections.find((c) => c.slug === 'people')!
    const termsArray = people.fields.find(
      (f) => 'name' in f && f.name === 'terms',
    ) as { fields: Array<{ name: string; admin?: { date?: { displayFormat?: string } } }> }
    const endDate = termsArray.fields.find((f) => 'name' in f && f.name === 'endDate')!
    expect(endDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
  })

  it('preserves dayOnly pickerAppearance on startDate', () => {
    const people = config.collections.find((c) => c.slug === 'people')!
    const termsArray = people.fields.find(
      (f) => 'name' in f && f.name === 'terms',
    ) as { fields: Array<{ name: string; admin?: { date?: { pickerAppearance?: string } } }> }
    const startDate = termsArray.fields.find((f) => 'name' in f && f.name === 'startDate')!
    expect(startDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  it('preserves dayOnly pickerAppearance on endDate', () => {
    const people = config.collections.find((c) => c.slug === 'people')!
    const termsArray = people.fields.find(
      (f) => 'name' in f && f.name === 'terms',
    ) as { fields: Array<{ name: string; admin?: { date?: { pickerAppearance?: string } } }> }
    const endDate = termsArray.fields.find((f) => 'name' in f && f.name === 'endDate')!
    expect(endDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })
})
