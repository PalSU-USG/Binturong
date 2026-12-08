# Advanced Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `/advanced-search`, a no-JS GET page reusing current public search with supported XenForo-style filters.

**Architecture:** Extend `src/search/params.ts` + `src/search/query.ts`; separate `src/app/(frontend)/advanced-search/page.tsx` + `src/search/AdvancedSearchForm.tsx`. No schema changes; preserve `/search`.

**Tech Stack:** Next.js App Router, React, TypeScript, Payload `@payloadcms/plugin-search`, Vitest, Playwright.

**Spec:** `docs/plans/2026-12-07-advanced-search-design.md`

## Global Constraints

- **no-git / no `gh`**; no commits; no hosted migration; no deploy.
- `@using-superpowers`; invoke relevant skills first.
- `@grill-with-docs`; `@setup-matt-pocock-skills`; **@antislop + @antislop-human**.
- no-git user has priority over `docs/engineering-workflow.md`.
- `SearchType=all|updates|issuances|reports`; only `posts`, `issuances`, `reports`.
- `MIN_QUERY_LENGTH=2`, `MAX_QUERY_LENGTH=100`, `MAX_WORDS=8`, `MAX_PAGE=10000`, `PAGE_SIZE=12`, `SUMMARY_LIMIT=300`.
- no raw colors; keyboard + visible focus; AA both themes; no `outline:none`.
- `overrideAccess:false`, `draft:false`, published-only; no private data; no invented data.
- no new schema/collections/XenForo-only tabs; no `@to-spec`.

## Review Focus

1. Unknown/repeated/invalid `q`, `type`, `page`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order` params → safe defaults, no throw, no SQL/LIKE injection.
2. Invalid date range (`newerThan > olderThan`) → no results, not an error; invalid dates ignored; `publishedAt` null excluded from range.
3. `postedBy` before pagination; any-match multi-name; no-op for issuances/reports; no drafts/unpublished/private users.
4. `titleOnly` truly restricts matching; no fallback to summary/identifier/slug.
5. Order relevance/date + pagination totals + past-end behavior stable; `page` reset on filter changes.
6. Filter keyboard + label + focus; no raw colors; light/dark AA; errors not disguised as zero results.

## File Structure

- Modify `binturong-open-usg/src/search/params.ts`: `AdvancedSearchParams`, parser, `ADVANCED_SEARCH_PATH`.
- Modify `binturong-open-usg/src/search/query.ts`: advanced `Where`, ordering, posted-by, totals.
- Create `binturong-open-usg/src/app/(frontend)/advanced-search/page.tsx`.
- Create `binturong-open-usg/src/search/AdvancedSearchForm.tsx`.
- Reuse `SearchResults`, `Pager`, `searchCanonicalPath`, `summaryFallback`, `publishedSearchAccess`.
- Add optional `SearchResults` `basePath='/search'` + `pageParams`; `/advanced-search` passes `basePath='/advanced-search'`, all filters + `order`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`; pager links stay on advanced page. `/search` unchanged.
- Modify `binturong-open-usg/tests/int/search-pure.int.spec.ts`, `search-page.int.spec.ts`, `search-query.int.spec.ts`, `tests/e2e/search.e2e.spec.ts`.
- Update `docs/plans/2026-12-07-advanced-search-design.md`, `plans/public-search.md`, `GLOSSARY.md`.

---

### Task 1: Advanced params contract

**Files:**
- Modify `binturong-open-usg/src/search/params.ts`
- Test `binturong-open-usg/tests/int/search-pure.int.spec.ts`

**Interfaces:**
- Produces `AdvancedSearchParams`, `parseAdvancedSearchParams(raw): AdvancedSearchParams`, `ADVANCED_SEARCH_PATH='/advanced-search'`.
- `AdvancedSearchParams extends SearchParams { titleOnly:boolean; postedBy:string[]; newerThan:string|null; olderThan:string|null; order:'relevance'|'date' }`.

