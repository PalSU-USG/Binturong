<p align="center">
  <a href="https://binturong-xi.vercel.app">
    <img src="docs/assets/binturong-readme.jpg" alt="Binturong: Palawan State University, University Student Government" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://binturong-xi.vercel.app"><strong>Open live portal</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="#run-locally">Run locally</a>
  &nbsp;&middot;&nbsp;
  <a href="#how-it-works">How it works</a>
  &nbsp;&middot;&nbsp;
  <a href="#contributing">Contributing</a>
  &nbsp;&middot;&nbsp;
  <a href="#documentation">Docs</a>
</p>

---

**Binturong** is the public portal, records archive, and staff publishing workspace for the University Student Government of Palawan State University. Named after Palawan's endemic bearcat, one Next.js and Payload CMS codebase serves both the student-facing site and the internal editorial desk.

<table>
  <tr>
    <th width="50%" align="left">For PalSU students</th>
    <th width="50%" align="left">For USG staff</th>
  </tr>
  <tr>
    <td valign="top">
      <ul>
        <li><strong>Updates and activities</strong> from campus leadership</li>
        <li><strong>Student services</strong> directory and reference pages</li>
        <li><strong>Archives and transparency</strong>: issuances, resolutions, financial and accomplishment reports</li>
        <li><strong>Government directory</strong> covering offices, constitutional commissions, participating CSGs, and people</li>
        <li><strong>Portal search</strong> across published content</li>
        <li><strong>Signed PDFs</strong> served through the portal from private storage</li>
      </ul>
    </td>
    <td valign="top">
      <ul>
        <li><strong>Four server-enforced roles</strong>: <code>editor</code>, <code>publisher</code>, <code>admin</code>, and <code>super_admin</code></li>
        <li><strong>Draft separation</strong>: editors save drafts; publishers and above publish, withdraw, restore, and schedule</li>
        <li><strong>Record protection</strong>: published pages and posts cannot be hard-deleted</li>
        <li><strong>Strict public boundary</strong>: anonymous requests read published content only; preview requires an active staff session</li>
        <li><strong>Google sign-in</strong> backed by Supabase Auth</li>
      </ul>
    </td>
  </tr>
</table>

> All publishing and role boundaries live on the server, not in UI toggles. Read [binturong-open-usg/AGENTS.md](binturong-open-usg/AGENTS.md) for the exact invariants, and [plans/product-alignment.md](plans/product-alignment.md) for current scope and open work.

## Live portal

