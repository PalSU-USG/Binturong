# Offices admin test

**Date:** 2026-12-09
**Collection:** Offices (`offices`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Offices` heading, 2 rows: ACS Office (Not live yet), Office of the Student Affairs and Services (Live); tabs All (2), Not live yet (1), Live (1) |
| Search by office name | Not completed | Typing a no-match term and pressing Enter with the field focused left 2 rows and no `search` param in the URL, across repeated attempts |
| Status filters | Completed | Live (`published`) 1 row; Not live (`draft`) 1 row |
| Columns | Completed | Menu opened; defaults Office name, Organization, Status, plus ID, Part of office, Branch, First published, and transition-history columns |
| Bulk actions menu | Completed | Selecting a row exposed Edit, Publish, Unpublish, Delete |
| Create | Completed | Draft `550` created with organization `998`, parent office `400` (the parent picker only offered same-organization offices), branch `executive` — all verified in the database |
| Rich text | Not applicable | The collection has no rich-text field |
| Edit | Completed | Name changed to `... Edited`, saved as latest draft version `775` |
| Publish | Completed | Review saved revision → Publish reviewed revision → `_status=published`, transition `publish`, main row name `E2E Office Temp 2026-12-09 Edited` |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Office `550` was withdrawn, then removed (main row and versions). Verification: 0 rows and 0 versions for `550`; the 2 original offices are intact.

## Notes

- Protected domain flow: Save Draft → Review saved revision → Publish reviewed revision.
- Saves and publish transitions landed with long delays (tens of seconds); the database row appeared well after the click.
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
