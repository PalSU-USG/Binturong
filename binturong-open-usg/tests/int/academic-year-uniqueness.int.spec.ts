import { describe, expect, it, vi } from 'vitest'

import config from '@/payload.config'
import { enforceAcademicYearUniqueness } from '@/collections/AcademicYears'
import { validateDomainReferences } from '@/collections/shared/protectDomainReferences'

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

const payloadWithDocs = (docs: unknown[]) =>
  ({ payload: { find: vi.fn(async () => ({ docs })) } }) as never

const callUniqueness = (data: { startDate?: string; endDate?: string }, docs: unknown[], operation = 'create', originalDoc?: { id?: number }) =>
  enforceAcademicYearUniqueness({ data, operation, originalDoc: originalDoc ?? null, req: payloadWithDocs(docs) })

describe('academic year required dates (FR-015)', () => {
  it('label, startDate, endDate are all required', async () => {
    const resolved = await config
    const years = resolved.collections.find((c) => c.slug === 'academic-years')!
    for (const name of ['label', 'startDate', 'endDate']) {
      const f = years.fields.find((x) => 'name' in x && x.name === name)!
      expect((f as { required?: boolean }).required, name).toBe(true)
    }
  })
})

describe('start before end (FR-015)', () => {
  it('end before start is refused, naming the offending field', async () => {
    await expect(
      validateDomainReferences({
        collection: { slug: 'academic-years' } as never,
        data: { label: 'X', startDate: '2027-06-01', endDate: '2026-06-01' },
        originalDoc: undefined,
        operation: 'create',
        req: { payload: { findByID: vi.fn() } } as never,
        context: {} as never,
      } as never),
    ).rejects.toThrow(/endDate|End date/i)
  })
})

describe('academic-year uniqueness by date range (FR-008)', () => {
  it('same date range created again is refused (even though label differs)', async () => {
    const existing = [{ id: 1, label: '2026-2027', startDate: '2026-06-01T00:00:00.000Z', endDate: '2027-05-31T00:00:00.000Z' }]
    await expect(callUniqueness({ startDate: '2026-06-01', endDate: '2027-05-31' }, existing)).rejects.toThrow(/already exists|duplicate/i)
  })

  it('same label but different date range is permitted', async () => {
    const existing = [{ id: 1, label: '2026-2027', startDate: '2026-06-01T00:00:00.000Z', endDate: '2027-05-31T00:00:00.000Z' }]
    await expect(callUniqueness({ startDate: '2027-06-01', endDate: '2028-05-31' }, existing)).resolves.toBeUndefined()
  })

  it('a legacy row with no dates is readable/selectable and does not block uniqueness', async () => {
    const existing = [{ id: 1, label: 'old', startDate: null, endDate: null }]
    await expect(callUniqueness({ startDate: '2026-06-01', endDate: '2027-05-31' }, existing)).resolves.toBeUndefined()
    // and a legacy no-date row itself is not rejected
    await expect(callUniqueness({ startDate: undefined, endDate: undefined }, existing)).resolves.toBeUndefined()
  })

  it('on update, the record itself is excluded from the duplicate check', async () => {
    const existing = [{ id: 5, label: 'X', startDate: '2026-06-01T00:00:00.000Z', endDate: '2027-05-31T00:00:00.000Z' }]
    await expect(
      callUniqueness({ startDate: '2026-06-01', endDate: '2027-05-31' }, existing, 'update', { id: 5 }),
    ).resolves.toBeUndefined()
  })
})
