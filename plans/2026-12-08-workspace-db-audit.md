# Workspace and database audit

**Date:** 2026-12-08
**Scope:** `binturong-open-usg` source, local PostgreSQL on `127.0.0.1:55322`, read-only queries, no git/`gh`, no migrations run.

## Database facts

- Connected database: `binturong_test`. Both `.env` and `.env.test` target `binturong_test`.
- 91 tables in `public`.
- Migrations: 20 files in `src/migrations`, 20 rows in `payload_migrations`, no missing or unknown names. `20261204_092112_people_contact_fields` is applied in batch 2. No `20261203` row.
- ID sequences are ahead of the current maximum IDs (for example `posts` max 288, sequence 6716). No sequence-behind duplicate-key risk found.
- No duplicate slugs in `organizations`, `offices`, `people`, `academic_years`, or `posts`.
- No orphan Office parent references.
- Search: 6 rows, only 1 `search_rels` relation. Five synthetic rows have no source relation. They are hidden from public search by access rules but remain as leaked test data.
- Forms: no forms and no form submissions.
- Person 138, Organization 998, Office 400, and Academic year 176 are now published.

## Workspace facts

- `npx tsc --noEmit` passes.
- `npm run build`: PASS, exit 0, including after the lint refactors. `next-sitemap` also ran and wrote its generated output.
- Full `npm test`: FAIL. `test:int` 681 passed, 12 failed, 38 skipped; e2e not reached.
- Full `npm run test:e2e`: FAIL or timeout with unrelated failures.
- Focused search suites: 113 passed.
- Focused domain suites: 63 passed, 3 failed. Failures are database-role `42P01` checks and one academic-year uniqueness test.
- Full lint: 3 errors and 35 warnings. Errors are `Card` ref access during render and `Theme` setState in an effect.
- No TODO, FIXME, or HACK markers in `src`.
- Two `@ts-expect-error` comments remain.

## Highest-risk finding

Development and tests share the same `binturong_test` database. Test runs create and delete records in the database the admin uses. The five orphan search rows are synthetic test leftovers. Shared state can explain flaky reindex convergence and non-repeatable failures.

## Failures that are environment, not proven app bugs

- Private storage tests require the bucket on port 45321.
- Database role tests expect `42501` but get `42P01` because tables are missing for those roles.
- Some account and admin-config failures are pre-existing and unrelated to search.

## Open decisions

1. Separate the development database from the test database?
2. Fix the 3 lint errors in `Card` and `Theme`?
3. Remove the 5 orphan search rows?
4. Investigate which of the 12 test failures are real app defects?

The production build is confirmed passing.

## Limits

- No git repository comparison was allowed, so pre-existing versus introduced changes cannot be proven.
- No migration was run and no database was reset.
- A previous `migrate:fresh` attempt was killed before its confirmation prompt. No database was dropped.
- No browser admin session was used.

## Follow-up actions (2026-12-08)

- **Q1 shared database: declined.** `.env` and `.env.test` continue to use `binturong_test`.
- **Q2 lint errors: fixed.**
  - `Card` and `useClickableCard` now pass refs directly instead of wrapping them in `{ ref }` objects.
  - `ThemeProvider` now reads the stored theme with `useSyncExternalStore` and a server snapshot of light, so no setState runs in an effect.
  - Full lint: exit 0, **0 errors**, 35 warnings.
  - `tsc --noEmit`: pass.
  - `tests/int/theme.int.spec.ts`: 2 passed.
- **Q3 orphan search rows: deleted.** Five synthetic rows with no `search_rels` relation were removed in one transaction. Search rows went from 6 to 1; relations stayed 1.
- **Q4 same function: no app behavior changes beyond lint-safe refactors.** The remaining 12 test failures were classified but not fixed:
  - private storage bucket missing on port 45321;
  - database role checks see missing tables (`42P01`) instead of permission denied (`42501`);
  - account bootstrap and atomicity failures;
  - admin-config missing People field descriptions;
  - domain academic-year uniqueness;
  - shared-database reindex convergence.

  These were not hidden or suppressed.

## Final limits

- No git/`gh`.
- No migration run and no database reset.
- The shared database decision means test and admin data still mix.
