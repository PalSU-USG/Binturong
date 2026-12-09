# Supabase migration and admin verification

**Date:** 2026-12-09
**Scope:** Local Binturong data copied into the hosted Supabase database, code aligned to the renamed schema, admin surfaces exercised.
**Constraints:** no git or `gh`, no `.env.local`, no hosted deploy.

## Schema alignment

Supabase had renamed the main collections:

| Code slug | Supabase table |
| --- | --- |
| `posts` | `latest_updates` |
| `pages` | `student_services` |
| `activities` | `general_activities` |
| `categories` | `topics` |

The code keeps its existing slugs and routes. Payload `dbName` now maps each collection to the Supabase table name. This also aligns version tables, enum names, and collection relationship columns.

Shared relationship tables still had renamed columns such as `latest_updates_id` where the code expected `posts_id`. Backward-compatible alias columns were added in Supabase and kept in sync with two-way triggers. The target was backed up first as `bintu_cloud.sql`.

## Data migration

- 91 tables mapped by name or rename rule.
- 162 rows imported in one transaction with `ON CONFLICT DO NOTHING`, so existing Supabase rows were kept.
- Excluded: users, sessions, preferences, jobs, locks, and migration history.
- User references were remapped to the existing Supabase super-admin.
- Sequences were advanced past the imported maximum IDs.
- Verified counts matched for organizations, offices, people, academic years, header items, posts, pages, activities, categories, media, and documents.

## Media

Database media rows were imported, but the stored image and PDF objects were not copied. `.env.cloud` has no cloud storage credentials. Media URLs will point at missing objects until the files are synced.

## Verification

| Check | Result |
| --- | --- |
| TypeScript | 0 source errors |
| Playwright smoke | 5 passed |
| Timed Playwright smoke | 6 passed, every flow under the 20s budget |
| Admin sidebar entries | 24 of 24 opened with their own heading, no runtime error |
| Student Services create, edit, save, delete | Passed; temporary record deleted |
| Hero rich text save | Passed |
| Layout rich text save | Passed after adding a Content block and column |
| Rich text link dialog | Opened and closed |
| Publish | Passed on a valid page after a form change |
| Schedule publish | Drawer opened; no schedule submitted |
| Bulk actions | Menu exposed Edit, Publish, Unpublish, Delete |

All temporary pages created during testing were deleted. Final checks showed no remaining rows or versions for those IDs.

## Findings

- `Publish changes` is disabled when the form has no changes.
- A title-only page cannot be published because the layout field is required.
- `published_at` can be set on a draft save, so it is not evidence that a record is published.
- A search-page test expects a `/posts` link in the no-results view, while the component links to `/archives` as "official records". This is unrelated to the Supabase work.

## Security notes

- `People.corporateEmail` is now publicly readable. This was an explicit owner decision.
- Thirty temporary compatibility views were created during diagnosis and then dropped because views can bypass row-level security through the Data API.
- Alias columns and sync triggers remain on the Supabase relationship tables.

## Next actions

1. Add cloud storage credentials and copy the media objects.
2. Submit and cancel one scheduled publication if the schedule path still needs proof.
3. Long term, align the collection names in code with the Supabase names and remove the compatibility columns and triggers.
