# Form Submissions admin test

**Date:** 2026-12-09
**Collection:** Form Submissions (`form-submissions`, form-builder plugin)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| Create submission | Completed | `POST /api/form-submissions` with form `2` and data `e2eName=E2E Tester` returned 201 with submission `2` (public create access) |
| List view | Completed | 1 row: `ID: 2`, form title `E2E Form Temp 2026-12-09`, `1 Submission Datum`, timestamp. No Add button (submissions arrive from public forms) |
| Search by ID | Not completed | Typing `999999` and pressing Enter with the field focused left 1 row and no `search` param in the URL |
| Columns | Completed | Menu opened: ID, Form, Submission Data, Last saved, Created At |
| Bulk actions menu | Completed | Selecting the row exposed Delete only (plus the nav `Publish` group) |
| Detail view | Completed | Submission `2` opened read-only in practice: Form title shown, `Submission Datum 01` expanded via Show All to field `e2eName` with value textarea `E2E Tester`; no Save button rendered |
| Edit | Not applicable by design | Update access is denied (`update: () => false`); the detail form shows inputs but offers no save control |
| Publish / Rich text | Not applicable | No drafts or rich-text fields |

## Cleanup

Submission `2` was deleted through the API (200, super-admin delete) before its parent form was deleted. Verification: 0 rows in `form_submissions` (and 0 datum rows) for the temporary submission.

## Notes

- Read and delete are restricted to super-admin; create is public by design (`create: () => true` in `src/plugins/index.ts`).
- The submitted value is stored as a textarea-backed `submissionData[].value`.
- No code changes were made.
