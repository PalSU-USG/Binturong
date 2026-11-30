# Handoff to Marc, 1 Dec 2026

Hi Marc. This is where Binturong stands, what's left before launch, and the few rules that
keep us from breaking things. Read it top to bottom once, then use the "What's left" list as
your to-do list.

## The goal

Launch the site for the 2nd semester. We call it done when **a staff member, with no one
helping, posts one real resolution and one real memo on the production site.** Anything that
doesn't move us toward that can wait.

## Where things are right now

- **GitHub `dev` (`a6931b5`)** is what runs on the test site:
  `https://binturong-preview.vercel.app` (you need to be logged in to Vercel to see it).
  Records, the resolution and memo pages, roles, private PDF storage, search, menus and
  Google sign-in for staff are all on it.
- **Branch `Hawksprey420/issuance-flow` (`b31d378`)** makes posting easier: you upload the
  signed PDF right inside the "Add an issuance" form, and the form opens as a centered pop-up.
  It's built and its tests passed on 23 Nov, but it is **not merged into `dev` yet**. It merges
  without conflicts. Waiting on the owner's OK.
- **Production doesn't exist yet.** Vercel builds production from `main`, and `main` only has
  a README. USG already has a production Supabase project with its own credentials; the owner
  has them. Every `.env` file in the repo setup points at the **dev** Supabase project
  (`ntzwpcnsjpijfhrgvvin`), so don't mix the two up.
- **Your branch `origin/marc`** merges into `dev` with no conflicts, but see "About your
  branch" below before it goes in.

## What's left, in order

1. **Merge the issuance flow** into `dev` once the owner says OK. Then rerun its browser
   tests (`documents`, `issuance-dialog`, `admin-usability`, `domain`,
   `domain-transitions`). Still untested: the citation line when an academic year is set.
2. **Check the test site** with a real staff account:
   - sign in with the campus Google button at `/admin/login`;
   - upload a PDF, download it from the public page, and make sure a draft's PDF can't be
     downloaded. The checklist is Step 9 of [the production runbook](../docs/production-runbook.md).
3. **Dry run:** one staff editor posts a resolution and a memo on the test site by
   themselves. Watch where they get stuck and fix that, nothing else.
4. **Set up production** by following [the runbook](../docs/production-runbook.md) Steps 1–8.
   Briefly: put the production credentials into Vercel's Production settings, get the app onto
   `main` (this is the actual deploy, and it runs all the database migrations on production),
   then create the first admin with `npm run create:first-account`.
5. **Copy the starter content** (menu, pages, sample posts and their images) to the hosted
   database. The owner said yes for the dev database only. Nobody has picked how to do it yet,
   so suggest a way to the owner first.

Steps 4 and 5 need the owner's OK at each step. See the rules below.

## About your branch

Keep: the branded "create first user" page and the theme switch fix. Three things need to
change before it can merge:

1. **On an empty database, anyone on the internet can make themselves super admin.** In
   `protectAccounts.ts`, if no one is logged in and there are no users, the new account
   becomes an active `super_admin`. That works through both `/admin/create-first-user` and
   `POST /api/users`. On a fresh production database, whoever gets there first owns the site.
   We made first-admin setup local-only on purpose (`npm run create:first-account` and
   `assertLocalAccountDatabase`). Either drop the web version or only allow it when
   `assertLocalAccountDatabase` passes.
2. **New accounts default to `super_admin`** (`role` `defaultValue` in `Users/index.ts`). If an
   admin adds a staff account and forgets to pick a role, that person gets full control. Put
   it back to `editor`.
3. **Two lockfiles.** `pnpm-lock.yaml` now sits next to `package-lock.json`. Vercel picks the
   installer from the lockfile, so production could install different versions than we
   tested. Let's pick one (npm or pnpm) together and delete the other.

Also give the empty migration `20261130_035258` a name that says what it's for (it only
carries the schema snapshot).

## Rules that keep us safe

- **Ask the owner first** before you push to `dev` or `main`, deploy, run migrations on a
  hosted database, delete any data, or change login or permissions. Normal coding, local
  commits and your own branches don't need asking.
- **Never commit `.env` files or keys.** Credentials go in Vercel settings or a password
  manager.
- **Tests only touch the test databases** on ports 45321–45323. Never point tests at
  `binturong_domain`; that's the local copy with real content. Setup is in
  [local development](../docs/local-development.md).
- **One change per branch.** Branch off `dev`, keep it small, and get someone else to look at
  it before it's merged. Commit messages look like `fix(admin): keep the role default as editor`
  (details in [the workflow guide](../docs/engineering-workflow.md#commits)).
- **Fix where the problem comes from.** If you fix a bug, add a test that fails without your fix.
- **Say what you actually checked.** "Tests pass" means you ran them and saw them pass. If you
  didn't check something, write that down.

## Handy commands (run inside `binturong-open-usg/`)

- `npm run dev`: run the site locally
- `npm run test:int`: integration tests (uses `.env.test`)
- `npm run test:e2e`: browser tests. On a slow laptop, run them a few files at a time.
- `npx tsc --noEmit` and `npm run lint`: type and lint checks. Lint already has 5 old errors
  in Header, Card and Theme; just don't add new ones.

## Where to read more

- [Current checkpoint](product-alignment.md#current-checkpoint): the latest detailed status
- [Phase 3 launch plan](../docs/superpowers/plans/2026-11-21-phase3-launch-path.md)
- [Production runbook](../docs/production-runbook.md)
- [Design guide](../docs/design.md): read it before touching any screen

When you finish something, update this file in place: what you did, what you checked, and
the next step. Don't just add more text to the bottom.
