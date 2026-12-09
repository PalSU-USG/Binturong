# Forms admin test

**Date:** 2026-12-09
**Collection:** Forms (`forms`, form-builder plugin)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | Initially empty (0 forms); after creation, 1 row showing title, `1 Field - Text`, the edited submit label, and confirmation type `Message` |
| Search by title | Not completed | Typing the existing title and pressing Enter with the field focused left the URL without a `search` param |
| Columns | Completed | Menu opened: Title, Fields, Submit Button Label, Confirmation Type, ID, Confirmation Message, Redirect > URL to redirect to, Emails, Last saved, Created At |
| Bulk actions menu | Completed | Selecting the row exposed Edit and Delete |
| Create | Completed | Form `2` created in the UI: `Add Field` menu offered Checkbox, Country, Email, Message, Number, Select, State, Text, Text Area; a Text block was added with name `e2eName` and label `E2E Name`; submit label `Send E2E` |
| Rich text | Completed | Confirmation message `E2E thanks message` typed into the rich-text editor and verified persisted through the API |
| Edit | Completed | Submit button label changed to `Send E2E Edited` and saved; verified through the API |
| Emails | Not tested | `Add Email` was present; no email rule was added |
| Publish | Not applicable | No draft/review flow on this collection; Save writes directly |
| Delete | Completed | After its submission was deleted, `DELETE /api/forms/2` returned 200 |

## Cleanup

Submission first, then form: both deletes returned 200. Verification in the database: 0 rows in `forms` and 0 in `form_submissions` for the temporary records, and both tables are empty overall (matching the initial state).

## Notes

- Block rows start collapsed; the first Toggle click collapsed the new Text block (its inputs measured 0×0 inside a `display:none` container) and a second Toggle click expanded it for editing.
- The field-type menu buttons include both `Text` and `Text Area`; the click used here added a Text block (`blockType: text` verified via API).
- No code changes were made.
