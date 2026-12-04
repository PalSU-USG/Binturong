# Marc integration and launch checkpoint

## Local integration

The `Hawksprey420/marc-integration` worktree fast-forwarded from `dev` at
`56fa68a` to Marc's `931729a`. GitHub's `marc` and `marc2` pointed to that
same commit. Follow-up fixes are in the separate `Hawksprey420/marc-dev-fixes`
worktree. The original `dev` checkout has pre-existing untracked files. The reviewed application commit is `d8e904c`.

- Add an upgrade for People fields and version history. Keep existing data
  readable and editable without inventing missing values. The four new fields
  are optional for this release, with corporate email readable by active
  staff. Older scheduled or reviewed People revisions may need a fresh review
  if the version hash changes after migration.
- Keep first-admin provisioning in the existing CLI. The branded empty-site
  page directs users to the site owner. The original native-registration deny
  test failed on Marc's head and is part of the follow-up verification.
- Correct the Posts date/time control and test routes. Preserve the keyboard
  and tap-target checks for the theme switch.
- The People migration passed on a blank PostgreSQL fixture and on a fixture
  with a live record, terms and version history. The upgrade retained those
  rows, preserved account constraints, and denied Data API roles on both new
  link tables. No hosted database was used.

The 11 focused Vitest suites passed all 160 tests on the disposable PostgreSQL
fixture, including first-account denial, People publish/restore, staff-only
corporate email, and fresh/populated migration and rollback. The five restored
private-storage suites passed all 38 tests on the dedicated local bucket. They
covered signed upload, official publication, draft download denial, public
download and backup/restore. The first broad run was an exploratory run before
all corrections and without the private-storage fixture. On the finalized code,
TypeScript and scoped ESLint passed. Four targeted Chromium tests passed
across the date and UI suites, including mobile and desktop keyboard theme
switching and the anonymous published Post. The integration worktree passed
`npm run build` and sitemap generation with the disposable database. The
follow-up commits pass `git diff --check`; Marc's incoming handout contains
seven trailing-whitespace lines.

## Minimum launch

The restored 30 November Claude session agrees with
[Marc's handoff](marc-handoff-2026-12-01.md). The acceptance check is a staff
member with publishing permission independently posting a signed resolution
and a signed memo on production. The code lets editors save drafts and
requires a publisher or higher for publication.

1. Validate Marc's local integration, then confirm whether to include the
   separate issuance form improvement. Its two commits end at `b31d378`.
   A read-only merge simulation against Marc's head reported no text conflict.
2. In the protected Preview, have a real staff member sign in with campus
   Google and complete the two-record dry run. Verify public PDFs download and
   private draft PDFs are denied.
3. Follow the [production runbook](../docs/production-runbook.md) with the
   owner's authorization for hosted changes. GitHub `main` was still `ff2ef51`
   at the start of this check. Configure the separate production environment,
   run the migration and recovery checks, and verify password access for the
   initial and backup super-admins.
4. Run the real production acceptance check. Content and credentials belong
   in their approved application and secret stores.

Next action is to obtain approval for the GitHub Preview push and arrange the staff dry run. Keep future changes on task-scoped branches cut from local dev.
