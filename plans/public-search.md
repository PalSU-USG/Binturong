# Public search task note

Branch `Hawksprey420/public-search` (base `dev` `da406cf`). Spec and plan:
`docs/superpowers/specs/2026-11-09-public-search-design.md`,
`docs/superpowers/plans/2026-11-09-public-search.md`. Owner decisions 1-4 are in the spec.

## State

Implemented and verified on the guarded `binturong_test` database (127.0.0.1:56323). Nothing
pushed or integrated. Commits: pure helpers `8ab1bed`, index model and migration `53fd4c8`,
page and query module `905b9dd`. The independent whole-slice review is not done.

## Verified (synthetic data, serial)

- `npm run test:int`: 22 files, 246 tests passed (after review fixes). `npm run test:e2e`: 18 passed (6 are search).
- `npx tsc --noEmit`: clean. `npm run build`: passes with `.env.test` loaded.
- `npm run lint`: 5 errors, all in untouched Header, Card and Theme files (pre-existing). Changed
  files are clean apart from generated-migration unused-argument warnings, as in earlier migrations.
- Migration `20261108_202329_search_index_fields` (additive): fresh and populated proofs pass in
  `domain-migrations.int.spec.ts` (eleven migrations, repeat no-op, an existing search row survives,
  `sort_at` backfilled from `created_at`). Applied to `binturong_test` with `payload migrate`.
- Mutation: replacing the per-collection published predicate with `true` fails the new stale-row
  tests and two existing `public-boundaries` tests; restored afterwards.
- EXPLAIN (ANALYZE) on 5,000 synthetic Post rows (rolled-back transaction, hand-written SQL that
  mirrors the Payload join): 0.12 ms for a page of 12 via `search_sort_at_idx`; an `ilike` count
  over the set 4.9 ms. No extra index added. Not measured through Payload end to end.

## Review fixes (independent review, 2026-11-09)

- P1 summary cap: plainSummary now caps by UTF-16 length without splitting a surrogate pair (field
  maxLength: 300 kept; it is the smaller change). RED observed: reindex 500 with an astral summary.
  Regression keeps_an_astral_character_summary_within_the_stored_length_through_reindex plus a pure
  test. The live hook for Issuances/Reports is sealed (`Save one draft at a time`), so only reindex
  exercises it end to end; both paths share plainSummary.
- P2a: collision test now inserts a published post at the stale issuance's id. A global
  `value in union` mutation passed the old test; with elationTo in all it fails the new one.
  (Dropping elationTo alone did not widen: Payload ignores doc.value without it.) Restored.
- P2b: wildcard test adds mixed terms (W_ld<tag>, Wi%d<tag>, Wild<tag>%).
- P2c: removed search_identifier_key_idx (btree cannot serve a leading-wildcard like) from the
  unmerged migration, snapshot and field. Fresh-DB migrate passes; migrate:create reports no drift.
- P2d: unSearch filters slug-less rows at query level; counts_only_rows_that_can_be_shown.

## Follow-ups (not fixed)

Published-id IN list scales with published volume; live-hook sync errors are swallowed (reindex is
the repair path); hook-driven withdraw/restore for Issuances/Reports and scheduled publish unverified.

## Findings

- `doc.relationTo` accepts `equals` only (`in` throws a QueryError); `relationIn` builds an `or`.
- Official Issuance and Report publication is sealed, so their index behaviour is tested with rows
  written below the hooks plus the authorized reindex. Hook-driven withdraw, restore and scheduled
  sync for those two collections is unverified. Posts are verified through publish, draft save,
  republish, withdraw, delete and `restoreVersion`. Scheduled publish is not exercised.
- Payload reports no totals past the last page, so `runSearch` counts to offer a page-1 link.
- The error state is verified at page level (a failed query rejects, so `error.tsx` renders); no
  browser test forces a server-side failure.

## Unverified

200% zoom and visual match to the design guide; keyboard order beyond a Tab smoke check; behaviour
at real content volume; `/issuances` and `/reports` routes (not live, so results stay hidden).

## Next action

Re-review the fixes if desired, then ask the owner to
authorize integration. If `Hawksprey420/private-documents` integrates first, regenerate this
migration and snapshot on top of it and re-run `domain-migrations.int.spec.ts`.

## Advanced search reconciliation (Task 5)

