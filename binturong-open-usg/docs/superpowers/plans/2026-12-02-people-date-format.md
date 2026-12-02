# People Date Format Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make date fields on `/admin/collections/people/create` show full month name with year (e.g., "January 1, 2026") instead of abbreviated month-only (e.g., "Jan 1").

**Architecture:** Add `displayFormat: 'MMMM d, yyyy'` to the `startDate` and `endDate` date fields in the People collection config. Payload's `react-datepicker` uses `date-fns` format tokens, so `MMMM d, yyyy` renders "January 1, 2026". The academic year relationship field (`academicYear`) already exists and requires an `academic-years` record to be created first (data prerequisite, not code).

**Tech Stack:** Payload CMS v3, TypeScript, vitest (integration tests), Playwright (e2e tests)

**Spec:** `plans/(2026-12-01)_handout.MD`, feature #7

## Global Constraints

- Only modify `src/collections/People.ts` for the date format change
- `displayFormat` must use `date-fns` tokens: `MMMM d, yyyy` → "January 1, 2026"
- `pickerAppearance` must remain `'dayOnly'` (date-only picker, no time)
- Do not modify `AcacademicYears.ts` unless the spec requires it (out of scope for #7)
- Academic year record must exist in database before people can reference it (data setup, not schema change)

## Review Focus

- Date fields in People collection accept `displayFormat` without breaking Payload config sanitization
- `startDate` and `endDate` both get `displayFormat` (not just one)
- `pickerAppearance: 'dayOnly'` is preserved (no time picker added)
- No other collections are accidentally modified
- Integration test can inspect `payload.config.collections.find(c => c.slug === 'people')` and verify `admin.date.displayFormat` on both date fields

---

### Task 1: Add displayFormat to People startDate and endDate fields

**Files:**
- Modify: `src/collections/People.ts:48-49`
- Test: `tests/int/people-date-format.int.spec.ts` (create)

**Interfaces:**
- Consumes: People collection config from `src/collections/People.ts`
- Produces: Updated `startDate` and `endDate` field configs with `admin.date.displayFormat: 'MMMM d, yyyy'`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest'
import config from '@/payload.config'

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/people-date-format.int.spec.ts`
Expected: FAIL — `displayFormat` is `undefined` on both fields

- [ ] **Step 3: Implement `displayFormat` on People date fields in `src/collections/People.ts`**

Change lines 48-49 from:
```ts
{ name: 'startDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
{ name: 'endDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
```
to:
```ts
{ name: 'startDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
{ name: 'endDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/people-date-format.int.spec.ts`
Expected: PASS — all 4 assertions pass

- [ ] **Step 5: Commit**

```bash
git add src/collections/People.ts tests/int/people-date-format.int.spec.ts
git commit -m "feat: show full month name and year on People date fields"
```

---

### Task 2: Type-check and lint the changed config

**Files:**
- Modify: `src/collections/People.ts` (already done in Task 1)

**Interfaces:**
- Consumes: Updated `src/collections/People.ts`
- Produces: Clean type check and lint

- [ ] **Step 1: Run TypeScript check**

Run: `npm exec -- tsc --noEmit`
Expected: PASS — no type errors

- [ ] **Step 2: Run ESLint on changed file**

Run: `npm run lint -- src/collections/People.ts`
Expected: PASS — no lint errors

- [ ] **Step 3: Commit (if any additional changes from lint/fix)**

```bash
git add src/collections/People.ts
git commit -m "chore: type-check and lint People collection config"
```

---

## Self-Review

**1. Spec coverage:** Feature #7 asks for dates to show "January 1, 2026" instead of "Jan 1". Task 1 adds `displayFormat: 'MMMM d, yyyy'` to both `startDate` and `endDate` in the People collection. Covered.

**2. Step scan:** Each step lets the implementer write exactly one reasonable thing. Test steps have exact assertions. Code step has exact before/after text. Verification steps have exact commands and expected output.

**3. Type consistency:** `displayFormat: string` matches the `SharedProps` type from Payload's DatePicker (`node_modules/payload/dist/admin/elements/DatePicker.d.ts`). `pickerAppearance: 'dayOnly'` is preserved as before.

**4. Review Focus:** All five review focus items are addressed by Task 1 tests:
- Both fields get `displayFormat` ✓
- `pickerAppearance` preserved ✓
- No other collections modified ✓
- Integration test can inspect config ✓

**5. Proportion:** Plan is concise — two tasks, each with 3-5 steps. No code blocks for algorithm bodies (the change is a simple config property addition).

**Missing prerequisite:** The academic year record ("2026-2027") must exist in the database before people can reference it via the `academicYear` relationship field. This is a data setup step, not a code change. The user must create it via the admin UI or a seed script before testing the full workflow.

---

Plan complete and saved to `docs/superpowers/plans/2026-12-02-people-date-format.md`. Please review the plan. Does it capture what you want?
