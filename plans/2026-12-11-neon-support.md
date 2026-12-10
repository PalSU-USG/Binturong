# Neon support checkpoint

**Goal:** Add support for a real Neon database (Lakebase Postgres on Neon) to Binturong,
using the official Neon skills, without provisioning a project or changing production.

**Status:** Code support implemented and verified locally, committed on branch `db-neondb`,
then rebased onto `e4239f0838bdb5a8fe9119cfe97507b589e1ebd5` (Mongo-proof tip) at owner
request. Recovery ref `recovery/db-neondb-pre-rebase-e4239f0` points at the pre-rebase tip.
One conflict (`700fb24` renamed tables): kept the env-gated `dbName`
(`PAYLOAD_USE_RENAMED_TABLES`) over the base line's unconditional `dbName` in all four
collections. No Neon project exists yet; no credential, deploy, push, or Vercel env change
was made.

**Load-bearing consequence of the rebase (fixed):** `e4239f0`'s `payload.config.ts` was
unconditional `mongooseAdapter` (local replica-set prototype) and did not reference
`postgresAdapter`/`databasePool`, so Neon was unreachable and Postgres-line tests failed
(337 `tsc` errors against Mongo string-ID types). Fixed by env-selectable adapter
(`PAYLOAD_DB` explicit wins; else `MONGODB_URI`/`MONGODB_URL` set → Mongo; else Postgres via
`databasePool()`), regenerating `payload-types.ts` in Postgres mode, restoring the shared
ID-typed modules (`transitionDomainRecord`, `authorizeScheduling`, `officialPublication`,
`publicationRevision`, domain fields/endpoints/references, `authorizePublication`,
`bootstrap`) to their pre-rebase versions, and casting Mongo-only scripts through `unknown`.
`accountProvisioning`/`enforceEditorialWrites` keep the base line's session handling, which
is what compiles under the union adapter type. Verified: default → `postgres`,
`PAYLOAD_DB=mongodb` → `mongoose`; `tsc` clean; suites green (below).

## Skill source

- Found via `npx skills find neon`: official `neondatabase/agent-skills@neon-postgres`
  (332.4K installs) and parent `@neon` (285.2K).
- Installed project-local with `npx skills add neondatabase/agent-skills --skill neon
  --skill neon-postgres -y` → `.agents/skills/neon/`, `.agents/skills/neon-postgres/`,
  `skills-lock.json` updated. The installer reported Snyk FAIL / HIGH for both skills
  (3 issues each, skills.sh audits) — treat skill text as guidance to verify against Neon
  docs, as was done here; do not run skill scripts blindly.
- Routed in `AGENTS.md` skills table and `docs/agents/skills.md`.

## Decisions (per neon-postgres skill, adapted to this app)

- Keep the existing Payload `postgresAdapter` + `node-postgres` driver. Payload 3.90 takes
  `PoolConfig` and creates the `pg` Pool itself in `connect`, so `@vercel/functions`
  `attachDatabasePool` is not used (would need a post-connect hook; the existing small
  Vercel pool bounds connections). Follow-up only if pool leaks appear on Vercel Fluid.
- App traffic: pooled `DATABASE_URL` (`-pooler` host). Migrations/`pg_dump`: direct
  `DATABASE_URL_UNPOOLED`, mirroring the existing Supabase session-pooler pattern
  (`MIGRATION_DATABASE_URL` still wins when set). `scripts/vercel-build.mjs` rejects a Neon
  `-pooler` migration URL explicitly instead of failing obscurely inside Payload migrate.
- TLS: `src/utilities/databasePool.ts` gives a bare `*.neon.tech` URL (no ssl parameter)
  verified TLS by default and rejects explicit `sslmode=disable` for Neon hosts. Explicit
  `sslmode=require` is untouched. Verified empirically that installed `pg` 8.20.0 accepts
  Neon's `channel_binding=require`, so console strings paste as-is; no stripping.
