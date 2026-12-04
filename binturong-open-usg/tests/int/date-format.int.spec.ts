import { describe, expect, it } from 'vitest'
import configPromise from '@/payload.config'

const config = await configPromise

describe('Admin date fields display format', () => {
  // Academic Years
  it('displays Academic Years startDate with full month name and year', () => {
    const academicYears = config.collections.find((c) => c.slug === 'academic-years')!
    const startDate = academicYears.fields.find(
      (f) => 'name' in f && f.name === 'startDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(startDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(startDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  it('displays Academic Years endDate with full month name and year', () => {
    const academicYears = config.collections.find((c) => c.slug === 'academic-years')!
    const endDate = academicYears.fields.find(
      (f) => 'name' in f && f.name === 'endDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(endDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(endDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  // Reports
  it('displays Reports periodStartDate with full month name and year', () => {
    const reports = config.collections.find((c) => c.slug === 'reports')!
    const periodStartDate = reports.fields.find(
      (f) => 'name' in f && f.name === 'periodStartDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(periodStartDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(periodStartDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  it('displays Reports periodEndDate with full month name and year', () => {
    const reports = config.collections.find((c) => c.slug === 'reports')!
    const periodEndDate = reports.fields.find(
      (f) => 'name' in f && f.name === 'periodEndDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(periodEndDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(periodEndDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  // Issuances
  it('displays Issuances issuedDate with full month name and year', () => {
    const issuances = config.collections.find((c) => c.slug === 'issuances')!
    const issuedDate = issuances.fields.find(
      (f) => 'name' in f && f.name === 'issuedDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(issuedDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(issuedDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  it('displays Issuances effectiveDate with full month name and year', () => {
    const issuances = config.collections.find((c) => c.slug === 'issuances')!
    const effectiveDate = issuances.fields.find(
      (f) => 'name' in f && f.name === 'effectiveDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(effectiveDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(effectiveDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  // Activities
  it('displays Activities eventDate with full month name and year', () => {
    const activities = config.collections.find((c) => c.slug === 'activities')!
    const eventDate = activities.fields.find(
      (f) => 'name' in f && f.name === 'eventDate',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(eventDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(eventDate.admin?.date?.pickerAppearance).toBe('dayOnly')
  })

  // Posts
  it('displays Posts publishedAt with full month name and year', () => {
    const posts = config.collections.find((c) => c.slug === 'posts')!
    const publishedAt = posts.fields.find(
      (f) => 'name' in f && f.name === 'publishedAt',
    ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
    expect(publishedAt.admin?.date?.displayFormat).toBe('MMMM d, yyyy h:mm a')
    expect(publishedAt.admin?.date?.pickerAppearance).toBe('dayAndTime')
  })

  // Pages
  it('displays Pages publishedAt with full month name and year', () => {
    const pages = config.collections.find((c) => c.slug === 'pages')!
    const findField = (fields: typeof pages.fields): unknown =>
      fields.find((f) => 'name' in f && f.name === 'publishedAt') ??
      fields
        .flatMap((f) => ('fields' in f && Array.isArray(f.fields) ? f.fields : []))
        .find((f) => 'name' in f && f.name === 'publishedAt')
    const publishedAt = findField(pages.fields) as {
      admin?: { date?: { displayFormat?: string; pickerAppearance?: string } }
    }
    expect(publishedAt.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
    expect(publishedAt.admin?.date?.pickerAppearance).toBe('dayAndTime')
  })
})

describe('people term dates (US2)', () => {
  it('terms.startDate and terms.endDate use full month, day, four-digit year', async () => {
    const resolved = await configPromise
    const people = resolved.collections.find((c) => c.slug === 'people')!
    const terms = people.fields.find(
      (f) => 'name' in f && f.name === 'terms' && f.type === 'array',
    ) as { fields: { name?: string; admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }[] }
    for (const name of ['startDate', 'endDate']) {
      const field = terms.fields.find((f) => f.name === name)!
      expect(field.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
      expect(field.admin?.date?.pickerAppearance).toBe('dayOnly')
    }
  })
})
