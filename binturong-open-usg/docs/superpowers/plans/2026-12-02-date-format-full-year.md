# Date Format Full Year Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `displayFormat: 'MMMM d, yyyy'` to every user-facing `date` field across all admin collections that currently show abbreviated dates like "Jan 1" instead of "January 1, 2026", starting with Academic Years, Reports, Issuances, Activities, Posts, and Pages (People is already fixed).

**Architecture:** Add `displayFormat: 'MMMM d, yyyy'` to the `admin.date` config of each `type: 'date'` field. Payload's `react-datepicker` uses `date-fns` format tokens, so `MMMM d, yyyy` renders "January 1, 2026". Preserve each field's existing `pickerAppearance` (`dayOnly` or `dayAndTime`). One shared integration test file (`tests/int/date-format.int.spec.ts`) verifies each field's `displayFormat` and `pickerAppearance`.

**Tech Stack:** Payload CMS v3, TypeScript, vitest (integration tests)

**Spec:** `plans/(2026-12-01)_handout.MD`, feature #7

## Global Constraints

- Only add `displayFormat: 'MMMM d, yyyy'` — never change `pickerAppearance` or any other field property
- Use exact `date-fns` token string: `'MMMM d, yyyy'`
- Do not modify internal-only date fields (Documents `uploadExpiresAt`, AccessRequests `requestedAt`, `domainPublicationFields` `publishedAt` read-only audit field)
- Do not modify `src/collections/People.ts` — already fixed in a prior task
- No git commit or push (per user instruction)

## Review Focus

- `displayFormat` is added to every user-facing `date` field missing it (Academic Years, Reports, Issuances, Activities, Posts, Pages)
- Each field's existing `pickerAppearance` is preserved (`dayOnly` or `dayAndTime`)
- No internal/system date fields are accidentally modified
- Integration test can inspect `payload.config.collections` and verify `admin.date.displayFormat` on every target field

---

### Task 1: Academic Years — add displayFormat to startDate and endDate

**Files:**
- Modify: `src/collections/AcademicYears.ts:38-39`
- Test: `tests/int/date-format.int.spec.ts` (create)

**Interfaces:**
- Consumes: Academic Years collection config from `src/collections/AcademicYears.ts`
- Produces: `startDate` and `endDate` fields with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayOnly'` preserved

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — `displayFormat` is `undefined` on both Academic Years date fields

- [ ] **Step 3: Implement `displayFormat` on Academic Years date fields**

Change `src/collections/AcademicYears.ts` lines 38-39 from:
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

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Academic Years assertions PASS

---

### Task 2: Reports — add displayFormat to periodStartDate and periodEndDate

**Files:**
- Modify: `src/collections/Reports/index.ts:50-51`
- Test: `tests/int/date-format.int.spec.ts` (already created in Task 1)

**Interfaces:**
- Consumes: Reports collection config from `src/collections/Reports/index.ts`
- Produces: `periodStartDate` and `periodEndDate` fields with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayOnly'` preserved

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — Reports `periodStartDate`/`periodEndDate` `displayFormat` is `undefined`

- [ ] **Step 3: Implement `displayFormat` on Reports date fields**

Change `src/collections/Reports/index.ts` lines 50-51 from:
```ts
{ name: 'periodStartDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
{ name: 'periodEndDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
```
to:
```ts
{ name: 'periodStartDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
{ name: 'periodEndDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Reports assertions PASS

---

### Task 3: Issuances — add displayFormat to issuedDate and effectiveDate

**Files:**
- Modify: `src/collections/Issuances/index.ts:84-85`
- Test: `tests/int/date-format.int.spec.ts` (already created in Task 1)

**Interfaces:**
- Consumes: Issuances collection config from `src/collections/Issuances/index.ts`
- Produces: `issuedDate` and `effectiveDate` fields with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayOnly'` preserved

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — Issuances `issuedDate`/`effectiveDate` `displayFormat` is `undefined`

- [ ] **Step 3: Implement `displayFormat` on Issuances date fields**

Change `src/collections/Issuances/index.ts` lines 84-85 from:
```ts
{ name: 'issuedDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
{ name: 'effectiveDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
```
to:
```ts
{ name: 'issuedDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
{ name: 'effectiveDate', type: 'date', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } } },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Issuances assertions PASS

---

### Task 4: Activities — add displayFormat to eventDate

**Files:**
- Modify: `src/collections/Activities.ts:49`
- Test: `tests/int/date-format.int.spec.ts` (already created in Task 1)

**Interfaces:**
- Consumes: Activities collection config from `src/collections/Activities.ts`
- Produces: `eventDate` field with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayOnly'` preserved

- [ ] **Step 1: Write the failing test**

```ts
it('displays Activities eventDate with full month name and year', () => {
  const activities = config.collections.find((c) => c.slug === 'activities')!
  const eventDate = activities.fields.find(
    (f) => 'name' in f && f.name === 'eventDate',
  ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
  expect(eventDate.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
  expect(eventDate.admin?.date?.pickerAppearance).toBe('dayOnly')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — Activities `eventDate` `displayFormat` is `undefined`

- [ ] **Step 3: Implement `displayFormat` on Activities date field**

Change `src/collections/Activities.ts` line 49 from:
```ts
admin: { date: { pickerAppearance: 'dayOnly' } },
```
to:
```ts
admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'MMMM d, yyyy' } },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Activities assertion PASS

---

