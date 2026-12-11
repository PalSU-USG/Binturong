# Redis Published ID Set cache — task checkpoint

## Goal

Cache the search access Published ID Sets (posts/issuances/reports) in Redis
(Upstash REST in prod) behind `publishedSearchAccess`, behaviour-preserving,
evidence-gated. Full decision record: ADR 0002 (to be written with code).

## Task isolation

- Base commit: `b5c3a1c` (`private/marc3` tip) — branch rebased onto
  marc3 on 2026-12-11 at owner direction ("marc3 branch only") so PR #4
  (`aceday/Binturong-Private#4`, base `marc3`) carries only the Redis
  commits. Original dev-line base was `b6cf007`; pre-rebase tip preserved
  locally as `backup/feature-redis-pre-marc3` (`079f169`).
- Branch/worktree: `aceday/feature-redis` at
  `/home/mac/orca/workspaces/Binturong/feature-redis`
- This is the task implementation worktree.

## Settled decisions (grilled 2026-12-11, user confirmed)

- Scope: only the `publishedSearchAccess` ID sets. Out: matchingPostIds,
  date-ordered search rows, reindex, record lists, sessions, jobs, rate
  limiting, delivery semaphore.
- Behaviour-preserving: immediacy on normal paths; bypass paths
  (direct SQL, `payload.db.*`) TTL-bounded only.
- Invalidation: `afterChange`/`afterDelete` purge on all 3 collections
  (new for issuances/reports; NOT gated on `disableRevalidate`) + post-commit
  purge at `transitionDomainRecord` commit and `scheduledPublication` commit
  (+ already-applied/receipt branches) + 60s TTL backstop (constant, v1).
- One cache entry `{posts, issuances, reports}`; term: Published ID Set.
- Fail-open: Redis unset/error/timeout/malformed ⇒ compute from Postgres.
- Provider: interface + in-memory fake first; prod adapter Upstash REST
  (`@upstash/redis`), single-region, free tier first. Account owned by user.
- Env: `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`, server-only,
  all-or-none (partial throws, `mediaStorage` precedent); unset = disabled.
- Local/tests: disabled by default; dedicated suite with fake via real
  lifecycle paths; flush helper for `payload.db.*` fixtures.
- Observability: error logs only (no IDs/credentials); rollback = unset env.
- Rollout: ship dark → enable prod-only by env after prototype gate.
- Record: ADR 0002; no new GLOSSARY.md (per `docs/agents/domain.md`).

## Prototype gate (all must pass before prod wiring)

1. Hit ⇒ zero source finds (instrumented).
2. Results identical cache-on/off incl. colliding IDs + empty corpus.
3. Race: warm → withdraw in open tx → concurrent refill → commit →
   post-commit purge ⇒ gone immediately.
4. Publisher bulk-update Posts hook behaviour probed + documented.
5. Throwing/malformed cache ⇒ identical results.
6. Serialized size at ~10k IDs/collection well under 10 MB.
Latency recorded, not gating (local wall-clock is noise).

## Verification commands (from binturong-open-usg/)

- `npm run test:int -- tests/int/search-published-ids-cache.int.spec.ts`
  (new focused suite) + existing search suites
- `npm exec -- tsc --noEmit --incremental false`
- `npm run lint` (changed files strictly)
- `npm run build` if time/env permits

## State

- 2026-12-11: implemented and committed as `34da72f`
  (feat(search): cache Published ID Sets in Redis). ADR 0002 + this
  checkpoint land with it in the following docs commit.
- Test DB: isolated container `binturong-redis-db-45323` (podman,
  volume `binturong-redis-45323`, plain postgres:17) on 127.0.0.1:45323,
  `binturong_test` migrated fresh from this branch. The shared 55322 DB
  belongs to the marc2 workspace (renamed tables/diverged schema) and was
  not used. Ignored `.env.test` in this checkout targets 45323.
  Container/volume are local-only; stop/remove after integration.
