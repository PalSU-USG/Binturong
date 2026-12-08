# People positions checkpoint

**Goal:** Replace the free-text People position with an ordered dropdown plus Other.

**Status:** implemented, migrated locally, verified. no-git/no-`gh`; no hosted migration; no deploy.

## Decisions

- Q1: native Payload `select` plus a conditional `positionOther` text field, with a migration.
- Q2: the user's order is preserved. President is first; Other is last.
- Q3: `Procurment Officer` corrected to `Procurement Officer`.
- Existing raw text is compared case-insensitively after trimming. A match becomes its list value; anything else becomes `other` with the original text in `positionOther`.

## Storage

- PostgreSQL enum labels have a 63-byte limit, so the stored values are short stable codes `p01` to `p35`, plus `other`.
- The full titles live in `src/collections/People/positions.ts` as `positionOptions`.
- `resolvePosition` maps a code to its title and handles `other` plus legacy raw text.
- Codes are stable by index: append new positions, never reorder.

## Change

- `People.terms.position`: text to select.
- New `People.terms.positionOther`: text, shown only when position is Other.
- `holders` and the organization chart resolve the display title.
- Migration `20261208_080916_people_positions`: adds both columns, backfills, creates both enum types, and casts main and version tables.
- Generated Payload types were regenerated.

## Verification

- `payload_migrations`: 21 applied.
- Existing rows: `Website Manager` to `p34`, `Assistant Website Manager` to `p35`.
- `people-fields` and `government-pages`: 13 passed.
- `domain-publication`: 27 passed.
- `tsc`: 0 source errors.
- Changed-file eslint: 0 errors, 4 warnings about unused migration arguments.
- Live organization page: 200, names shown, positions shown as full titles, no raw codes.

## Limits

- The migration was applied only to the local `binturong_test` database. Production needs the owner to run it.
- The shared dev/test database remains, as previously chosen.
