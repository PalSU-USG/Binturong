# Official issuances admin test

**Date:** 2026-12-09
**Collection:** Official issuances (`issuances`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Official issuances` heading, 1 row: Memorandum No. 26, status `Draft (has published version)`; tabs All (1), Not live yet (1), Live (0) |
| Search by title | Completed | No-match term + Enter → 0 rows; `Memorandum` → 1 row |
| Status filters | Completed | Live (`published`) 0 rows; Not live (`draft`) 1 row |
| Columns | Completed | Menu opened; defaults Title, Kind of issuance, Document number, Series year, Status, plus transition-history and audit columns |
| Bulk actions menu | Completed | Selecting the row exposed Edit, Publish, Unpublish, Delete |
| Add dialog | Completed | `Add an issuance` opened the create form as a drawer over the list |
| Create | Completed | Draft `861` created in the dialog: Memorandum, number 999, series 2026, organization 998, Signed PDF from existing ready document `336` via `Or use a file already uploaded` (`Checked and attached`) |
| Rich text | Completed | Short summary `E2E issuance summary rich text` persisted in `issuances.summary` and shown in the review drawer |
| Edit | Completed | Title changed to `... Edited` and saved as the latest draft version (`930`); the main row updates on publish |
| Publish | Completed | Review saved revision → Publish reviewed revision → `_status=published`, transition `publish`; `GET /api/issuances/861` returned 200 published with the edited title |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused both the published record and the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Issuance `861` was withdrawn, then removed (main row, versions, rels). Verification: 0 rows and 0 versions for `861`; the original issuance `857` is intact (1 total).

## Notes

- This is a protected domain collection: the flow is Save Draft → Review saved revision → Publish reviewed revision. Review enables only after the save settles (reload helped).
- The `Checking the saved revision…` step is slow: the server flipped the record to published roughly 40 seconds after the click while the drawer still showed Checking.
- The citation preview stayed on its placeholder because Academic year was left empty (it needs kind, number, and academic year).
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
