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

## Profile card refinement (2026-12-08)

- `readOrganizationChart` now reads `profilePicture` and `socialLinks` with `depth: 1`.
- Each term card shows the profile picture when present, the person name, position, office, term dates, and safe social links.
- Links pass through `safeUrl`; `javascript:` and other unsafe schemes are not rendered.
- The card is a vertical column: large 4:3 portrait first, then name, position, office and term, corporate email, and social links.
- Corporate email is now public: `People.corporateEmail` `read` changed from staff-only to `() => true`, with the comment that drafts remain staff-only through the collection read rule. The privacy test was updated to require the public value. This was an explicit authorization change requested by the owner.
- Cards are compact fixed-width columns: 13.5rem on mobile and 16rem from `md`, in a centered flex-wrap list. Border and radius come from the design tokens (`border-border`, `rounded-md`), not the reference site's orange palette.
- Cards use `bg-card`, `text-card-foreground`, `border-border`, `text-muted-foreground`, and `text-link`.
- `government-pages`, `people-fields`, and `domain-publication`: 40 passed. `tsc`: pass. Live anonymous organization page: 200, two `mailto` addresses, Facebook link, and name headings rendered.

## Contact row refinement (2026-12-08)

- Office and term are separate rows, not one comma-joined sentence.
- One centered contact row holds an icon-only Lucide `Mail` link with `aria-label="Email {name}"` and the social links. The address is not shown as text.
- Card content is centered: portrait block, name, position, office, term, and contact row.
- Lucide supplies `Facebook`, `Twitter`, `Instagram`, `LinkedIn`, `YouTube`, and `Mail`. It has no `Discord`.
- Known platforms get icon-only links with `aria-label`. Unknown platforms, including Discord, stay as text links so real contact data is not silently dropped.
- `government-pages` tests: 9 passed. `tsc`: pass. Live anonymous page: 200, both mailto links, `aria-label="Facebook"`, office and term present separately, no combined sentence.
- Browser check at 320, 768, and 1280 px: no horizontal overflow; card widths 216 px and 256 px; 1 px border; 2 px radius.

## Limits

- Full Playwright e2e was not run. The dev server currently has a `next/cache` module resolution issue for Playwright, and the branch has known unrelated e2e failures.
- The five published organizations named `x` have empty slugs, so they are omitted from the index and have no detail page.
- The shared `binturong_test` database remains in use, as the user chose.

## Organization year filter (2026-12-08)

- The organization detail page has the shared `RecordFilters` year dropdown above the people grid.
- Options are `All years` plus published academic years, newest first from `listAcademicYears` (`-startDate, -label`).
- The latest year is selected by default. An explicit empty `year` parameter selects All years.
- Terms without an academic year appear only under All years.
- `government-pages`: 10 passed. `tsc`: 0 source errors. Live page: 2026-2027 selected, people grid rendered.