- [ ] **Step 1: Write failing pure tests** for supported values, invalid/repeated values, safe query normalization, `titleOnly`, `postedBy`, ISO dates, invalid range policy, `order`, page reset inputs.
- [ ] **Step 2: Run** `npx vitest run tests/int/search-pure.int.spec.ts` in `binturong-open-usg`. Expected FAIL: parser missing.
- [ ] **Step 3: Implement minimal parser** reusing `cleanQueryText`, `parseSearchParams`, safe `page`, `type`, no-throw.
- [ ] **Step 4: Run** same command. Expected PASS.
- [ ] **Step 5: No-git checkpoint**; no `git`/`gh`.

### Task 2: Advanced query filtering + ordering

**Files:**
- Modify `binturong-open-usg/src/search/query.ts`
- Test `binturong-open-usg/tests/int/search-query.int.spec.ts`

**Interfaces:**
- Produces `runAdvancedSearch(payload, params: AdvancedSearchParams, now=new Date()): Promise<SearchPage>`.
- Consumes Task 1 `AdvancedSearchParams`.
- Keeps `runSearch` signature + behavior unchanged for `/search`.

- [ ] **Step 1: Write failing integration tests** synthetic published posts/issues/reports; title-only; posted-by any-match multi-name; date inclusive range; invalid range; `order=relevance`; `order=date`; totals/pagination; stale-null summary fallback; published-only; no schema.
- [ ] **Step 2: Run** `npx vitest run tests/int/search-query.int.spec.ts`. Expected FAIL.
- [ ] **Step 3: Implement** `runAdvancedSearch`, `TEXT_FIELDS` title-only branch, `publishedAt` `greater_than_equal`/`less_than_equal`, `sort`, pre-pagination `posts` id restriction, no raw SQL.
- [ ] **Step 4: Run** same command. Expected PASS. Also run `npx vitest run tests/int/search-pure.int.spec.ts tests/int/search-query.int.spec.ts`.
- [ ] **Step 5: No-git checkpoint**.

### Task 3: `/advanced-search` UI + `@antislop`

**Files:**
- Create `binturong-open-usg/src/app/(frontend)/advanced-search/page.tsx`
- Create `binturong-open-usg/src/search/AdvancedSearchForm.tsx`
- Modify `SearchResults`: optional `basePath='/search'` + `pageParams`; `/advanced-search` preserves all filters + `order`; `/search` unchanged.
- Test `binturong-open-usg/tests/int/search-page.int.spec.ts`

