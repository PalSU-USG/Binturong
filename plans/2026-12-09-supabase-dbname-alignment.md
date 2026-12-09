# Supabase schema alignment checkpoint

**Goal:** Make the current codebase run against the renamed Supabase schema without renaming every collection slug.

**Status:** working against Supabase. no-git/no-`gh`; no `.env.local`.

## Root cause

The Supabase schema renamed `posts` to `latest_updates`, `pages` to `student_services`, `activities` to `general_activities`, and `categories` to `topics`, including relationship tables and columns. The code still uses the old slugs.

## Fix

Payload supports a collection `dbName`, which changes the database table, version table, enum names, and relationship column names while keeping the public API and code slug unchanged.

Added:
- `Posts`: `dbName: 'latest_updates'`
- `Pages`: `dbName: 'student_services'`
- `Activities`: `dbName: 'general_activities'`
- `Categories`: `dbName: 'topics'`

No route or collection slug was renamed.

## Verification

- `tsc --noEmit`: 0 source errors.
- Live against Supabase: `/`, `/api/posts?limit=1`, `/api/search?limit=1`, and `/search?q=first` all return **200**.
- Focused tests with `DOTENV_CONFIG_PATH=.env.test`: **72 passed, 1 failed**.
- The one failure is unrelated to this change: `search-page` expects the no-results view to contain `href="/posts"`, but the component links to `/archives` with the text "official records".

## Notes

- Earlier compatibility views (30) were created in Supabase while diagnosing. They are now redundant with `dbName` and can be dropped after confirming nothing else depends on them.
- `.env.local` was not created.

## Relationship-column compatibility

`dbName` fixed the main tables but not slug-based relationship columns in shared rel tables such as `payload_locked_documents_rels` and `header_rels`.

Added in Supabase, in one transaction:
- backward-compatible alias columns `pages_id`, `posts_id`, `activities_id`, `categories_id` wherever the renamed columns exist;
- backfill from `student_services_id`, `latest_updates_id`, `general_activities_id`, `topics_id`;
- two-way sync triggers so the old app and the newer Supabase app keep both names current.

Verified after the change: `/admin`, `/`, `/search?q=first`, and `/api/search?limit=1` all return 200. `tsc` remains at 0 source errors. No `.env.local` was created. `bintu_cloud.sql` is the pre-change backup.
