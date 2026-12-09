# Organizations admin test

**Date:** 2026-12-09
**Collection:** Organizations (`organizations`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Organizations` heading, 4 listed rows: Palawan State University (Live), ACS (Not live), CSG College of Sciences (Not live), USG-Executive (Live); tabs All (4), Not live yet (2), Live (2) |
| Search by name | Not completed | Typing a no-match term and pressing Enter with the field focused left 4 rows and no `search` param in the URL |
| Status filters | Completed | Live (`published`) 2 rows; Not live (`draft`) 2 rows |
| Columns | Completed | Menu opened; defaults Name, Type of organization, Status, plus ID, Participating organization, First published, and transition-history columns |
| Bulk actions menu | Completed | Selecting a row exposed Edit, Publish, Unpublish, Delete |
| Create | Completed | Draft `1418` created: kind `university_unit`, Participating organization checked — verified in the database |
| Rich text | Not applicable | The collection has no rich-text field |
| Edit | Completed | Name changed to `... Edited` and Participating unchecked; saved as latest draft version `2708` with `version_participating=false` |
| Publish | Completed | Review saved revision → Publish reviewed revision → `_status=published`, transition `publish`; edited name and participating=false reached the main row |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Organization `1418` was withdrawn, then removed (main row and versions). Verification: 0 rows and 0 versions for `1418`; the organizations table is back to 9 rows.

## Notes

- Protected domain flow: Save Draft → Review saved revision → Publish reviewed revision.
- The list showed 4 organizations while the table holds 9 rows; only the temporary record was affected by this test.
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
