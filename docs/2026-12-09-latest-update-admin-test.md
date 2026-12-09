# Latest update admin test

**Date:** 2026-12-09
**Collection:** Latest update (`posts`, stored as `latest_updates`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Latest update` heading, 2 existing rows |
| Search by headline | Inconclusive | Entered `First Launch`; rows remained 2 after 2 seconds |
| Create | Completed | API created draft `id 6719` |
| Edit | Completed | Opened the post in admin and changed the headline |
| Publish | Completed | After a form change, `Publish changes` set `_status` to `published` |
| Save Draft | Not separately tested | Button was disabled until the form changed |
| Bulk actions menu | Completed | Selecting the row exposed Edit, Publish, Unpublish, Delete |
| Unpublish | Completed | API returned 200 |
| Delete | Completed | API returned 200 |
| Content rich-text editor | Not tested | No content editor was mounted in the default edit view |
| Schedule publish | Not tested | |

## Cleanup

Post `6719` was unpublished and deleted. Verification: 0 rows in `latest_updates` and 0 version rows for `6719`.

## Findings

- `Publish changes` only took effect after the form had an actual change.
- The headline search did not filter the list within the observed two seconds.
- No code changes were made.
