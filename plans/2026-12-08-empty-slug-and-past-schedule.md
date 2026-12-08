# Empty draft slug and past schedule checkpoint

**Goal:** Make an unnamed-first draft publishable later, and reject publication schedules in the past.

**Status:** implemented and verified. no-git/no-`gh`; no schema; no migration; no commit.

## What happened

- Person 138 was first saved before its name existed. The stock slug generator produced an empty slug and turned its hidden checkbox off. Later name saves did not regenerate it, so the publish transition failed with `slug` required.
- A scheduled publish request with a past date returned 200 but created no `payload_jobs` row.

## Decisions

- Fill an empty slug from the collection's slug source (`name`, `label`, or `title`) on save.
- Do it in the shared domain slug hook so every domain collection benefits.
- Never fill after first publication. A published slug stays permanent.
- Reject publication and withdrawal schedules whose date is not in the future.

## Change

- `src/fields/domainSlug.ts`: `uniqueDomainSlug` now takes the slug source. It fills only an empty slug and only when the canonical record has no `publishedAt`. The duplicate and published-slug checks remain.
- `src/jobs/authorizeScheduling.ts`: rejects a date at or before now with `Choose a publication date in the future`.

## Verification

- TDD RED: the draft slug test got `''` instead of a generated slug; the schedule test got no future-date error.
- TDD GREEN: both focused tests pass.
- `npx tsc --noEmit`: pass.
- `npx eslint` on the changed files: pass.
- `domain-schema`, `domain-publication`, `domain-references`: 63 passed, 3 failed. The 3 failures are the known database-role `42P01` checks and the academic-year uniqueness test, not slug or scheduling.
- Admin browser interaction was not re-run. No credentials were used.

## Next action

Reload the person form, save the draft again (the slug should fill from the name), review, and publish. Pick a future schedule date. User runs `git add` and `git commit` when ready.
