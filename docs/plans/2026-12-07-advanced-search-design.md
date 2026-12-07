# Advanced search — design

**Status:** supported-only `/advanced-search` implemented; Tasks 1-4 consumed; Task 5 docs reconciliation; Task 6 final verification pending; no independent full gate; pre-existing issues not hidden. **No-git / no `gh`.**

## Problem

The XenForo example has a richer advanced-search form than Binturong’s `/search`. Binturong users need those filters without implying unsupported forum/media collections exist.

## Solution

Add a **separate `/advanced-search` GET page**, leave `/search` unchanged, and implement only features supported by current data. No new collections or schema. `/advanced-search` is supported-only: no XenForo-only tabs, fields, collections, media, member search, tags, categories not supported, match-any/match-phrase, boolean operators, autocomplete, relevance-algorithm knobs, or non-published content.

Current searchable collections are **`posts` (Updates)**, **`issuances`**, and **`reports`**. Existing publication/access rules remain. Task 5 changes no app or schema code.

## Mapping from XenForo

- **Search everything** → `all`
- **Search threads** → `updates`
- Other XenForo tabs → **unsupported; omitted**
- **Keywords** → `q`, existing `cleanQueryText`, AND-all-words + substring matching, `MAX_QUERY_LENGTH=100`, `MIN_QUERY_LENGTH=2`, `MAX_WORDS=8`
- **Search titles only** → `titleOnly`; title-only matching; not `summary`, `identifier`, `meta.title`, `meta.description`, `slug`, or body; normalized `identifierKey` match disabled. Safe `titleOnly` values are exactly `1`, `true`, `on`.
- **Posted by** → `postedBy`; comma-separated names; **any match**, case-insensitive; applies to `posts` only; **no-op for issuances/reports**; `type=all` still includes nonposts; matching names come from publicly shown `populatedAuthors.name`, not `users`, email, id, drafts, unpublished records, or private data; unknown names match nothing; no user enumeration; no LIKE injection. `postedBy` filtering happens before pagination.
- **Newer than** → `newerThan`; strict ISO `YYYY-MM-DD`; invalid dates ignored; `publishedAt >= dayT00:00:00.000Z`; inclusive.
- **Older than** → `olderThan`; strict ISO `YYYY-MM-DD`; invalid dates ignored; `publishedAt <= dayT00:00:00.000Z`; inclusive at start of UTC day, not end-of-day; applies across collections. `newerThan > olderThan` -> no results, not an error. `publishedAt=null` rows are excluded when any range bound is active. `newerThan == olderThan` is valid and can match only exactly midnight on that day.
- **Order by relevance** → `order=relevance`, default; preserve current `-sortAt,-id`; **no invented relevance score**
- **Order by date** → `order=date`; `publishedAt` descending, `id` descending tie-breaker; missing/invalid `publishedAt` last; `publishedAt=null` still excluded when a range bound is active. `order=relevance` unchanged.
- **Search** → native no-JS GET submit; `q`, `type`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`, `page`; `page` preserved/reset correctly; filter changes reset `page`; `page` not rendered in `AdvancedSearchForm`; pager preserves filters and sets/resets `page`.

Omitted XenForo-only features: media, albums, media comments, profile posts, direct messages, tags, categories/filters not supported, match-any/match-phrase modes, boolean operators, autocomplete, relevance ranking algorithm, member search, non-published content.

## Architecture

Paths below are relative to `binturong-open-usg/`.

- `AdvancedSearchParams`: `SearchParams` (`q`, `type`, `page`) plus `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`. `SearchType = all | updates | issuances | reports`; `SearchOrder = relevance | date`. `ADVANCED_SEARCH_PATH = /advanced-search`.
- `parseAdvancedSearchParams`: no throw; unknown keys ignored; repeated params use first value; invalid `q`, `type`, `page`, `titleOnly`, `postedBy`, dates, and `order` fall back safely. `q` is `cleanQueryText`, NFC, wildcard/control stripped, trimmed, max 100 code points, min 2 code points, `AND`-all-words + substring, max 8 words; `q=null` shows prompt. `page` integer 1..10000; invalid page -> 1. No SQL/LIKE injection. `parseAdvancedSearchParams` preserves inverted ranges; `runAdvancedSearch` returns no results. No page reset invented in parser; page reset is UI policy.
- `src/search/params.ts`: extend parsing with advanced params; invalid values fall back safely; no throw.
- `src/search/query.ts`: `runAdvancedSearch(payload, params: AdvancedSearchParams, now = new Date()): Promise<SearchPage>`. Reuse `runSearch` machinery; `runSearch(payload, { q: string; type: SearchType; page: number }, now = new Date()): Promise<SearchPage>` unchanged for `/search`. `PAGE_SIZE=12`; `MAX_PAGE=10000`; totals `totalDocs`, `totalPages`, `page`; past-end recovery; `summaryFallback`. `order=relevance` database `-sortAt,-id`; `order=date` app ordering over full matching set before slicing; totals from `payload.count`. `summary` nullable, text not HTML, canonical slug links only; `SUMMARY_LIMIT=300`.
- `SearchResults`: reuse; optional `basePath='/search'` + `pageParams`; `/advanced-search` passes `basePath=/advanced-search`; `/search` unchanged; `pageHref` preserves `q`, `type`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`, sets `page` only for page > 1, resets by removing `page`, unknown keys dropped. `SearchResults` results use `SearchPage`, `SearchHit`, `summary`, no fake data. `role=status`, no-results/past-end separate; backend errors not fake empty.
- `AdvancedSearchForm`: native no-JS `<form method=get action=/advanced-search role=search>`, `q`, `type`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`, current values restored, `page` not rendered, filter changes reset page. `order=relevance|date`. `@antislop`: labels, fieldset/legend, visible focus, keyboard, AA light+dark, no raw colors in app, no `outline:none`, reduced-motion, no invented data. `@antislop-human` applies to accessibility. No XenForo-only features.
- Posted-by filtering happens **before pagination**. No schema change; no post-filtering after pagination. No raw SQL; parameterized `like` only for sanitized `q`; `postedBy` exact case-insensitive matching, no LIKE for names.
- UI uses local form/layout patterns and **@antislop / @antislop-human**.
- **@using-superpowers**: relevant skills first; **@grill-with-docs**; **@setup-matt-pocock-skills**; no `@to-spec`. **@antislop** in Task 3/4; no `@to-spec`. Task 5 docs-only; no app/schema. no-git/no-`gh`; no hosted migration.

## Error handling / authorization

No new trust boundary. `overrideAccess:false`, `draft:false`, existing `publishedSearchAccess`, published-only sources, slug requirement, canonical slugs, text-not-HTML, safe pagination. `publishedSearchAccess` rechecks per-source `_status=published` under caller access. `postedBy` reads only published `posts` under `overrideAccess:false`, `draft:false`, and uses name-only `populatedAuthors.name`; `users` is never queried. Invalid filters degrade to safe defaults; backend errors still surface as search-unavailable, never fake empty results. `summaryFallback` re-reads source under `overrideAccess:false`, `draft:false`, returns null on inaccessible source; main query failures throw. No secrets/private data. `@antislop` no invented data.

## Verification

Pure tests; `runSearch` / `runAdvancedSearch` tests; page render tests; existing search regressions; `@antislop` keyboard/contrast checks; `tsc`, lint, test-int, e2e as available. No hosted migration. no-git/no `gh`. Task 5 docs-only verification: file reads, no `@to-spec`, no git/`gh`, no app/schema. Task 6 final verification pending. No independent full gate. Do not claim tests not run; do not claim full `@antislop` Delivery Gate PASS in Task 5. no `@to-spec`.

## Known discrepancies (not hidden)

- **Pre-existing `plans/public-search.md` spec/status.** `/search` note says implemented and verified on synthetic `binturong_test`, nothing pushed or integrated, independent whole-slice review not done; references `docs/superpowers/specs/2026-11-09-public-search-design.md` + `docs/superpowers/plans/2026-11-09-public-search.md`. `plans/public-search.md` unverified section says `/issuances` and `/reports` not live / results hidden, but current `searchTargets` marks `posts`, `issuances`, `reports` live; migration timestamp differs; no-git + no-`gh` wins over `docs/agents/issue-tracker.md`; shared `Pager` arrows vs `@antislop` no-arrows known discrepancy retained. Task 5 does not rewrite pre-existing `/search` verification claims.
- **`migrateFresh` incident.** Task 2 `migrateFresh` / `migrate:fresh` was killed pre-confirm at `(y/N)`, exit 143. No migration authorized. No DB dropped/reset. No repo files from it. **No full DB re-verify after incident.** No hosted migration. No schema. No app change in Task 5.
- **Unaccounted artifacts not touch.** Unaccounted artifacts, pre-existing untracked files, generated `.next`, `tsconfig.tsbuildinfo`, migration artifacts, and app source are left untouched. Without git, pre-existing vs introduced cannot be proven in Task 5. No app/schema. no-git.
- **8 regressions not hide.** Task 4 focused regressions: `npx vitest run tests/int/search-pure.int.spec.ts tests/int/search-page.int.spec.ts tests/int/search-query.int.spec.ts tests/int/search-index.int.spec.ts tests/int/public-boundaries.int.spec.ts` reported **8 failed / 105 passed**; e2e separately **22 passed**. The 8 pre-existing regressions are not introduced by docs, not fixed, not suppressed, not fully re-verified in Task 5. `search-pure` 39/39 and `search-page` 17/17 reported; `tsc`/`eslint` reported clean in those tasks; full independent Task 6 gate pending. List: (1) `search-query` `filters_by_type_across_posts_issuances_and_reports` `POST /api/search/reindex` 500 `Search index did not converge to its published sources`; (2) `search-query` `treats_markup_and_sql_like_text_as_data` `\u0000x`->`x`, `like %x%`, `totalDocs=22`, `runSearch` untouched; (3) `search-index` `reindexes_only_the_requested_collections_and_converges_on_every_field`; (4) `search-index` `rolls_back_a_failed_multi_collection_reindex_leaving_the_previous_index_intact`; (5) `public-boundaries` `allows_publisher_reindex_and_rejects_bad_collections`; (6) `public-boundaries` `keeps_draft_changes_out_of_search_and_hides_stale_rows_after_failed_withdrawal_sync`; (7) `public-boundaries` `reports_failed_native_reindex_and_restores_the_prior_index_before_retry`; (8) `public-boundaries` `prevents_later_writes_when_a_real_native_failure_ends_the_reindex_transaction`.
- **Task 6 pending.** `@antislop` full Delivery Gate, independent fresh reviewer, `npx tsc --noEmit`, `npm run lint`, `npm run test:int`, `npm run test:e2e`, `npm test`, focused regressions, no `@to-spec`, no hidden git/`gh`, no secrets, no invented claims not completed in Task 5.
- **No independent full gate.** Task 1-4 reports/reviews are evidence, not a Task 5 re-run. Task 4 `@antislop` not full PASS; shared `Pager` arrows known; no full screenshot pixel diff; no real-device keyboard; no contrast re-run in Task 5. `Try again` minor issues recorded in Task 3 review; no app fix in Task 5. `order=date` earlier null-first concern was addressed in Task 2 fix-1 app ordering; independent full gate pending. `olderThan` literal start-of-day UTC documented; `postedBy` no-op for nonposts wins over stale "no match" wording; original "not implemented" status superseded by consumed Tasks 1-4.
- **No claims tests not run.** Task 5 is docs-only; no app tests, DB tests, migrations, build, lint, or `@antislop` app verification are run or claimed in Task 5. Prior task reports keep their own scope; not independently re-run. Full report `.superpowers/sdd/2026-12-07-advanced-search/task-5-report.md`.
- **No ADR.** `@domain-modeling`: no hard-to-reverse + surprising + real-tradeoff. no `@to-spec`.
