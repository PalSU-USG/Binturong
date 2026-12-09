# Topics (Categories) admin test

**Date:** 2026-12-09
**Collection:** Topics (`categories`, stored as `topics`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Topics` heading, 2 rows: News (`news`), Announcements (`announcements`); no status tabs (no drafts) |
| Search by title | Not completed | Typing a no-match term and pressing Enter with the field focused left 2 rows and no `search` param in the URL |
| Status filters | Not applicable | The collection has no versions, drafts, or `_status` |
| Columns | Completed | Menu opened: Title, Web address ending, Parent, Breadcrumbs, ID, Last saved, Created At |
| Bulk actions menu | Completed | Selecting a row exposed Edit and Delete (no Unpublish, matching the no-draft model) |
| Create in admin UI | Not completed | Title plus Parent `News` were set, but Save failed with a required-field error: the Web address ending input stayed empty and disabled, typing the title (fast and slow) never filled it, and no generate-slug checkbox was present in the form DOM |
| Create via API without slug | Completed (blocked) | `POST /api/categories` with title + parent only returned 400 `The following field is invalid: Web address ending` |
| Create via API with slug | Completed | Explicit slug created topic `23` under parent `22` (News); breadcrumbs generated as `/news` → `/news/e2e-topic-temp-2026-12-09` |
| Rich text | Not applicable | The collection has no rich-text field |
| Edit | Completed | Title changed to `... Edited` in the admin UI and saved; slug and parent unchanged (verified via API) |
| Publish | Not applicable | No draft/review flow; Save writes directly |
| Delete | Completed | `DELETE /api/categories/23` returned 200 |

## Cleanup

Topic `23` was deleted through the API. Verification: 0 rows in `topics` for `23`; the 2 original topics (News, Announcements) are intact. The failed UI create left no record behind.

## Notes

- Existing topics store `generateSlug=false`, so the slug is only filled when generation is on; in the create form the slug input was disabled and empty with no visible generate toggle, which blocked UI creation. Worth a separate look.
- Parent and Breadcrumbs come from the nesting plugin, not the collection fields in `Categories.ts`.
- No code changes were made.
