# Task note — People profile fields (specs/001-people-create-fields)

Goal: close handout issue 8. Feature 001; tasks in `specs/001-people-create-fields/tasks.md`.
Superpower: subagent-driven-development adapted to **no-git** (see `.superpowers/sdd/001-people-create-fields/progress.md`).

## Dirty files (uncommitted; no git used)
- `binturong-open-usg/src/collections/People.ts` — profilePicture validation (JPEG/PNG/WebP ≤5MB on referenced media); export validateProfilePicture.
- `binturong-open-usg/src/collections/AcademicYears.ts` — startDate/endDate `required`; `enforceAcademicYearUniqueness` (no DB UNIQUE); start-before-end via shared `validateDomainReferences`.
- `binturong-open-usg/src/records/governmentQueries.ts` — `readOffice` selects corporateEmail/profilePicture/socialLinks; fetch media; map `position`; published-only.
- `binturong-open-usg/src/records/holders.ts` — `TermInput`/`Holder` + four fields through `resolveHolders`.
- `binturong-open-usg/src/components/records/GovernmentPages.tsx` — render position, `<img alt>`, social links, `mailto:`.
- `binturong-open-usg/src/migrations/20261203_153623_people_profile_fields.ts` (+ `.json`, `index.ts`) — generated; **stripped 2 unrelated `users` NOT NULL** lines; **added RLS** on new tables. Applied to `binturong_test`.
- Tests added/edited (see tasks). `.specify`, `specs/`.

## Verified
- Migration applied; `payload_migrations` `20261203_153623_people_profile_fields`=1, `20261130_035258`=1; `users.role/disabled` NOT NULL intact.
- `tsc --noEmit`: no errors in changed files. Targeted suites 34/34. admin-dashboard + last-edited-by 16/16. data-api-lockdown RLS test passes after fix.
- No git; no deploy; no hosted migration; `push:false`.

## Conflicts (reported, not silently fixed)
1. **FR-014 vs protectDomainWrites drafts:** required-4 enforced in admin + at PUBLISH (`validateSavedCandidateFields`), not on every draft save; name-only drafts allowed. (Q3=A tension.)
2. **Q4/FR-015 vs legacy:** academic-year dates now `required` app-level; **DB NOT NULL NOT added**; legacy no-date rows readable/selectable. recordFixtures uses `payload.db` (bypass).
3. **T026:** in-place-created academic year is a **draft**; publishing a person referencing it is blocked (`validateDomainPublication` needs `_status==='published'`). Not changed.
4. **US2 scope:** admin `MMMM d, yyyy` vs public `formatLongDate` en-GB `27 October 2026`; Contract B3 kept.
5. **Payload 3.90.2 drift:** `notNull` suppressed by `admin.condition` (users.role/disabled); generated 2 unrelated lines, stripped.
6. **Migration vs `20261202_032715_people_contact_fields`:** recorded in a separate dump but file absent + not in `binturong_test`; not applied.
7. **test:e2e not run** (Playwright infra); **full `test:int` = 21 failed / 635 passed / 38 skipped**; can't diff baseline w/o git; my provable regression (RLS) fixed; others appear pre-existing or full-run pollution (individually pass / unrelated files).

## Next exact action
Run full `npm run test:int` + `npm run test:e2e` on a clean checkout to diff baseline; then run `npm run payload -- migrate:create` + review the `academic-years` NOT NULL drift separately; confirm in-place academic-year flow in a live admin (T025) end-to-end.
