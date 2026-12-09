# Redirects admin test

**Date:** 2026-12-09
**Collection:** Redirects (`redirects`, plugin)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Redirects` heading, 1 existing row: `https://google.com` → Internal link (post `288`) |
| Search by ID | Completed (delayed) | Typing `999999` and pressing Enter alone left the row visible with no `search` param even after 6 seconds; after a Columns click the URL gained `search=999999` and the list showed the `No Results` empty state. The page also went blank once during a search attempt and recovered after navigating away and back |
| Columns | Completed | Menu opened: From URL, to > To URL Type, Created At, ID, to > Document to redirect to, to > Custom URL, Last saved |
| Bulk actions menu | Completed | Selecting the row exposed Edit and Delete |
| Create | Completed | Redirect `47` created from `/e2e-temp-old-2026` to custom URL `https://example.com/e2e-temp-dest` |
| Edit | Completed | Destination changed to `https://example.com/e2e-temp-dest-edited`; verified through the API |
| Frontend redirect | Completed | `GET /e2e-temp-old-2026` returned `307` with `location: https://example.com/e2e-temp-dest-edited` |
| Delete | Completed (admin/DB) | `DELETE /api/redirects/47` returned 200; database verified 0 rows for `47` (1 original remains) |
| Frontend after delete | **Stale** | The frontend still returned `307` to the edited destination minutes after deletion (rechecked repeatedly over ~15 minutes) |
| Publish / Rich text | Not applicable | No drafts or rich-text fields on this collection |

## Cleanup

Redirect `47` was deleted through the API and verified gone from the database. No other records were touched.

## Notes

- Finding: delete does not purge the cached frontend redirect. The plugin override registers `revalidateRedirects` only as an `afterChange` hook (`revalidateTag('redirects', 'max')` in `src/hooks/revalidateRedirects.ts`); there is no after-delete revalidation, so the deleted rule kept redirecting until the cache expires or is otherwise purged.
- The `from` field help text in admin notes a rebuild is needed when changing it.
- No code changes were made.