[![Live Binturong public portal at binturong-xi.vercel.app](docs/assets/portal-preview.jpg)](https://binturong-xi.vercel.app)

*Production homepage at [binturong-xi.vercel.app](https://binturong-xi.vercel.app).*

| Environment | Branch | Access |
| --- | --- | --- |
| [Production](https://binturong-xi.vercel.app) | `main` | Public portal and staff sign-in |
| [Preview](https://binturong-preview.vercel.app) | `dev` | Vercel sign-in required |

Operational procedures and recovery notes live in [docs/production-runbook.md](docs/production-runbook.md).

## How it works

```mermaid
%%{init: {'theme': 'base', 'themeVariables': { 'primaryColor': '#F6931E', 'primaryTextColor': '#1A0E04', 'primaryBorderColor': '#70430C', 'lineColor': '#70430C', 'secondaryColor': '#FFC61A', 'tertiaryColor': '#FFF3DC', 'edgeLabelBackground': '#FFF8EC', 'fontFamily': 'Montserrat, system-ui, sans-serif' }}}%%
flowchart LR
    Staff["USG Staff (Supabase Google Auth)"] --> Admin["Payload Admin (/admin)"]
    Admin --> Guard["Role & Publication Guards"]
    Guard --> DB[("PostgreSQL (Payload Migrations)")]
    Guard --> Bucket[("Private PDF Storage")]

    DB --> Public["Public Portal (Next.js App Router)"]
    Bucket -->|"Signed URL via portal"| Public

    Public --> Views["Updates · Services · Government · Transparency · Archives · Search"]

    style Staff fill:#70430C,color:#FFF8EC,stroke:#3C1E05
    style Admin fill:#F6931E,color:#1A0E04,stroke:#70430C
    style Guard fill:#FFC61A,color:#1A0E04,stroke:#70430C
    style DB fill:#FFF3DC,color:#1A0E04,stroke:#70430C
    style Bucket fill:#FFF3DC,color:#1A0E04,stroke:#70430C
    style Public fill:#70430C,color:#FFF8EC,stroke:#3C1E05
    style Views fill:#F6931E,color:#1A0E04,stroke:#70430C
```

## Stack

Versions below match `binturong-open-usg/package.json` (with locked resolution noted where a range is declared).

| Layer | Version |
| --- | --- |
| Payload CMS (`payload`, `@payloadcms/*`) | `3.90.2` |
| Next.js | `16.3.3` |
| React | `19.2.6` |
| TypeScript | `5.7.3` |
| Tailwind CSS | `^4.1.18` (`4.3.3` locked) |
| Database | PostgreSQL via `@payloadcms/db-postgres` (local Supabase runs `17.6`) |
| Testing | Vitest `4.0.18` (integration), Playwright `1.58.2` (browser) |
| Runtime | Node.js `22.x` |

<details>
<summary><strong>Repository layout</strong></summary>

```text
AGENTS.md                  Workspace engineering rules
docs/                      Design guide, engineering workflow, local setup, runbook
plans/                     Task checkpoints and product alignment record
binturong-open-usg/        Next.js + Payload CMS application
  src/payload.config.ts    Collections, globals, plugins, database adapter
  src/collections/         Content schemas
  src/access/              Role and publication access policies
  src/migrations/          Payload PostgreSQL migration history
  src/app/(frontend)/      Public pages and preview routes
  src/app/(payload)/       Admin UI and REST/GraphQL routes
  scripts/                 Super-admin bootstrap and document manifest checks
  tests/                   Integration (int), browser (e2e), production-cache suites
  supabase/                Local Supabase configuration
```

</details>

## Run locally

Run application commands from `binturong-open-usg/` in PowerShell. You need Node.js `22.x`, npm, Docker Desktop, and the Supabase CLI. Fallback ports and hosted-database notes are in [docs/local-development.md](docs/local-development.md).

```powershell
# 1. Install dependencies (tracked lockfile is package-lock.json)
cd binturong-open-usg
npm install

# 2. Start local Supabase (PostgreSQL on port 55322)
#    Do not paste `supabase status` output anywhere; it prints local credentials.
supabase start
supabase status
```

3. Create `.env` and `.env.test` (both git-ignored, with distinct secrets in each):

   | File | Purpose |
   | --- | --- |
   | `.env` | Development. Copy `.env.example`, then set the local DB password and three secrets. |
   | `.env.test` | Disposable `binturong_test` database with its own `DATABASE_URL`, `PAYLOAD_SECRET`, `PREVIEW_SECRET`, and `CRON_SECRET`. |
   | `.env.cloud` | Reference copy of the original hosted environment if present. Never use it for local development. |

```powershell
# 4. Apply migrations (automatic schema push is disabled: push: false) and start dev
npm run payload -- migrate
npm run dev
```

The local server starts at `http://localhost:3000`.

<details>
<summary><strong>Promote a local super_admin account</strong></summary>

Public first-user registration is disabled. Run a dry run first, then pass `--apply`. The script only permits local `binturong_domain` or `binturong_test` databases on ports `55322`, `45322`, or `45323`.

```powershell
npm run bootstrap:super-admin -- --user-id <id>
npm run bootstrap:super-admin -- --user-id <id> --apply
```

</details>

<details>
<summary><strong>Test database setup and safety guards</strong></summary>

- Test runners load `.env.test` and refuse any target other than local `binturong_test` on port `55322`, `45322`, or `45323`. Hosted URLs, the dev database, and shell `DATABASE_URL` overrides are rejected.
- Unset `DATABASE_URL` in your shell before running first-time test DB commands, because an exported variable overrides `--env-file` and direct Payload CLI calls bypass the test-runner guard.

```powershell
docker exec supabase_db_binturong-open-usg psql -U postgres -d postgres -c "CREATE DATABASE binturong_test;"
node --env-file=.env.test --no-deprecation node_modules/payload/bin.js migrate
npm exec -- playwright install chromium
```

- Playwright launches its own server on port `3003` with server reuse disabled.
- Browser tests create and delete synthetic users; run database-writing suites one at a time.

</details>

<details>
<summary><strong>Scripts and known traps</strong></summary>

Run from `binturong-open-usg/`:

| Task | Command |
| --- | --- |
| Lint | `npm run lint` |
| Type check | `npm exec -- tsc --noEmit` |
| Integration tests | `npm run test:int` |
| Browser tests | `npm run test:e2e` |
| Integration, then browser | `npm test` |
| Production build | `npm run build` |
| Regenerate Payload types | `npm run generate:types` |
| Regenerate admin import map | `npm run generate:importmap` |
| Payload CLI (migrations) | `npm run payload -- <command>` |
| Document manifest check | `npm run documents:manifest` |
| Super-admin bootstrap | `npm run bootstrap:super-admin` |

Known traps:

- `npm run dev:prod`, `ii`, and `reinstall` assume pnpm (and `rm`). This repo uses npm; avoid those scripts.
- `docker-compose.yml` and `Dockerfile` are inherited from the Payload template (MongoDB + yarn) and do not match this PostgreSQL + npm setup.
- Full `npm run lint` reports pre-existing errors in Header, Card, and Theme files. Lint changed files directly and record the full lint output separately.
- Regenerate types after schema edits (`npm run generate:types`) and regenerate the import map after admin component changes (`npm run generate:importmap`).
- Never edit applied migrations; create a new migration with `npm run payload -- migrate:create <name>`.

</details>

## Contributing

Binding rules live in [AGENTS.md](AGENTS.md) and [docs/engineering-workflow.md](docs/engineering-workflow.md):

1. Work on a task branch inside its own worktree; never commit directly to `main`.
2. Write a failing regression test before fixing behavior, covering denied access, invalid input, duplicate writes, and retries where relevant.
3. Use `type(scope): summary` commits (`fix(access): enforce permissions on user-scoped reads`) and stage explicit paths instead of `git add .`.
4. Run an independent review before integration, merge in a separate integration worktree, and push only reviewed branches with a normal fast-forward push.
5. Keep `.env*` files, secrets, private uploads, and production exports out of Git. Read [docs/design.md](docs/design.md) before UI work.

## Documentation

- [AGENTS.md](AGENTS.md): workspace engineering rules
- [binturong-open-usg/AGENTS.md](binturong-open-usg/AGENTS.md): app architecture, roles, and invariants
- [docs/design.md](docs/design.md) and [docs/design-architecture-findings.md](docs/design-architecture-findings.md): design guide and recorded decisions
- [docs/engineering-workflow.md](docs/engineering-workflow.md): commits, task isolation, review, and push rules
- [docs/local-development.md](docs/local-development.md): local Supabase, test databases, migrations, and storage
- [docs/production-runbook.md](docs/production-runbook.md): production setup, checks, and recovery
- [plans/product-alignment.md](plans/product-alignment.md): product scope and current checkpoint
