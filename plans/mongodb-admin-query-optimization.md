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
  build-gate typing.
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

## Verification (2026-12-11, this checkout)

- `npm run test:mongodb` — 15 passed (rerun; first run one transient
  `IX lock` failure in boot spec, passed alone and on the full rerun).
- Focused int: memo 5 + populate-authors 2 + dev-mode-selection 6 = 13 passed.
- `tsc -p tsconfig.build.json --noEmit` clean (after `fa19875`).
- ESLint + Prettier clean on touched files.

## Next action

Owner: dry-run the provisioner against Atlas
(`MONGODB_URI=... node scripts/mongo-indexes.mjs --dry-run` from
`binturong-open-usg/`), clean any reported duplicate slugs, then run
without `--dry-run`. Push marc3 only when the owner says so (local branch
is ahead of `origin/marc3` and not pushed by this task).
