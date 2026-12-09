# Media admin test

**Date:** 2026-12-09
**Collection:** Media (`media`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Media` heading, 13 files total, 10 per page |
| Search by file name | Not completed | Typing a query and pressing Enter with the field focused left the page rows unchanged and no `search` param in the URL |
| Columns | Completed | Menu opened: File Name, Alt, Caption, Prefix, ID, _objectKey, Folder, Last saved, Created At, URL, Thumbnail URL, MIME Type, File Size, Width, Height, and per-size fields |
| Bulk actions menu | Completed | Selecting a row exposed Edit and Delete |
| Bulk Upload | Not tested | Button was present; a single upload through Add new was used instead |
| Create (upload) | Completed | Temporary 24×24 PNG uploaded through `Select a file` became media `26` (`e2e-media-temp.png`, 118 bytes, `image/png`, alt and caption saved); all 7 image sizes were generated and the file served 200 `image/png` |
| Rich text | Completed | Caption `E2E caption rich text` persisted in `media.caption` |
| Edit | Completed | Alt changed to `E2E media temp alt Edited` and verified through the API |
| Publish | Not applicable | No drafts or `_status` on this collection; Save writes directly |
| Delete | Completed | `DELETE /api/media/26` returned 200; the file URL then returned 404 and no `e2e-media` files remained on local disk |

## Cleanup

Media `26` was deleted through the API, which also removed its local upload files. Verification: 0 rows for `26`, 13 media files total (the original count), and the temporary PNG in `.playwright-mcp/` was deleted.

## Notes

- Upload storage follows `src/storage/mediaStorage.ts`: with no `MEDIA_S3_*` variables set, files stay on local disk under `public/media/` and are served through `/api/media/file/...`.
- The create form showed `No Folder`; folder assignment was not tested.
- No code changes were made.
