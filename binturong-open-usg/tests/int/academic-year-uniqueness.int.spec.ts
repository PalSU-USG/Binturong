import { describe, expect, it, vi } from 'vitest'
import config from '@/payload.config'
import { enforceAcademicYearUniqueness } from '@/collections/AcademicYears'
import { validateDomainReferences } from '@/collections/shared/protectDomainReferences'
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

const payloadWithDocs = (docs: unknown[]) => ({ payload: { find: vi.fn(async () => ({ docs })) } }) as never
const callU = (data: { startDate?: string; endDate?: string }, docs: unknown[], operation = 'create', originalDoc?: { id?: number }) =>
  enforceAcademicYearUniqueness({ data, operation, originalDoc: originalDoc ?? null, req: payloadWithDocs(docs) })

describe('academic-year required + uniqueness + ordering', () => {
  it('label/start/end required', async () => {
    const resolved = await config
    const y = resolved.collections.find((c) => c.slug === 'academic-years')!
    for (const n of ['label','startDate','endDate']) expect((y.fields.find((x)=>'name' in x && x.name===n) as {required?:boolean}).required, n).toBe(true)
  })
  it('end before start refused naming field', async () => {
    await expect(validateDomainReferences({ collection: {slug:'academic-years'} as never, data: { label:'X', startDate:'2027-06-01', endDate:'2026-06-01' }, originalDoc: undefined, operation:'create', req: { payload: { findByID: vi.fn() } } as never, context: {} as never } as never)).rejects.toThrow(/endDate|End date/i)
  })
  it('same range duplicate refused; same label diff range ok; legacy no-date ok; self excluded', async () => {
    const ex = [{ id:1, label:'A', startDate:'2026-06-01T00:00:00.000Z', endDate:'2027-05-31T00:00:00.000Z' }]
    await expect(callU({startDate:'2026-06-01',endDate:'2027-05-31'}, ex)).rejects.toThrow(/already exists|duplicate/i)
    await expect(callU({startDate:'2027-06-01',endDate:'2028-05-31'}, ex)).resolves.toBeUndefined()
    await expect(callU({startDate:'2026-06-01',endDate:'2027-05-31'}, [{id:1,startDate:null,endDate:null}])).resolves.toBeUndefined()
    await expect(callU({startDate:'2026-06-01',endDate:'2027-05-31'}, ex, 'update', {id:1})).resolves.toBeUndefined()
  })
})
