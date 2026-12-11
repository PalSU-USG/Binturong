# MongoDB admin query optimization — task checkpoint (marc3)

## Goal

MongoDB-only, behaviour-preserving reduction of admin query amplification on
`marc3`: per-request account memoization, batched author loading, and an
explicit index provisioner for the sorts/filters Payload config does not
declare. Postgres mode executes none of the new paths.

## Branch state

- Branch/worktree: `marc3` only (owner direction 2026-12-11: "just marc3
  branch only first"). `aceday/feature-redis` untouched at `a730958`.
- Implementation commits on marc3: `48fd8fc` shared mode helper
  (`src/db/mode.ts`), `c8d2e22` per-request account memo + invalidation,
  `72981ef` batched `populateAuthors`, `f6f532e` index provisioner script,
  `d1a45f4` index-plan optimizer corrections, `fa19875` populateAuthors
  build-gate typing, `3bcae24` adapter fallback-sort index corrections,
  `ea6db06` memo keyed by user id.
- Handoff overlay preserved as `stash@{0}` ("handoff b5c3a1c overlay over
  marc3 f6f532e 2026-12-11"): the pre-session working tree was exactly
  `b5c3a1c` layered over marc3 HEAD; no unique edits existed (empty diff
  vs `b5c3a1c`). Drop the stash once marc3 is accepted upstream.

## Decisions

- MongoDB only; Postgres paths verbatim (gated by `src/db/mode.ts`).
- Memo is per-request (`WeakMap`), invalidated at account-write sites;
  revocation still applies from the next request. No `account_locks`
  change, no dashboard count approximation, no search text index work.
- Skills: `mongodb-query-optimizer` applied (ESR compounds, sort-direction
  matching, `explain` IXSCAN/no-SORT assertions, duplicate-slug preflight).
  `mongodb-atlas-stream-processing` evaluated and not applicable: no
  streaming workload, no MongoDB MCP/Atlas API credentials in this
  environment, and the skill's scope excludes query/index optimization.
  No stream processor was created (nothing billable started).

## Measurement

- Pre-memo local-replica measurement (recorded in `c8d2e22`): ~270
  `getActiveAccount` executions / 546 Mongo profile entries for one
  dashboard load. After: memo unit spec proves 3 checks = 1 users find,
  cross-request isolation, Postgres bypass.
- Index explains (indexes spec, seeded local replica): academic-years
  `-startDate,-label` and versions `{parent, updatedAt:-1,_id:-1}` sorts
  are IXSCAN with no SORT stage. RED before `d1a45f4`: academic-years
  plan contained a SORT stage (label direction mismatch).

## Independent review (b5c3a1c..b1f13a4)

Memo/batch/mode helper: approve. Index provisioner: BLOCK, three
confirmed defects, all fixed in `3bcae24`:
- versions index missed the real `[-updatedAt, -createdAt]` sort;
- every sort compound missed Payload's appended `-createdAt` fallback
  sort (`db-mongodb/dist/queries/buildSortParam.js`);
- `_peoples_versions` does not exist; the physical name is
  `_people_versions`.
Memo latent fragility (user id swap mid-request) fixed in `ea6db06`;
tests now also pin Users hook registration and the `select:{name:true}`
author-privacy boundary.

## Verification (2026-12-11, this checkout)

- `npm run test:mongodb` — 15 passed on the final commits (earlier run
  had one transient `IX lock` boot flake, green on rerun).
- Focused int after fixes: memo 7 + populate-authors 2 + dev-mode 6 = 15 passed.
- `tsc -p tsconfig.build.json --noEmit` clean (after `fa19875`).
- ESLint + Prettier clean on touched files.
- `npm run build:mongodb` (local scope, `.env.test` loaded) exit 0.
- Full Postgres suite on a fresh disposable DB (45323 container,
  Supabase roles + storage env provided): 769 passed; every failure was
  environmental (missing Supabase roles, storage bucket env, stale jobs
  on a reused DB). After providing them the affected files pass:
  official-publication 19/19, document-storage-live 2/2,
  document-uploads 7/7, document-delivery 6/6, and the storage-gated
  runs of the other two files in that 5-file batch.
  A final single full rerun was interrupted by the owner; no code
  failure is known outstanding.

## Push state

Not pushed. `refs/remotes/origin/marc3` is `b5c3a1c`; local marc3 is a
clean fast-forward ahead of it (no divergence, no force needed). Push
only on owner direction.

## Next action

Owner: dry-run the provisioner against Atlas
(`MONGODB_URI=... node scripts/mongo-indexes.mjs --dry-run` from
`binturong-open-usg/`), clean any reported duplicate slugs, then run
without `--dry-run`. Say the word to push marc3.

## Dashboard speed pass (perf/mongo-admin-speed, 2026-12-11)

Atlas evidence gathered read-only from the production URI (never printed):

- Only the 10 unique slug indexes existed. The dry run planned 38 missing
  indexes from the original plan.
- Explains on the dashboard shapes: published sorts did IXSCAN plus
  in-memory SORT, `lastTransition.at` lists did COLLSCAN plus SORT on every
  domain collection, and versions draft lists did IXSCAN plus SORT because
  Payload auto-creates only single-field indexes there.
- `serverStatus` reported 3 current connections with 497 available, so the
  cluster allows 500. Mongoose defaults to 100 connections per instance.

Changes (commit `db93f57` on `perf/mongo-admin-speed`, branched from marc3
`c04b1bc`):

- `src/db/mongoPool.ts`: `maxPoolSize` 5 (default), `minPoolSize` 0,
  `maxIdleTimeMS` 10000, overridable by `MONGODB_POOL_MAX` (1 to 100).
  Wired into the mongoose adapter's `connectOptions`.
- `scripts/mongo-indexes.mjs`: added `lastTransition.at` compounds for the
  seven domain collections and two `latest`/`version._status` compounds per
  versions collection (one serves `lastEditedBy`). Dry run now plans 63.
- `tests/int/mongo-pool.int.spec.ts`: 7 passing cases for the env boundary.
- `npm run mongo:indexes`: explicit provisioner entry point.

Verification: focused Vitest file 7 passed, Prettier and ESLint clean on
touched files, `tsc -p tsconfig.build.json --noEmit` reports only the
pre-existing missing `@upstash/redis`/`ioredis` modules in the borrowed
`node_modules`. Mongo suite not runnable here (no mongod or Docker).

Next action: none pending for indexes. 2026-12-11: the 63 indexes were applied
to Atlas (`done: 63 created, 10 existing, 0 skipped`; a dry run after confirms
73 existing and 0 planned), and `vercel-build:mongodb` now runs
`npm run mongo:indexes` after the build so new query shapes keep their indexes
in sync at deploy. The pool fix takes effect with the next deployment of this
branch. If the dashboard still feels slow, the next target is reducing its
roughly 60 queries per load, for example the 32 counts in `loadDashboardStats`.