### Task 5: Posts — add displayFormat to publishedAt (dayAndTime)

**Files:**
- Modify: `src/collections/Posts/index.ts:185`
- Test: `tests/int/date-format.int.spec.ts` (already created in Task 1)

**Interfaces:**
- Consumes: Posts collection config from `src/collections/Posts/index.ts`
- Produces: `publishedAt` field with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayAndTime'` preserved

- [ ] **Step 1: Write the failing test**

```ts
it('displays Posts publishedAt with full month name and year', () => {
  const posts = config.collections.find((c) => c.slug === 'posts')!
  const publishedAt = posts.fields.find(
    (f) => 'name' in f && f.name === 'publishedAt',
  ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
  expect(publishedAt.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
  expect(publishedAt.admin?.date?.pickerAppearance).toBe('dayAndTime')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — Posts `publishedAt` `displayFormat` is `undefined`

- [ ] **Step 3: Implement `displayFormat` on Posts date field**

Change `src/collections/Posts/index.ts` line 185 from:
```ts
pickerAppearance: 'dayAndTime',
```
to:
```ts
pickerAppearance: 'dayAndTime',
displayFormat: 'MMMM d, yyyy',
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Posts assertion PASS

---

### Task 6: Pages — add displayFormat to publishedAt (dayAndTime)

**Files:**
- Modify: `src/collections/Pages/index.ts:135`
- Test: `tests/int/date-format.int.spec.ts` (already created in Task 1)

**Interfaces:**
- Consumes: Pages collection config from `src/collections/Pages/index.ts`
- Produces: `publishedAt` field with `admin.date.displayFormat: 'MMMM d, yyyy'`, `pickerAppearance: 'dayAndTime'` preserved

- [ ] **Step 1: Write the failing test**

```ts
it('displays Pages publishedAt with full month name and year', () => {
  const pages = config.collections.find((c) => c.slug === 'pages')!
  const publishedAt = pages.fields.find(
    (f) => 'name' in f && f.name === 'publishedAt',
  ) as { admin?: { date?: { displayFormat?: string; pickerAppearance?: string } } }
  expect(publishedAt.admin?.date?.displayFormat).toBe('MMMM d, yyyy')
  expect(publishedAt.admin?.date?.pickerAppearance).toBe('dayAndTime')
})
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: FAIL — Pages `publishedAt` `displayFormat` is `undefined`

- [ ] **Step 3: Implement `displayFormat` on Pages date field**

Change `src/collections/Pages/index.ts` line 135 from:
```ts
date: { pickerAppearance: 'dayAndTime' },
```
to:
```ts
date: { pickerAppearance: 'dayAndTime', displayFormat: 'MMMM d, yyyy' },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm run test:int -- tests/int/date-format.int.spec.ts`
Expected: Pages assertion PASS

---

### Task 7: Type-check and lint all changed collection files

**Files:**
- Modify: None (verification only)
- Test: None (uses existing test file)

**Interfaces:**
- Consumes: All 6 modified collection config files
- Produces: Clean type check and lint output

- [ ] **Step 1: Run TypeScript check**

Run: `npm exec -- tsc --noEmit`
Expected: PASS — no type errors

- [ ] **Step 2: Run ESLint on all changed files**

Run: `npx eslint src/collections/AcademicYears.ts src/collections/Reports/index.ts src/collections/Issuances/index.ts src/collections/Activities.ts src/collections/Posts/index.ts src/collections/Pages/index.ts tests/int/date-format.int.spec.ts`
Expected: PASS — no errors or warnings on changed files

---

## Self-Review

**1. Spec coverage:** Feature #7 asks for "January 1, 2026" instead of "Jan 1" on People (done) plus Academic Years, Reports, Issuances, Activities, Posts, Pages. Tasks 1-6 cover all six remaining collections. Covered.

**2. Step scan:** Each step lets the implementer write exactly one reasonable thing. Test steps have exact assertions. Code steps have exact before/after text. Verification steps have exact commands and expected output.

**3. Type consistency:** `displayFormat: string` matches Payload's DatePicker `SharedProps` type (`node_modules/payload/dist/admin/elements/DatePicker.d.ts`). `pickerAppearance` values (`dayOnly`/`dayAndTime`) preserved exactly as found.

**4. Review Focus:** All four review focus items addressed:
- All 6 collections get `displayFormat` ✓
- `pickerAppearance` preserved on every field ✓
- Internal date fields not modified ✓
- Integration test inspects config for all fields ✓

**5. Proportion:** Plan is concise — 7 tasks, each with 3-4 steps. No algorithm code blocks (the change is a simple config property addition).

**Already completed:** People collection (`src/collections/People.ts` lines 48-49) already has `displayFormat: 'MMMM d, yyyy'` — verified with passing test in `tests/int/people-date-format.int.spec.ts`.

---

Plan complete. **No execution method has been supplied yet.**

**Plan ready for review.** Which execution approach would you prefer?

- **Subagent-driven** — A fresh subagent implements each task and a fresh reviewer checks it before the next one starts, then a whole-branch review at the end. Most thorough; costs a fresh context per task and per review.
- **Native** — I implement every task myself in this session, then one fresh reviewer checks the whole branch. Cheapest and fastest; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the exact code changes.

**For this plan I recommend Native**, because there are 6 small, independent config changes with identical patterns, a shared test file, and low risk per task — all easily verified by running the same test command.

**Important:** No git commit or push — per your instruction, changes will remain uncommitted in the working tree.
