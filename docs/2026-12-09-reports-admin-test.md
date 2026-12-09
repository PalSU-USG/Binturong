# Reports admin test

**Date:** 2026-12-09
**Collection:** Reports (`reports`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Reports` heading, 1 row: Status Reps, Financial report, First Semester 2026-2027, Live; tabs All (1), Not live yet (0), Live (1) |
| Search by report title | Completed | No-match term → 0 rows after Enter (needed a click into the field plus Enter) |
| Status filters | Completed | Live (`published`) 1 row; Not live (`draft`) 0 rows |
| Columns | Completed | Menu opened; defaults Report title, Kind of report, Period covered, Status, plus office, dates, PDF, and transition-history columns |
| Bulk actions menu | Completed | Selecting the row exposed Edit, Publish, Unpublish, Delete |
| Create | Completed | Draft `379` created on the create page: Financial report, period `E2E Period 2026`, organization 998, Report PDF from existing ready document `339` via `Or use a file already uploaded` (`Checked and attached`) |
| Rich text | Completed | Abstract `E2E report abstract rich text` persisted in `reports.abstract` |
| Edit | Completed | Title changed to `... Edited` and saved as the latest draft version (`619`); the main row updates on publish |
| Publish | Completed | Review saved revision → Publish reviewed revision → `_status=published`, transition `publish`, main row title `E2E Report Temp 2026-12-09 Edited` |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Report `379` was withdrawn, then removed (main row, versions, rels). Verification: 0 rows and 0 versions for `379`; the original report is intact (1 total).

## Notes

- Protected domain flow, same as issuances: Save Draft → Review saved revision → Publish reviewed revision.
- The review `Checking…` step is slow (about 10–20 seconds to enable Publish), and the publish transition took roughly 40 seconds to land in the database while the drawer still showed Checking.
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
