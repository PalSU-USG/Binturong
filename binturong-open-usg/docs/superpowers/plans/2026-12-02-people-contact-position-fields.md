# People Contact & Position Fields Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add 4 REQUIRED missing fields to `/admin/collections/people/create`: `position`, `profilePicture`, `socialLinks`, `corporateEmail`, all `required: true`.

**Architecture:** Add fields to the `People` collection schema (`src/collections/People.ts`). `position` goes inside the `terms` array. `profilePicture` is a `type:'upload'`→`relationTo:'media'`. `socialLinks` is an array of `{label,url}`. `corporateEmail` is `type:'email'`. Then regenerate types + create a Payload DB migration (schema change). **No git** (per user).

**Tech Stack:** Payload CMS v3, TypeScript, PostgreSQL, vitest.

**Spec:** `plans/(2026-12-01)_handout.MD` feature #8.

## Global Constraints
- No git: no commit, push, worktree, `git diff`. Changes stay in working tree.
- Keep existing `plainFields` pattern; any added `plainFields` text key MUST match a real field path or config load throws.
- `pickerAppearance`/`displayFormat` on dates unchanged.
- All 4 new fields `required: true`. No change to `domainHistory`, hooks, access, `Media`, or `AcademicYears`.
- Field names exactly: `position`, `profilePicture`, `socialLinks`, `corporateEmail`, all `required: true`. Slug `media`, `terms`.
- After schema change run `npm run generate:types`; create reviewed Payload migration; do NOT push DB migration.

## Data-integrity risk
- `required` + existing People rows + Payload `push:false`. Migration adding NOT NULL needs backfill or disposable-DB test. New-person create requires all 4.
- `position` required inside `terms`; `terms` itself stays optional.
- `socialLinks` required array + inner `url` required; `label` optional.

## Review Focus
- `plainFields` text key for a new field with no matching field → throws at config load
- `type:'upload'` needs `relationTo:'media'`; `Media` collection must exist (slug `media`)
- generated `src/payload-types.ts` must include new fields on `Person`
- DB migration must add columns/tables; test fresh DB + upgrade path
- `corporateEmail` must use Payload `type:'email'` validation
- `position` added inside `terms` array → migration adds column on `people_terms`
- no regression to existing People create/save

## Scope note (ambiguity)
Handout lists `Position` under `Position Held` but before `Term 01`. Plan puts `position` (name) inside each `terms` row. `Position Held` maps to `terms`. Flag if `position` should instead be a single person-level field.

---

### Task 1: `position` in `terms`
**Files:** Modify `src/collections/People.ts`; Modify `src/payload-types.ts` (regen); Test `tests/int/people-fields.int.spec.ts` (create)
- [ ] Step1 test: terms field has subfield `position` (type text); slug people.
- [ ] Step2 run `npm run test:int -- tests/int/people-fields.int.spec.ts` RED.
- [ ] Step3 add `{ name:'position', type:'text', required: true }` in `terms.fields` + optional `'terms.position'` plainFields `{label:'Position',help:...}`.
- [ ] Step4 GREEN.

### Task 2: `corporateEmail`
**Files:** Modify `src/collections/People.ts`; regen types; same test file.
- [ ] Step1 test: `corporateEmail` type email exists at person level.
- [ ] Step2 RED. Step3 add `{name:'corporateEmail',type:'email', required: true}` + optional label/help. Step4 GREEN.

### Task 3: `profilePicture`
**Files:** Modify `src/collections/People.ts`; regen types; same test.
- [ ] Step1 test: `profilePicture` type upload relationTo `media`.
- [ ] Step2 RED. Step3 add `{name:'profilePicture',type:'upload',relationTo:'media', required: true}`. Step4 GREEN.

### Task 4: `socialLinks`
**Files:** Modify `src/collections/People.ts`; regen types; same test.
- [ ] Step1 test: `socialLinks` array with `label`,`url`. Step2 RED.
- [ ] Step3 add `{name:'socialLinks',type:'array', required: true,fields:[{name:'label',type:'text'},{name:'url',type:'text',required:true}]}`. Step4 GREEN. (Optional safeUrl.)

### Task 5: schema artifacts + migration
**Files:** `src/payload-types.ts` (regen); `src/migrations/*` (new); no git.
- [ ] `npm run generate:types`; review `Person`.
- [ ] `npm run payload -- migrate:create`; review SQL (adds `position` on `people_terms`, `corporate_email`,`profile_picture_id` FK→media, `people_social_links` table). No data loss.
- [ ] `npm exec -- tsc --noEmit`; `npm run lint`. (No `npm run payload -- migrate` against shared data; test disposable DB.)

---

## Self-Review
1. Coverage: all 4 missing fields → tasks. ✓
2. Steps unambiguous. ✓
3. Types match. ✓
4. Review Focus addressed. ✓
5. Proportion. ✓

**No git.** Plan saved to `docs/superpowers/plans/2026-12-02-people-contact-position-fields.md`.
