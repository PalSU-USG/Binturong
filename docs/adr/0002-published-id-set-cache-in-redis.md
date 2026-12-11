# 2. Search Published ID Set cached in Redis (Upstash REST)

## Status

Accepted, 2026-12-11. Ships dark: disabled unless both Upstash env vars are
set. Production enablement (account, single region, Vercel env) is a separate
deploy step by the account owner.

## Context

Every search operation evaluated `publishedSearchAccess`, which loaded **all**
published ids for posts, issuances, and reports from Postgres (three unpaginated
finds) to build the access `IN` clauses — cost grows with the whole published
corpus, per request. The rest of the app already caches public reads with
Next.js tags/ISR; sessions and jobs stay in Postgres and are out of scope here.

Canonical term: **Published ID Set** — the per-collection published source ids
used as the search access gate. Redis is only its storage.

## Decision

- Cache one entry `{posts, issuances, reports}` (`search:published-id-set:v1`,
  TTL 60s) behind an interface (`src/search/publishedIdSetCache.ts`); production
  adapter is Upstash REST (`@upstash/redis`), HTTP-only per Vercel instance, no
  persistent connections. Free tier first (verified 2026-12-11: $0, 500K
  commands/mo; this feature needs ~1 GET/search, 1 SET/refill, 1 DEL/write).
  Single-region database, not global replication (Upstash lists global as not
  strongly consistent; a lagging purge would reopen the race below). Region
  matches the Vercel project region at deploy time.
- Env is all-or-none, server-only: neither pair set = disabled, exactly
  today's behaviour; partial = startup failure (the `mediaStorage`
  precedent). Pairs: `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`
  (direct Upstash), falling back to `KV_REST_API_URL` + `KV_REST_API_TOKEN`
  — the names the Vercel Marketplace integration sets (verified against
  Upstash's Vercel docs, 2026-12-11). Preferred provisioning is the Vercel
  Marketplace path (owner decision). A lone `REDIS_URL`/`KV_URL` is a
  third accepted form (owner's env exposed only `REDIS_URL`): `https://`
  counts as the REST url (token still required), `redis://`/`rediss://`
  uses a TCP adapter (`ioredis`, lazy per-instance socket, bounded
  retries). A complete REST pair always wins over the TCP form.
- Fail open: miss, Redis error/timeout (2s abort per command), or malformed
  value ⇒ compute the sets from Postgres as before; cached data is validated
  (`parsePublishedIdSet`) and a valid all-empty entry is not a miss.
- Invalidation is synchronous on normal paths: `afterChange`/`afterDelete`
  purges on posts, issuances, reports (new for issuances/reports; **not** gated
  on `disableRevalidate`, which seed/tests set), plus a purge **after commit**
  in `transitionDomainRecord` (both commit sites) and in the
  `scheduledPublication` handler. A pre-commit refill race is real here —
  hooks run before commit — so hook-only purging can leak a just-withdrawn id
  until the next purge; the post-commit purge closes it on the transactional
  lifecycle paths unless a reader's refill lands after that final purge, in
  which case the TTL bounds it (see residuals).
- Scope is only these sets. `matchingPostIds` (author-filtered), date-ordered
  search row loading, reindex verification, record lists, sessions, jobs, rate
  limiting, and the document-delivery semaphore are explicitly unchanged.

## Consequences / trade-offs

- Hard to reverse cheaply (new vendor/account), surprising later (an *access*
  gate cached outside Postgres), and a real trade-off — hence this ADR.
- Known residual windows, all bounded by the 60s TTL and accepted:
  (a) direct (non-scheduled) Posts writes purge only pre-commit (hook), so a
  search interleaved between hook and commit can refill pre-commit sets;
  (b) on any path, a search whose DB load reads pre-commit state but whose
  cache refill lands after the final purge leaves that stale set until TTL;
  (c) writes that bypass Payload hooks entirely (direct SQL, `payload.db.*`
  seed/fixtures, future migrations) cannot purge at all.
  Publisher bulk-update of Posts was probed: it fires `afterChange` per doc,
  so it purges synchronously (regression test).
- The `transitionDomainRecord` post-commit purge is wired symmetrically to the
  scheduled-publication site (exercised end-to-end, delete-counted) but was not
  exercised through a full official Issuance/Report transition in the
  implementing environment (sealed-storage test stack unavailable there);
  wiring was verified by inspection + typecheck.
- Rollback is unsetting the two env vars; no data migration is involved.
  Error-level logs only (no ids/credentials); no per-request cache logging.
