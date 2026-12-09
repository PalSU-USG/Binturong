# General plan of activities admin test

**Date:** 2026-12-09
**Collection:** General plan of activities (`activities`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `General plan of activities` heading, 2 existing rows |
| Search by activity title | Inconclusive | Entered `First Test`; rows remained 2 after 2 seconds |
| Status filter: Live | Completed | 2 rows |
| Status filter: Not live | Completed | 0 rows |
| Status filter: All | Completed | 2 rows |
| Bulk actions menu | Completed | Selecting a row exposed Edit, Publish, Unpublish, Delete |
| Create | Not tested | Direct API create returned 403: protected domain write, review flow required. The admin create form was opened but not submitted |
| Edit / Publish / Delete | Not tested | No temporary record was created |
| Rich text | Not tested | |

## Cleanup

No records were created, so nothing was deleted. The bulk-action selection was cleared.

## Notes

- Activities is a protected domain collection; direct API writes are intentionally blocked.
- No code changes were made.

## Follow-up: protected UI flow

| Feature | Status | Evidence |
| --- | --- | --- |
| Create through admin UI | Completed | Draft `id 325` created with organization, academic year, date, time, place |
| Rich text | Completed | Description persisted in `general_activities.description` |
| Edit | Completed | Title changed and saved as `E2E Activity UI 2026-12-09 Edited` |
| Publish | Not tested | `Review saved revision` was disabled |
| Delete | Completed | API returned 200 |

Cleanup: activity `325` deleted. Verification: 0 rows in `general_activities` and 0 version rows for `325`.
