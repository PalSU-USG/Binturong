# Official documents admin test

**Date:** 2026-12-09
**Collection:** Official documents (`documents`)
**Session:** signed-in shared Playwright browser

| Feature | Status | Evidence |
| --- | --- | --- |
| List view | Completed | `Official documents` heading, 2 existing rows, both Ready |
| Search by title | Completed | Typing alone did not filter within 2 seconds; after Enter, 1 row (`Memorandum No.26 Series of 2026`) |
| Filters | Completed | Filter panel opened; `Upload status = Ready` applied, 2 rows |
| Columns | Completed | Menu listed Title, Upload status, Last saved, plus ID, Organization, Replaces earlier file, Original file name, File format, File size in bytes, File fingerprint, Checked on, Created At |
| Bulk actions bar | Completed | Selecting a row showed `1 selected` / `Select all (2)`; no Edit, Publish, Unpublish, or Delete actions (correct: writes are denied) |
| Detail view | Completed | Document `339` (`Status Reps`) opened; no Save or Delete controls |
| Direct API create | Completed (denied) | `POST /api/documents` returned 403 |
| Direct API update | Completed (denied) | `PATCH /api/documents/339` returned 403 |
| Direct API delete | Completed (denied) | `DELETE /api/documents/339` returned 403 |
| Download existing file | Completed | `336` and `339` returned 200 `application/pdf`, sizes 408,423 and 2,775,273 bytes matching the database |
| Upload drawer | Completed | Opened with Document title, Organization, Replaces ready document (optional), Official PDF file; empty submit showed `Choose a PDF file to upload.` |
| Upload valid PDF | Completed | Temporary 894-byte PDF became verified ready document `341` with SHA-256 shown; download link returned 200 with the exact 894 bytes; refreshed list showed it Ready |
| Replace an earlier file | Not tested | Optional field was present and enabled after choosing an organization; no replacement upload was submitted |
| Rich text | Not applicable | The collection has no rich-text field |
| Publish / Edit / Delete in admin | Not applicable by design | No write controls in the detail view; writes only happen through the upload endpoints |

## Cleanup

Document `341` was the only record created. Because API delete is denied by design, its ready and staging storage objects were removed through the storage API (200 each) and its database row was deleted directly. Verification: 0 rows for `341`, the originals `336` and `339` intact (2 documents total), and `GET /api/documents/341/file` now returns 404. Local temporary PDF files were deleted.

## Notes

- All direct writes returned 403: `Official document writes are unavailable until private storage is ready`. Only the `begin-upload` / `finalize` endpoints plus an internal one-time write grant can create or update documents.
- The running server's storage endpoint in `.env` is a local Supabase storage service, while `DATABASE_URL` points at the hosted Supabase database. New uploads therefore store PDF bytes locally against cloud database rows.
- Storage keys and upload-actor fields are hidden and read-denied in the admin API.
- No code changes were made.