- Verified (this checkout, 45323 DB):
  - RED first: new suite failed on missing `@/search/publishedIdSetCache`.
  - `search-published-ids-cache.int.spec.ts`: 17 passed (env all-or-none,
    parse validation, memory TTL expiry, Upstash adapter key/ex/signal,
    hit = zero finds incl. colliding ids, miss refill, empty-corpus entry,
    throwing/garbage cache fail-open, purge helper never throws,
    Payload warm→withdraw purge despite `disableRevalidate`, issuances/
    reports hook purges, scheduled-unpublish hook+post-commit deletes ≥2,
    bulk-update probe purges).
  - Existing search suites (index/query/pure/page): 97 passed.
  - `tsc --noEmit --incremental false`: clean.
  - Strict eslint on all changed files: clean. Prettier applied to new
    files; `authorizePublication.ts` was already prettier-dirty at HEAD
    and was left unformatted to avoid unrelated churn.
  - Production build: not run (no production env in this checkout);
    config-load behaviour is covered by every int suite import.
- Gate residuals (recorded in ADR 0002): direct-Posts pre-commit refill
  race and hook-bypass writes are TTL-bounded (≤60s), not instant;
  `transitionDomainRecord` post-commit purge verified by inspection +
  symmetry with the exercised scheduled path, not via a full official
  transition (sealed-storage stack unavailable here).
- Commits (rebased onto marc3): `d06378a` feat; `1b46376` docs;
  `90891c1` fix (review blocker D1, below); `15935b4` docs; `add0fa7`
  feat (Vercel Marketplace KV env fallback); `9ef5818` docs; `c2a1ed4`
  feat (lone `REDIS_URL` support: https→REST candidate, redis(s)→TCP
  adapter via ioredis); `ccc72fd` docs; this update follows as docs.
- MongoDB prod port (2026-12-11, owner chose "port Mongo mode onto
  marc3"): cherry-picked `e4239f0` (prototype) + `611bb68` (dual-mode
  squash) from `private/db-mongodb` onto the merged marc3 base — zero
  conflicts — plus adaptation commit `3939601` (wrapper form for
  `build:mongodb`, direct `mongodb`/`pg` deps, dual-mode
  `PublishedIdSet` ids). Verified: `test:mongodb` 11 passed;
  `build:mongodb` local-scope build exit 0;
  `build:mongodb -- --atlas` with `MONGODB_URI` pointed at the local
  replica exit 0 (Atlas plumbing proven; the real prod URI exists only
  in Vercel Production env, untouched); Postgres focused +
  dev-mode-selection 30 passed; build-gate `tsc -p tsconfig.build.json`
  clean; full `tsc` 334 errors = db-mongodb's known PG-era test/script
  errors (8 outside tests, 7 in ported scripts); eslint 0 errors /
  42 warnings all in verbatim-ported files, core files strict-clean.
  Committed `payload-types` stay Mongo-flavoured (Postgres int tests
  regenerate the working tree to numeric ids — reverted before
  committing). PR #4 merged to marc3 as `2cc8ff6` before this port.
  Follow-up `6c1fbad`: Preview env carries `MONGO_URI` instead of
  `MONGODB_URI`, which made Atlas-mode builds fail with a cryptic
  `Invalid scheme` parse error on an empty URL. Config now accepts
  `MONGO_URI` as the last Atlas candidate (build + Vercel runtime
  auto-select) and throws a clear error when no connection string
  exists. Verified: dev-mode-selection 6 passed, MONGO_URI-only
  atlas-form build exit 0. Vercel `psu-binturong` Build Command was
  set via API to `npm run build:mongodb -- --atlas` (owner-approved)
  and verified in deployment logs; Preview green now depends only on
  the Preview `MONGO_URI` value being a valid Atlas URI.
