# TDD marc3 Phase 1 — RED preparation (worker checkpoint)

## Branch state

- Workspace: `queenfish` worktree only. Local branch `aceday/tdd-marc3`,
  reset (fast-forward equivalent; prior HEAD `b6cf007` was not an ancestor)
  to freshly fetched `refs/remotes/origin/marc3` = `48b5d18`
  ("docs(plans): record Atlas index apply and deploy provisioning").
  Never committed to `marc3`. No push/PR/external comments made.
- **Ambiguity flagged**: a local branch also named `origin/marc3` exists
  (checked out at `/home/mac/src/Binturong`, another agent's audit area)
  at `3277a36`, diverged from remote marc3 (36 vs 21 commits, merge-base
  `02e1e05`). Remote marc3 `48b5d18` also equals local `marc3`, so it is
  the canonical head; this work bases there. Owner should confirm.
- Setup: `npm ci` (lockfile respected) in `binturong-open-usg/`; created
  ignored `.env.test` targeting local `binturong_test` on 55322 with
  synthetic secrets. Mongo suite uses its designed disposable
  `binturong_mongo_test` DB on the local replica set.
- Side effect noted: Postgres-mode test boots regenerate
  `src/payload-types.ts` id flavour (string→number). Restored via
  `git checkout`; pre-existing hazard, not part of this work.

## What marc3 changes vs main (38 commits, 114 files)

1. Dual-database mode: `src/db/mode.ts` (PAYLOAD_DB / Vercel-runtime
   auto-select / MONGO_URI fallback / clear missing-URI error), local
   replica-set scope, `src/db/mongoPool.ts` pool cap (default 5),
   `scripts/dev-wrapper.mjs`, mongoose adapter wiring + text job ids.
2. Mongo-only perf: per-request active-account memo keyed by user id
   (`src/access/activeAccount.ts`), batched `populateAuthors`
   (`src/collections/Posts/hooks/populateAuthors.ts`).
3. Redis Published-ID-Set search cache (`src/search/publishedIdSetCache.ts`,
   `publishedSearchAccess.ts`): Upstash REST + TCP (ioredis) adapters,
   KV_*/REDIS_URL env resolution, TTL 60s, fail-open to DB, purge hooks.
4. Explicit Mongo index provisioner (`scripts/mongo-indexes.mjs`):
   INDEX_PLAN compounds aligned to Payload adapter `-createdAt` fallback
   sorts, duplicate-slug preflight, dry-run, idempotent apply.
5. Docs/plans/ADRs recording the above; backup/FAQ/error-page commit
   `b5c3a1c` on marc3 is docs-only (implementation lives elsewhere).

Existing marc3 tests are extensive (dev-mode-selection 6, mongo-pool 7,
active-account-memo 7, populate-authors-batch 2, search-cache 27,
mongo suites 15). Gaps below are the uncovered edges found by tracing.

## Baseline (before RED files)

- `npm run test:int -- tests/int/mongo-pool.int.spec.ts tests/int/active-account-memo.int.spec.ts tests/int/populate-authors-batch.int.spec.ts tests/int/dev-mode-selection.int.spec.ts`
  → 4 files, **22 passed**.
- `npm run test:int -- tests/int/search-published-ids-cache.int.spec.ts`
  → **27 passed**.
- `npm run test:mongodb -- tests/mongo/indexes.mongo.spec.ts`
  → **4 passed** (run after RED file added; existing spec unaffected).

## RED tests written (local only, uncommitted, no production changes)

### 1. `tests/int/db-mode-resolution.int.spec.ts` — seam: `resolveMongoConfig` env boundary
- whitespace-only `MONGODB_URI` must throw the clear "no MongoDB
  connection string" error → currently returns `'   '` (truthy garbage).
- blank `MONGODB_URI` must be skipped for a valid `MONGO_URI` → currently
  wins over the valid candidate (`new URL('  ')` throws in test).
- local scope + blank `MONGODB_URL` must use replica-set default →
  currently returns `'  '`.
Run: `npm run test:int -- tests/int/db-mode-resolution.int.spec.ts tests/int/search-cache-error-scrub.int.spec.ts`
→ **4 failed** (3 here + 1 below), each for the defect reason above.

### 2. `tests/int/search-cache-error-scrub.int.spec.ts` — seam: `summarizeCacheError` log safety
- Mongo ObjectId lists (`"665f1a2b…"`) embedded in SDK error messages must
  be scrubbed like numeric lists → current regex
  `/\[[0-9][0-9,\s]*\]/g` requires a digit after `[`, so quoted hex ids
  leak verbatim into logs (test output shows both ObjectIds present).
Same run as above → failed as expected.

### 3. `tests/mongo/index-sorts.mongo.spec.ts` — seam: INDEX_PLAN vs adapter-accurate sorts
- No-year activities listing (`listActivities`, sort
  `['-eventDate','-id']` + adapter `-createdAt` fallback): winning plan
  `[FETCH, SORT, IXSCAN]` — plan lacks
  `{_status:1, eventDate:-1, _id:-1, createdAt:-1}` (only the
  academicYear-scoped descending compound exists; the unscoped ascending
  compound cannot serve the mixed-direction fallback sort).
- Oldest-first draft queue (`loadDrafts oldestFirst`, sort `'updatedAt'`
  + fallback): winning plan `[FETCH, SORT, IXSCAN]` — versions compounds
  are `-updatedAt` based; backward scan yields `createdAt:+1`, not `-1`.
Run: `npm run test:mongodb -- tests/mongo/index-sorts.mongo.spec.ts`
→ **2 failed**, both `expected [ 'FETCH', 'SORT', 'IXSCAN' ] to not include 'SORT'`.
ESLint clean on all three new files.

Supporting evidence: throwaway probe confirmed winning-plan SORT for
exactly these two shapes and IXSCAN-no-SORT for the neighbouring shapes
(upcoming asc, newest-first drafts, version drawer). Adapter append
verified in `@payloadcms/db-mongodb` `buildSortParam.js` (`getFieldByPath`
never matches `'-id'`, so `-createdAt` is appended to these sorts) —
same assumption the existing indexes spec already encodes. Assertions
read `winningPlan` only (rejected candidates excluded).

## Risks / assumptions

- Sort-shape assumption above is encoded at driver level, matching the
  existing indexes spec pattern; a Payload-level capture was not run.
- Mongo RED run drops/recreates the shared disposable `binturong_mongo_test`
  DB (suite design); do not run concurrently with another Mongo suite run.
- Node v26 here vs engines `22.x`; suites ran green regardless.
- `payload-types.ts` flavour flip on Postgres boots (restored; pre-existing).

## Smallest GREEN + refactor plan (owner approval requested; NOT implemented)

1. `src/db/mode.ts`: trim URI candidates and skip blanks before precedence
   picks (one helper), preserving withDatabase + clear-error semantics.
   Verify: new spec + dev-mode-selection (6) still pass. No refactor beyond.
2. `summarizeCacheError`: also replace 24-hex ObjectId strings with `[id]`
   (keep numeric-list scrub). Verify: new spec + search-cache spec (27).
3. `scripts/mongo-indexes.mjs` INDEX_PLAN: add
   `{_status:1, eventDate:-1, _id:-1, createdAt:-1}` on
   `general_activities`, and `{latest:1, 'version._status':1, updatedAt:1,
   createdAt:-1}` per VERSION_COLLECTIONS. Owner weighs index count/write
   cost. Verify: new mongo spec + indexes spec (idempotency still holds;
   provisioner re-run on Atlas picks new compounds up automatically).

## GREEN addendum (owner approved, local branch only)

Implemented on `aceday/tdd-marc3` (no push/PR/external changes):

1. `src/db/mode.ts`: `firstConfiguredUrl` trims candidates and skips blanks
   in both local and Atlas picks; blank-only still hits the clear
   missing-URI error. New spec 3/3 green; dev-mode-selection (6) unaffected.
2. `summarizeCacheError`: second replace scrubs 24-hex ObjectIds to `[id]`
   after the numeric-list scrub. New spec 1/1 green; search-cache spec (27)
   unaffected.
3. `scripts/mongo-indexes.mjs`: added general_activities
   `{_status:1, eventDate:-1, _id:-1, createdAt:-1}` and per-version-collection
   `{latest:1, 'version._status':1, updatedAt:1, createdAt:-1}`. New mongo
   spec 2/2 green (first attempt hit the known transient IX-lock flake in
   beforeAll; passed on rerun, twice confirmed). Existing indexes spec 4/4.

Regressions (exact commands in shell history): focused int baselines +
search-cache = 49 passed; eslint on all touched files exit 0;
`tsc -p tsconfig.build.json --noEmit` exit 0. Refactor: none beyond the
fixes — the blank-skip helper mirrors the existing cache-env pattern;
no behavior change. Generated `payload-types.ts` churn from test boots
restored; `tsconfig.build.tsbuildinfo` from the tsc run removed.
The six further gaps below remain out of scope.

## Other gaps noticed (not in RED set; for owner prioritization)

- `activeAccount` invalid-id/collection/disabled shapes: code looks
  correct; characterization tests would pass (regression pins only).
- `populateAuthors` Mongo path: single batched find has no per-author
  error isolation vs Postgres `disableErrors` loop; mixed-type ids could
  fail the whole read. Needs a repro before RED.
- `dev-wrapper.mjs`: Postgres branch does not clear an inherited
  `PAYLOAD_DB=mongodb`; log line says Postgres while mode stays Mongo.
- `resolveMongoConfig`: non-blank garbage URI (`'not-a-url'`) returns raw
  → obscure mongoose failure (owner decision: validate at resolve?).
- Cache env: uppercase `HTTPS://` REDIS_URL falls to TCP path.
- Vercel auto-select ignores `MONGODB_URL`-only envs (design ambiguity).