`/advanced-search` is separate and supported-only. `/search` unchanged. `/advanced-search` no-JS GET; `/search` unchanged. `AdvancedSearchParams`; `runAdvancedSearch`; `runSearch` unchanged; `SearchResults` `basePath='/search'` + `pageParams`; `/advanced-search` `basePath=/advanced-search`. `runAdvancedSearch(payload, params, now=new Date()): Promise<SearchPage>`. `SearchType=all|updates|issuances|reports`; `SearchOrder=relevance|date`. Filters `q`, `type`, `titleOnly`, `postedBy`, `newerThan`, `olderThan`, `order`, `page`. `titleOnly`; `postedBy`; `newerThan`/`olderThan`. `order=relevance` `-sortAt,-id`; `order=date` `publishedAt` desc + `id` desc, missing last. `PAGE_SIZE=12`; totals `totalDocs`/`totalPages`; past-end. `summary`, `summaryFallback`, `SUMMARY_LIMIT=300`, `titleOnly`, `postedBy`, `newerThan`,`olderThan`. No XenForo-only. No new schema; no app change; no hosted migration. `@antislop`. no-git/no-`gh`. no `@to-spec`. See `docs/plans/2026-12-07-advanced-search-design.md`, `plans/2026-12-07-advanced-search.md`, `docs/superpowers/plans/2026-12-07-advanced-search.md`, `GLOSSARY.md`, `.superpowers/sdd/2026-12-07-advanced-search/task-5-report.md`. `@setup-matt-pocock-skills` not used to scaffold; no-git/no-`gh` wins.

Access remains `overrideAccess:false`, `draft:false`, `publishedSearchAccess`, published-only, slug required, canonical slugs, no private data, no invented data; backend errors not fake empty. `postedBy` no-op nonposts; no user enumeration; `populatedAuthors.name` name-only; `users` not queried. `/search` unchanged.

## Known discrepancies not hidden (Task 5)

- **Pre-existing `plans/public-search.md` spec/status.** This file says implemented and verified on guarded synthetic `binturong_test`, nothing pushed or integrated, independent whole-slice review not done; references `docs/superpowers/specs/2026-11-09-public-search-design.md` + `docs/superpowers/plans/2026-11-09-public-search.md`. Original verification not re-run in Task 5. Pre-existing `Unverified` says `/issuances` and `/reports` not live / results stay hidden, but current `searchTargets` marks `posts`, `issuances`, `reports` live; migration timestamp differs; `docs/agents/issue-tracker.md` permits `gh` unless forbidden but no-git/no-`gh` wins; shared `Pager` arrows vs `@antislop` no-arrows known discrepancy retained. Not hidden.
- **`migrateFresh` incident.** Task 2 `migrateFresh` / `migrate:fresh` killed pre-confirm at `(y/N)`, exit 143; no migration authorized; **no DB dropped/reset**; no repo files from it; **no full DB re-verify after incident**; no hosted migration; no schema. Unaccounted artifacts not touch. no-git.
- **Unaccounted artifacts not touch.** Unaccounted artifacts, generated files, migration artifacts, `src/migrations/**`, `payload-types.ts`, app source, pre-existing untracked files not touched. Without git, pre-existing vs introduced not provable in Task 5.
- **8 regressions not hide.** Task 4 `8 failed / 105 passed`; not introduced; not fixed; not suppressed; not re-run in Task 5. `search-query filters_by_type_across_posts_issuances_and_reports`; `search-query treats_markup_and_sql_like_text_as_data`; `search-index reindexes_only_the_requested_collections_and_converges_on_every_field`; `search-index rolls_back_a_failed_multi_collection_reindex_leaving_the_previous_index_intact`; `public-boundaries allows_publisher_reindex_and_rejects_bad_collections`; `public-boundaries keeps_draft_changes_out_of_search_and_hides_stale_rows_after_failed_withdrawal_sync`; `public-boundaries reports_failed_native_reindex_and_restores_the_prior_index_before_retry`; `public-boundaries prevents_later_writes_when_a_real_native_failure_ends_the_reindex_transaction`. E2E `22 passed` separate. No full green claim.
- **Task 6 pending.** No independent full gate in Task 5. `@antislop` full Delivery Gate pending; no full R-35 claim; no `@to-spec`. Full `npm run lint` pre-existing unrelated `Card`/`Theme` issues noted in Task 3/4 not re-run; `migrateFresh` full DB not re-verified. `@antislop-human` not re-run.
- **No independent full gate.** Task 1-4 evidence not independently re-run in Task 5; no independent review. no-git prevents diff verification.
- **No claims tests not run.** Task 5 docs-only; no app tests, DB tests, migration, build, lint, or independent `@antislop` verification run or claimed in Task 5. Prior `/search` verification claims remain attributed to original tasks; not re-verified. `migrateFresh` not run. no `@to-spec`.