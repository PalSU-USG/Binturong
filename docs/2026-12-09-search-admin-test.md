# Search Results admin test

**Date:** 2026-12-09
**Collection:** Search Results (`search`, search plugin)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Search Results` heading, 4 synced rows (2 posts, 1 report, 1 issuance). No Add button |
| Search by title | Not completed | Typing `First Launch` and pressing Enter with the field focused left 4 rows and no `search` param in the URL |
| Columns | Completed | Menu opened: Title, ID, Priority, Doc, Doc Url, Identifier, Identifier Key, Summary, Published At, Sort At, Slug, Meta fields, Categories, Last saved, Created At |
| Bulk actions menu | Completed | Selecting a row exposed no Edit or Delete actions (only the nav `Publish` group) — correct for a sync-managed collection |
| Detail view | Completed | Record `7589` opened with synced fields (title, summary, slug `first-launch-usg-website`, meta title, category Announcements) and no Save or Delete buttons |
| Create via API | Completed (denied) | `POST /api/search` returned 403 `You are not allowed to perform this action.` |
| Update via API | Completed (denied) | `PATCH /api/search/7589` returned 403 |
| Delete via API | Completed (denied) | `DELETE /api/search/7589` returned 403; total remained 4 afterwards |
| Publish / Rich text | Not applicable | No draft flow; the detail summary is a plain text input, not a rich-text editor |

## Cleanup

No records were created or changed; all write attempts were refused and the total stayed at 4.

## Notes

- Writes are restricted to the trusted internal sync (`trustedSearchWrite` in `src/plugins/index.ts`); the signed-in admin session cannot create, edit, or delete search rows.
- One synced title begins with a leading space in the stored data (` PalawanSU and IIEE-...`); left untouched.
- No code changes were made.
