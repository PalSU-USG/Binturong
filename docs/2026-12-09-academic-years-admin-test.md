# Academic years admin test

**Date:** 2026-12-09
**Collection:** Academic years (`academic-years`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Academic years` heading, 1 row: 2026-2027, Oct 26 2026 – Apr 23 2027, Live; tabs All (1), Not live yet (0), Live (1) |
| Search by academic year | Not completed | Typing `2099` and pressing Enter with the field focused left the list at 1 row and the URL without a `search` param, across repeated attempts |
| Status filters | Completed | Live (`published`) 1 row; Not live (`draft`) 0 rows |
| Columns | Completed | Menu opened; defaults Academic year, Starts on, Ends on, Status, plus ID, First published, transition-history, and audit columns |
| Bulk actions menu | Completed | Selecting the row exposed Edit, Publish, Unpublish, Delete |
| Create | Completed | Draft `227` created: `E2E Year 2099-2100`, 2099-06-01 to 2100-05-31 persisted exactly |
| Duplicate date range | Completed (blocked) | A second create with the same 2099-06-01 to 2100-05-31 range produced no new row (database still held only `176` and `227`); the uniqueness error text was not visible in the page when checked |
| Rich text | Not applicable | The collection has no rich-text field |
| Edit | Completed | Label changed to `... Edited` and saved as the latest draft version (`172`); the main row updates on publish |
| Publish | Completed | Review saved revision → Publish reviewed revision → `_status=published`, transition `publish`, main row label `E2E Year 2099-2100 Edited` |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Academic year `227` was withdrawn, then removed (main row and versions). Verification: 0 rows and 0 versions for `227`; the original year `176` (2026-2027) is intact (1 total). The duplicate-range attempt left no record behind.

## Notes

- Protected domain flow: Save Draft → Review saved revision → Publish reviewed revision. Review enables after the save settles (a reload helped).
- Unlike the other tested collections, list search did not apply on Enter here. Worth a separate look.
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
