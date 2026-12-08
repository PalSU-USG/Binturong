# Header navigation defaults checkpoint

**Goal:** Seed the top menu on a fresh production database and keep a config default.

**Status:** done locally. no-git/no-`gh`; no hosted migration; no deploy.

## Decisions

- Seed only when `header_nav_items` is empty. Admin edits are never overwritten.
- Always seed Home, Latest Updates, Government, Transparency, Archives.
- Add Student Services and Contact only when a Page with slug `services` or `contact` exists, so no dead links.
- Keep both a config default and an idempotent migration.

## Change

- `src/Header/defaults.ts`: `defaultNavItems` for the five real routes.
- `src/Header/config.ts`: `navItems.defaultValue = defaultNavItems`.
- `src/migrations/20261208_093000_seed_header_navigation.ts`: idempotent seed, conditional Services and Contact, down deletes only `seed-*` rows.
- Migration registered in `src/migrations/index.ts`.

## Applied result

- The local header now has Home, Latest Updates, Government, Transparency, Archives.
- Contact and Services were not seeded: no Page with those slugs exists. The existing page is `high-student-services`, not `services`.
- `/api/globals/header` returns those five items in order.
- `payload_migrations` has 23 rows.

## Environment finding

`npm run payload -- migrate` is currently blocked by a dependency mismatch: `@payloadcms/email-nodemailer@3.94.2` is installed while the rest of Payload is `3.90.2`. No install was run. I applied the migration SQL directly in one transaction and recorded the migration row manually. The migration file is present for future environments.

## Limits

- No git comparison.
- The dependency mismatch must be resolved before the Payload CLI can run again.

## Dev integration

The merged migration is registered and preserves authored navigation. It
reuses the existing Header ID, adds optional links only for published
pages, and leaves editable menu content in place on rollback. A disposable
Postgres check covered a fresh header, repeat execution, an existing
non-default Header ID, an authored menu, and draft versus published targets.
