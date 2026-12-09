# Footer global (Bottom links) admin test

**Date:** 2026-12-09
**Surface:** Footer global (`footer`, label `Bottom links`)
**Session:** signed-in shared Playwright browser

Snapshot before testing (from `GET /api/globals/footer`): `navItems` is empty.

| Feature | Status | Evidence |
| --- | --- | --- |
| Page load | Completed | `Bottom links` global opened empty, with `Add Nav Item` and Save |
| Add nav item | Completed | Added a row, expanded it with Show All, selected the `Custom URL` radio (via its label; the styled radio intercepts direct clicks), filled label `E2E Temp Footer` and URL `/archives`, and saved — API then returned exactly that one custom link |
| Edit existing item | Not tested | The global started empty, so the test item was the added row |
| Delete row in UI | Not tested | The row popup button did not open a visible Delete menu in this attempt; the test item was removed through the API instead (below) |
| Search / Columns / Filters | Not applicable | Globals have no list view |
| Publish | Not applicable | No draft flow on this global; Save writes directly |
| Rich text | Not applicable | The global has no rich-text field |

## Cleanup / revert

`POST /api/globals/footer` with `navItems: []` returned 200 and a follow-up read verified 0 items — back to the empty snapshot. Note the globals update endpoint is POST; `PATCH /api/globals/footer` returned 404.

## Notes

- Update access is `publishContent`; read is public.
- New array rows default to the Internal link type and start collapsed; the Custom URL field appears after switching type and settling.
- No code changes were made.