- TCP Redis fix `5ac9f6e` (owner-approved after production logs):
  `REDIS_URL` TCP reads failed with "Stream isn't writeable and
  enableOfflineQueue options is false" on every first/concurrent/
  post-disconnect command (reproduced against a healthy local Redis
  on 13890; root cause: `enableOfflineQueue:false` +
  `retryStrategy` returning null after 2 tries permanently ends the
  client). Fix: offline queue on, `commandTimeout` 2s, reconnect
  capped but never giving up. Regression test (unreachable loopback,
  RED 21ms before fix) + focused suite 27 passed; real-server factory
  smoke (set/get/delete, concurrent first-use) passed locally.
  PR #5 (Mongo port) merged to marc3 as `e001f63` before this fix;
  this fix follows as its own PR. Note: `psu-binturong` env had no
  Redis vars at last check — the production log lines came from a
  deployment where `REDIS_URL` was set; enabling Redis in Vercel
  remains the owner's env step (hosted endpoint required).
  Pre-rebase equivalents: `34da72f`…`079f169` at the backup ref above.
  One cherry-pick conflict resolved (`transitionDomainRecord`): marc3
  has no `revalidatePublicLayout` call, so only the purge lines were
  kept — no marc2-line behaviour imported.
- Verified on marc3 base: disposable DB recreated fresh from marc3
  migrations, then renamed to marc3's adopted tables
  (`latest_updates`/`topics`/`general_activities`/`student_services` +
  `*_id` columns; marc3 migrations still create the old names).
  Focused suite 26 passed; search-index 12 passed — note the
  pre-existing collider test failed twice on the fresh DB
  (sequence-alignment assertion) and passes on both clean marc3 and
  this branch once sequences advanced; cache is disabled in that
  suite. `tsc` + strict eslint clean.
- Independent review (base `b6cf007..HEAD`): first pass found blocker D1 —
  the adapter passed `{signal}` as a Redis command argument (SDK spreads
  extra args into the command), so prod reads would never hit; fail-open
  masked it. Fixed in `d2035a1` (real SDK shapes, client-level signal
  factory, cast removed, wire-level tests against stubbed fetch, error
  scrubbing, parse size bound, ADR residual wording). Re-review:
  **approve**, D1 closed three ways (code, installed-SDK semantics, wire
  probe), no new defects; reviewer reran focused 19 + search-index 12,
  tsc/eslint clean, tree clean.
- Dirty files: none (`node_modules`, `.env.test` ignored; reviewer probes
  only under `/tmp/opencode/`).

## Push state

- Pushed to `private` (`aceday/Binturong-Private`) as
  `aceday/feature-redis` (original base `b6cf007`, verified by
  `ls-remote`). The marc3-rebased history replaces it via
  force-with-lease, updating PR #4 (base `marc3`) to the Redis-only
  diff (15 files vs marc3). `origin` (`PalSU-USG/Binturong`) untouched.

## Next action

Stop here: port commits pushed to `private` and PR #5 opened to
`marc3` (owner-directed "continue"). Vercel project `psu-binturong`
Build Command set via API to `npm run build:mongodb -- --atlas`
(owner-approved) and verified in preview deployment `dpl_DJPu15…`
log (wrapper Atlas mode selected). Preview builds still fail:
Preview env has no `MONGODB_URI` (`MongoParseError` on empty URL) —
owner adds the Production `MONGODB_URI` value to Preview scope in
the dashboard if green previews are wanted; the secret was never
read into this session. Production (`PAYLOAD_DB=mongodb` +
`MONGODB_URI`, both Production-scoped) is unaffected. Owner enablement when
ready (owner prefers Vercel Redis,
2026-12-11): install the Vercel Marketplace **Upstash for Redis**
integration on the `pal-su-usg/binturong` project, create/select a DB
(single region matching the Vercel project region, free tier fine; a
Vercel-managed Upstash account handles billing in-dashboard), scope
env vars to Production, redeploy (env changes need a redeploy), watch
error logs. The integration sets `KV_REST_API_URL`/`KV_REST_API_TOKEN`,
accepted as fallback names since `33abce4`; alternatively set
`UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` manually.
Rollback: remove the integration/env vars and redeploy.
Local test container `binturong-redis-db-45323` + volume
`binturong-redis-45323` remain for re-runs; remove with
`podman rm -f binturong-redis-db-45323 && podman volume rm binturong-redis-45323`
when no longer needed.
