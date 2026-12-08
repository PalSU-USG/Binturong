# Office parent picker checkpoint

**Goal:** Stop the Office admin form from offering invalid "Part of office" values.

**Status:** implemented and focused-verified. no-git/no-`gh`; no schema; no migration; no commit.

## What happened

- A draft save of Office `400 OSAS` returned `PATCH /api/offices/400 400` with "The following field is invalid: parent".
- The dev database had only that one office, so the picker could offer the office itself.
- Server validation already rejected self-cycles and cross-organization parents.
- The user confirmed the selected parent was the office itself.

## Decisions

- **Q1:** the selected parent was OSAS itself.
- **Q2:** exclude the current office from its own parent options.
- **Q3:** keep the same-organization rule and filter the picker by the form's organization.

## Change

- `src/collections/Offices.ts`: the `parent` relationship now has a `filterOptions` helper that:
  - excludes the current document id;
  - limits options to the organization currently selected in the form;
  - leaves the server-side cycle and organization validation in place.
- `tests/int/admin-config.int.spec.ts`: asserts the filter for numeric and populated organization values, no id, and no organization.

## Verification

- TDD RED: the new test failed with `expected 'undefined' to be 'function'` before the filter existed.
- TDD GREEN: the focused test passes after the change.
- `npx tsc --noEmit`: pass.
- `npx eslint src/collections/Offices.ts tests/int/admin-config.int.spec.ts`: pass.
- Full `admin-config` file: 16 passed, 1 failed. The failure is the pre-existing "explains every editor-facing field" check for People field descriptions, unrelated to this change.
- Admin browser interaction was not re-run because no credentials were used. The filter is covered at the config level.

## Next action

User runs `git add` and `git commit` when ready. Optionally confirm the picker in a signed-in admin session.
