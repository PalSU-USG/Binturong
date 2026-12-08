# Organizational chart by organization checkpoint

**Goal:** Make `/government/organizational-chart` an organizational view: one page per organization, with a people grid inside.

**Status:** implemented and verified. no-git/no-`gh`; no schema; no migration; no commit.

## Decisions

- One **organization per page**: an index at `/government/organizational-chart` and a detail page at `/government/organizational-chart/{slug}`.
- One card **per person term**, not one card per person.
- Card content: person name, position, office, term dates. **No link**, because no person detail route exists.
- Show published organizations that have a usable slug. Entries that cannot open are not listed. (This supersedes the earlier choice to show empty-slug organizations as unlinked.)
- Route by **slug**. No slug is invented.
- Only published organizations, offices, and people are read.

## Implementation

- `src/records/governmentQueries.ts`: `listOrganizations`, `readOrganizationChart`, `OrganizationEntry`, `OrganizationTerm`, `OrganizationChart`.
- `src/components/records/GovernmentPages.tsx`: the chart index lists organizations as `DestinationList` rows (title, “People and offices in this organization.”, arrow); the Government home description now says “Published organizations, with the people in each.”; `OrganizationChartPage` renders the term grid; `termRange` is shared with the office detail page.
- New route: `src/app/(frontend)/government/organizational-chart/[slug]/page.tsx`.
- Tests: `tests/int/government-pages.int.spec.ts` updated for the index, term cards, empty state, and not found. `tests/e2e/records.e2e.spec.ts` now expects the organization link on the chart.

## Verification

- `npx vitest run tests/int/government-pages.int.spec.ts`: **9 passed**.
- `npx tsc --noEmit`: pass.
- Changed-file eslint: no errors, one pre-existing `<img>` warning.
- `npm run build`: exit 0, with `/government/organizational-chart` and `/government/organizational-chart/[slug]`.
- Live checks against `127.0.0.1:3000`:
  - index 200, one linked organization plus unlinked entries with “No web address yet”;
  - `executive-organization` 200, shows Mark Cedie B. Buday and Nestor Jann Asag with their positions;
  - unknown slug 404.

## Limits

- Full Playwright e2e was not run. The dev server currently has a `next/cache` module resolution issue for Playwright, and the branch has known unrelated e2e failures.
- The five published organizations named `x` have empty slugs, so they are omitted from the index and have no detail page.
- The shared `binturong_test` database remains in use, as the user chose.