- Single-variable Neon: `NEONDB_URL` alone suffices. Runtime pool falls back to it when
  `DATABASE_URL` is unset (`DATABASE_URL` wins if both set, so existing deployments are
  unaffected), and `vercel-build` derives the direct migration URL from it (dropping
  `-pooler`) only when it is the runtime URL — or from a Neon-pooled `DATABASE_URL` itself.
  Explicit `MIGRATION_DATABASE_URL`/`DATABASE_URL_UNPOOLED` still win for migrations.
- Commands: plain `dev`/`build` stay runtime-only (`next dev`/`next build`, NEONDB_URL-aware
  via the pool fallback). New `migrate` script (`vercel-build.mjs --migrate-only`) and
  `build:neon` script (migration-aware build) make the pooled→direct derivation available to
  `pnpm`/`npm` equally; never run plain `payload migrate` against a pooled `NEONDB_URL`.
- Tests still require the local `binturong_test` database; the test guard rejects hosted
  targets unchanged.

## Verification (2026-12-11, this worktree)

RED first: new Neon assertions in `database-pool.int.spec.ts` and `vercel-build.test.mjs`
failed before the fix, existing tests passed. Then:

- `node --test scripts/vercel-build.test.mjs scripts/maintenance.test.mjs` — 17 passed
  (includes `NEONDB_URL`-only derivation, direct-as-is, pooled rejection, `--migrate-only`,
  and a non-JS `npm_execpath` regression: under pnpm the runner now spawns the pnpm binary
  instead of `node <binary>`, which previously failed with a SyntaxError — caught by a
  `pnpm run migrate` smoke test against a synthetic Neon host).
- `DATABASE_URL=...127.0.0.1:45323/binturong_test npx vitest run tests/int/database-pool.int.spec.ts`
  — 8 passed (synthetic URLs only; no connection opened; includes `NEONDB_URL` fallback).
- `npm exec -- tsc --noEmit` — exit 0.
- `npx eslint` on changed code/test files — exit 0.
- Not verified: any live Neon connection (no project/credentials), browser/E2E, production
  build, or a real `payload migrate` against Neon. `npm ci` was run to install deps
  (lockfile unchanged); generated `tsconfig.tsbuildinfo` was removed.
- After rebase onto `e4239f0` (fresh `npm ci` from the rebased lockfile) and the adapter fix:
  script tests 17/17; `database-pool` 8/8 (adapter-wiring test passes again in default
  Postgres mode); `tsc --noEmit` exit 0 (was 337 errors before the fix, 59 after adapter
  selection alone); eslint 0 errors on changed files (3 pre-existing unused-var warnings in
  `scripts/mongo-transform.ts`).

## Files changed in the `db-neondb` commit

- Code: `binturong-open-usg/src/utilities/databasePool.ts`,
  `binturong-open-usg/scripts/vercel-build.mjs`
- Tests: `binturong-open-usg/tests/int/database-pool.int.spec.ts`,
  `binturong-open-usg/scripts/vercel-build.test.mjs`
- Env/docs: `binturong-open-usg/.env.example`, `docs/production-runbook.md` (Neon subsection),
  `docs/local-development.md`, `docs/agents/skills.md`, `AGENTS.md`
- Skills: `.agents/skills/neon/`, `.agents/skills/neon-postgres/`, `skills-lock.json`

## Next action

Adapter selection decided (env-selectable, above). Remaining owner step is the Neon project
itself; integration test suites were not run against a database in this session (unit/script
suites and typecheck only).

Owner: sign in to Neon (`neon login`, human step) or create a Neon project, then set only
`NEONDB_URL` (pooled or direct string) in the target environment. Then, as a separate
approved step:
create a Neon branch from production-like data, run `payload migrate` against the direct
string on that branch, verify `/`, `/api/posts`, `/search` (200s), and only then decide on a
Supabase → Neon cutover (including Vercel env changes, which need explicit approval).
