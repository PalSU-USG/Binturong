# Header global (Top menu) admin test

**Date:** 2026-12-09
**Surface:** Header global (`header`, label `Top menu`)
**Session:** signed-in shared Playwright browser

Snapshot before testing (from `GET /api/globals/header`): 5 items — Home `/` (section `home`), Latest Updates `/posts` (`updates`), Government `/government` (`government`), Transparency `/transparency` (`transparency`), Archives `/archives` (`archives`); no child links.

| Feature | Status | Evidence |
| --- | --- | --- |
| Page load | Completed | `Top menu` global opened with the 5 existing nav items as collapsed rows and an `Add Nav Item` button |
| Add nav item row | Not completed | `Add Nav Item` created a sixth row in the form, but its Link inputs did not render for editing in that attempt (only a hidden id input was present); the unsaved row was discarded by reloading |
| Edit existing item | Completed | Nav item 1 label changed `Home` → `Home E2E`; Save persisted (API: label `Home E2E`, url `/`, section `home`, count still 5) |
| Duplicate section validation | Completed (blocked) | Setting nav item 2's section to `Home` and saving left the stored sections unchanged (`home, updates, government, transparency, archives`); the error text was not captured in the page at check time, and the unsaved form was discarded |
| Search / Columns / Filters | Not applicable | Globals have no list view |
| Publish | Not applicable | No draft flow on this global; Save writes directly |
| Rich text | Not applicable | The global has no rich-text field |

## Cleanup / revert

The test label was changed back to `Home` and saved. Verification through the API: the 5 items are exactly the snapshot above (same labels, URLs, and sections, in order). The discarded add-row and duplicate-section forms were never saved.

## Notes

- Update access is `publishContent`; read is public.
- Array rows start collapsed; `Show All` expands them for editing.
- No code changes were made.
