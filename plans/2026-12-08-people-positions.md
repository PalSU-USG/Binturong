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

## Organizational chart order

- The organization chart sorts terms by position order, not by office or name.
- `President` is first. `Assistant Website Manager` is last among known titles. `Other`, legacy text, and empty rank after the known list.
- Ties sort by person name, then newest start date.
- Browser check: `Website Manager` (Nestor Jann Asag) appears before `Assistant Website Manager` (Mark Cedie B. Buday).
- `positions` tests: 4 passed. `tsc`: 0 source errors.


## Portrait ratio

- The portrait uses `aspect-[210/198]`, meaning A4 width with height at 4/6 of A4 height.
- Measured in the browser: 214 x 202 px on mobile and 254 x 239 px on desktop, ratio 1.061. No horizontal overflow at 320, 768, or 1280 px.
- `government-pages`: 9 passed. `tsc`: 0 source errors.

- Profile cards use `rounded-lg` (4 px, the design system's large radius) and `border-2 border-primary`. In light mode primary resolves to `#70430c`; the border is 2 px.

## Vice President

- Added `Vice President` with stable code `p36`. Existing codes `p01` to `p35` did not move.
- Dropdown and chart sort order now put Vice President second, after President.
- Migration history includes `20261208_085906_people_vice_president` adding `p36` to both enum types. `payload_migrations` has 22 rows.
- `positions`, `people-fields`, and `government-pages`: 17 passed. `tsc`: 0 source errors.

## Dev integration

The integration worktree combines local `dev` at `ebd240e` with `marc2` at
`437f6de`. Office holders retain the Manila date rules and resolve each
position once. Profile photos remain optional, matching the incoming `dev`
configuration. The chart retains the newer recorded decision to display
official contact email on published profiles.

Both People migrations are registered. The latest snapshot contains `p36`,
and rollback restores readable standard and custom titles in current and
historical terms. Fresh and populated migration suites passed. A separate
disposable Postgres round-trip covered a standard title, custom text, a null
position, and Vice President in both tables. The production build, its
TypeScript check, and sitemap generation passed using local test settings.
