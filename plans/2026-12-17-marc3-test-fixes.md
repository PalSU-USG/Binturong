# marc3 test fixes — checkpoint

Goal: make `test:int` green at the `private/marc3` tip (`085a2b3`) after a
full run showed 815 passed / 35 failed / 9 skipped on this Linux machine.

- Branch/worktree: `aceday/marc3-test-fixes` in `.worktrees/marc3-test-fixes`,
  based on `refs/remotes/private/marc3` (`085a2b3`). Main checkout untouched.
- Commits: `43cd1a6` test(design) collector counts inline `<style>` definitions;
  `a8f3ce8` fix(home) cached header read honors the passed payload.
- Baseline failures by cause: private-storage stack absent (25 tests + 2 suites),
  Supabase `anon`/`authenticated` roles absent in vanilla PG (7), PG timezone
  inherited `Asia/Manila` (1, passes with `timezone=UTC`), design-tokens
  collector false positive (1), home-data spy seam bypass (1, full-run only).

## Verified (this machine, throwaway local stack in /tmp, not committed)

- Embedded PG 17.12 on 55322 (`timezone=UTC`), roles `anon`/`authenticated`/
  `service_role`/`authenticator` created, Payload migrations applied to a
  fresh `binturong_test`.
- Storage boundary substituted by a local fake implementing the client
  contract in `src/storage/officialStorage.ts` (bucket metadata, sign
  endpoint, object CRUD, TUS subset). This verifies app behavior against the
  contract, not the real Supabase Storage service.
- Full `npm run test:int`: **83 files / 859 tests passed**.
- Targeted: design-tokens, home-data, navigation-shell, public-boundaries,
  domain-references, official-publication, document-delivery,
  document-manifest, document-uploads, domain-migrations, domain-schema,
  formal-record-schema, data-api-lockdown, document-storage-live — all pass.
- `tsc --noEmit` and `tsc -p tsconfig.build.json --noEmit` exit 0; ESLint on
  touched files exit 0; node script tests 10/10.

## Not verified / next action

- Rerun on the owner's Windows Supabase + Storage stack (real services) —
  the fake storage substitute is not evidence about Supabase itself.
- `test:e2e` and `test:mongodb` not run.
- Next: independent review of `085a2b3..aceday/marc3-test-fixes`, then
  integration/push to `private/marc3` only when authorized. Not pushed.

## Mongo first-admin follow-up (same day, marc3 only)

- `2d65266` fix(accounts): `create:first-account` now selects its target by
  database mode — MongoDB URL via `resolveMongoConfig` (local explicit,
  local default, or Atlas SRV) with the actual Mongo host/database in the
  confirmation prompt; Postgres behavior unchanged. Transient catalog
  errors on first writes retry with a fresh transaction (3 attempts).
- Verified: `first-account-target` unit tests (both modes, rejection cases);
  `account-bootstrap` + `db-mode-resolution` regressions; new
  `tests/mongo/first-admin.mongo.spec.ts` (dry-run rollback, create + login,
  second attempt refused) plus boot spec; end-to-end CLI on a fresh local
  replica set DB (correct Mongo target printed, one internal retry, account
  verified in DB); both tsc gates and ESLint on touched files.
- `origin/dev` untouched throughout (still `b6cf007`); all work landed on
  local `marc3` only. Nothing pushed to any remote.
- Remaining: real-stack rerun (Windows Supabase + Storage, and an Atlas
  first-admin run if Mongo production is chosen), independent review, then
  integration/push only when authorized.

## Mongo URL unification (same day, marc3 only)

- `8ee3173` fix(db): `MONGODB_URL` and `MONGO_URI` removed everywhere
  (`.env.example`, `src/db/mode.ts` resolution/auto-select, mongo-indexes
  CLI, test setup/specs, log/error text). MongoDB now resolves from
  `MONGODB_URI` (Atlas) or a `mongodb://` `DATABASE_URL`; local scope
  ignores a Postgres `DATABASE_URL` and keeps the replica-set default.
- Verified: db-mode-resolution, dev-mode-selection, first-account-target
  int specs; full Mongo suite 6 files / 20 tests; both tsc gates; ESLint
  0 errors on touched files. Remaining `MONGODB_URL`/`MONGO_URI` mentions
  are the negative-alias test and env-cleanup deletes in the Mongo setup.
- Env audit decisions applied locally (gitignored `.env`, not committed):
  `NEONDB_URL` renamed to `DATABASE_URL`, `MONGODB_URI` line removed from
  `.env`, secrets/duplicates kept per owner decisions, `.env.bak` files,
  `.env.cloud` and `.env.example` otherwise untouched.
