# Payload Folders admin test

**Date:** 2026-12-09
**Collection:** Folders (`payload-folders`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Folders` heading, 1 row: First Folder, type Media, empty |
| Search by name | Not completed | Typing a no-match term and pressing Enter with the field focused left 1 row and no `search` param in the URL |
| Columns | Completed | Menu opened: Name, Folder, Documents And Folders, Folder Type, ID, Last saved, Created At |
| Bulk actions menu | Completed | Selecting the row exposed Edit and Delete |
| Create | Completed | Folder `2` created: name `E2E Folder Temp 2026-12-09`, Folder Type `Media` (the only option offered), no parent folder |
| Edit | Completed | Renamed to `E2E Folder Temp 2026-12-09 Edited` in the UI and saved; verified through the API |
| Delete | Completed | `DELETE /api/payload-folders/2` returned 200 for the empty folder |
| Parent folder assignment | Not tested | The temp folder was created top-level; nesting it under First Folder was not tried |
| Publish / Rich text | Not applicable | No drafts or rich-text fields |

## Cleanup

Folder `2` was deleted through the API. Verification: 0 rows in `payload_folders` for `2`; the original First Folder remains (1 total).

## Notes

- `Add new` navigation to the create page was slow (the form appeared seconds after the click), but the create itself worked normally.
- Folder types follow the collections with folders enabled; only Media is enabled here (`folders: true` on Media).
- No code changes were made.