**Interfaces:**
- `AdvancedSearchForm props={ { values:AdvancedSearchParams } }`.
- Page `renderToStaticMarkup`, `parseAdvancedSearchParams`, `runAdvancedSearch`, metadata, `SearchResults`.
- GET params `q`, `type`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`, `page`.
- `pageHref` preserves advanced params + `order`, resets/sets page.
- **Load @antislop + @antislop-ui + @antislop-human before editing.**

- [ ] **Step 1: Write failing render tests** `/advanced-search`; `role=search`; labels; `name=...`; current values; no-JS; no XenForo-only tabs; result order; no active color-only state; errors separate; no `dangerouslySetInnerHTML`.
- [ ] **Step 2: Run** `npx vitest run tests/int/search-page.int.spec.ts`. Expected FAIL.
- [ ] **Step 3: Implement** separate page + form; `q=null` prompt; `GET`; sticky not needed; `Search results` `aria-label`; `autocomplete=off` only where appropriate; no arbitrary user raw markup; no raw colors.
- [ ] **Step 4: Run** same command + `npx vitest run tests/int/search-pure.int.spec.ts tests/int/search-query.int.spec.ts`. Expected PASS.
- [ ] **Step 5: Verify @antislop** keyboard Tab/Shift+Tab; visible focus; checkbox/radio; fieldset/legend; `aria-label`; no `outline:none`; no raw colors; contrast AA light/dark; reduced-motion. No invented fields.
- [ ] **Step 6: No-git checkpoint**.

### Task 4: E2E + existing regressions

**Files:**
- Modify `binturong-open-usg/tests/e2e/search.e2e.spec.ts`
- Run existing `tests/e2e/search.e2e.spec.ts`

- [ ] **Step 1: Write failing E2E** `/advanced-search` no-JS GET; `/search` unchanged; filters persist; order; pagination; keyboard/focus; invalid params; error not empty.
- [ ] **Step 2: Run Playwright test. Expected FAIL.**
- [ ] **Step 3: Implement only test-support changes if needed; no application redesign.**
- [ ] **Step 4: Run** `npx playwright test tests/e2e/search.e2e.spec.ts`. Expected PASS.
- [ ] **Step 5: No-git checkpoint**.

### Task 5: Docs + domain glossary

**Files:**
- Modify `GLOSSARY.md`: **Advanced search**, **Title-only search**, **Posted by**, **Search order**; no implementation details.
- Modify `plans/public-search.md` or create `plans/2026-12-07-advanced-search.md`.
- Modify `docs/plans/2026-12-07-advanced-search-design.md`.
- Update `plans/2026-12-07-advanced-search.md` and `plans/public-search.md`.
- No ADR unless hard-to-reverse + surprising + real tradeoff. Not needed. no `@to-spec`.

- [x] **Step 1: Document supported-only `/advanced-search`, `/search` unchanged, no-JS GET, `AdvancedSearchParams`, `runAdvancedSearch`, `runSearch`, `SearchResults`, no schema, access, filters semantics, ordering, totals, `summary`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, no XenForo-only, `@antislop`, no-git/no-`gh`, no hosted migration, no new schema, mapping.**
- [x] **Step 2: Document known discrepancies** from existing `plans/public-search.md`; don’t hide unverified. Not hidden: pre-existing `plans/public-search.md` spec/status; `migrateFresh` incident killed pre-confirm no DB drop + no re-verify; unaccounted artifacts not touch; **8 regressions not hide**; **Task6 pending**; **no independent full gate**; **no claims tests not run**; `Pager` arrows; `olderThan` literal start-of-day UTC; `postedBy` no-op nonposts; `@antislop` pending.**
- [x] **Step 3: No commit; no `gh`; no hosted migration; no-git; no schema; no app; no subagents; no `@to-spec`.**

**Task 5 status:** docs-only; `@using-superpowers`; `@grill-with-docs`; `@setup-matt-pocock-skills`; `@antislop`; no `@to-spec`. `docs/plans/2026-12-07-advanced-search-design.md`; `plans/2026-12-07-advanced-search.md`; `plans/public-search.md`; `GLOSSARY.md` updated; this checklist kept honest. Full report `.superpowers/sdd/2026-12-07-advanced-search/task-5-report.md`. **No app/schema change; no commit; no-git/no-`gh`; no hosted migration; no independent full gate; Task6 pending.**

### Task 6: Final verification + independent review

**Files:** all changed + tests.

- [ ] **Step 1:** `npx tsc --noEmit`; `npm run lint`; `npm run test:int`; `npm run test:e2e`; `npm test` where available. No deploy.
- [ ] **Step 2:** Focused `npx vitest run tests/int/search-pure.int.spec.ts tests/int/search-page.int.spec.ts tests/int/search-query.int.spec.ts tests/int/search-index.int.spec.ts tests/int/public-boundaries.int.spec.ts`.
- [ ] **Step 3:** `@antislop` full delivery gate.
- [ ] **Step 4:** Independent fresh reviewer (`reviewing code`/`requesting-code-review` if available) checks whole feature; no independent review = not complete. No-git/no-`gh`.
- [ ] **Step 5:** `@using-superpowers` final check; no hidden `git`/`gh`; no secrets; no invented claims.
