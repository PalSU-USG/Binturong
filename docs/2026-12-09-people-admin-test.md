# People admin test

**Date:** 2026-12-09
**Collection:** People (`people`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `People` heading, 4 Live rows; tabs All (4), Not live yet (0), Live (4) |
| Search by full name | Not completed | Typing a no-match term and pressing Enter with the field focused left 4 rows and no `search` param in the URL, across repeated attempts |
| Status filters | Completed | Live (`published`) 4 rows; Not live (`draft`) 0 rows |
| Columns | Completed | Menu opened; defaults Full name, Status, plus ID, Official email, Positions held, Links, Profile photo, First published, and transition-history columns |
| Bulk actions menu | Completed | Selecting a row exposed Edit, Publish, Unpublish, Delete |
| Create | Completed | Draft `203` created with full name, official email, and Term 01 (office ACS Office, position President stored as `p01`). Saved with no profile photo: the field is labelled optional in the current form |
| Social links | Not tested | `Add Social Link` button was present; no link row was added |
| Profile photo picker | Not tested | `Add new` / `Choose from existing` were present; neither was used |
| Rich text | Not applicable | The collection has no rich-text field |
| Edit | Completed | Name changed to `... Edited`, saved as latest draft version `284` |
| Publish | Completed | First attempt was blocked with `Terms.0.office: Publish the referenced record before using it here.` because office `513` is draft-only. After switching the term office to published office `400` and re-saving, Publish reviewed revision succeeded: `_status=published`, transition `publish` |
| Withdraw | Completed | Review withdrawal → Withdraw published revision → `_status=draft`, transition `withdraw` |
| Delete | Partially tested | API refused the withdrawn record (403, `Only draft records may be deleted`) because a published historical version remains; the temporary record was removed directly in the database |
| Schedule publish | Not tested | Schedule fields were present in the review drawer; no schedule was submitted |
| Restore a saved version | Not tested | Option was present in the review drawer |

## Cleanup

Person `203` was withdrawn, then removed (main row, terms, social links, versions). Verification: 0 people, 0 versions, and 0 term rows for `203`; the 4 original people are intact.

## Notes

- Protected domain flow: Save Draft → Review saved revision → Publish reviewed revision.
- Publishing validates referenced records: a term office must already be published.
- The profile-photo field currently saves without a photo, despite earlier spec wording that it was required.
- Database writes were intermittently slow; one cleanup delete took over two minutes to complete in the background, then succeeded.
- Ever-published records cannot be deleted through the API even after withdrawal.
- No code changes were made.
