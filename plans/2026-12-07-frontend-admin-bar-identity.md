# Frontend admin bar identity checkpoint

**Goal:** While signed in, the frontend admin bar outside `/admin` should identify the user as **"Welcome, {name} ({email})"** from the `Users` collection, not just the email.

**Status:** implemented and focused-verified. no-git/no-`gh`; no schema; no migration; no commit.

## What happened

- The existing `@payloadcms/admin-bar` `PayloadAdminBar` renders only `user.email` in its user link.
- `src/components/AdminBar/index.tsx` now keeps the user returned by `onAuthChange`, reads the optional `name` from the same `/api/users/me` document at runtime, and renders a welcome link to `/admin/collections/users/{id}`.
- The email-only default user link is hidden with `userProps={{ style: { display: 'none' } }}` to avoid duplicate identity.
- The admin bar root was made flexible (`flex: 1 1 auto`, `width: auto`, `minWidth: 0`) so the welcome text and the remaining bar controls share one row.
- `src/components/AdminBar/index.tsx` reuses `getClientSideURL()` for the profile link.
- `tests/int/admin-bar.int.spec.ts` (jsdom) mocks `PayloadAdminBar` and the `/me` user shape.

## Decisions

- **Q1:** wording is `Welcome, {name} ({email})`; when `name` is blank, `Welcome, {email}`.
- **Q2:** hide the email-only default user link; the welcome text is the user link.
- No new colors, icons, or assets. Existing black bar and white text are unchanged.
- The user link opens the admin user record in a new tab, matching the previous link behavior.

## Verification

- `npx tsc --noEmit`: pass.
- `npx eslint src/components/AdminBar/index.tsx tests/int/admin-bar.int.spec.ts`: pass.
- `npx vitest run tests/int/admin-bar.int.spec.ts tests/int/search-page.int.spec.ts`: **19 passed**.
- TDD evidence: the new test failed against the prior behavior with `Unable to find an element with the text: Welcome, Juan Dela Cruz (juan@example.com)`, then passed after the change.
- Logged-out browser check on `/`, `/search?q=first`, and `/advanced-search`: admin bar hidden, 0 page errors.
- Logged-in browser click-through was **not** run because no credentials were used. The component test covers the welcome rendering, profile `href`, and hidden default link.

## Limits

- The `PayloadMeUser` type only declares `id` and `email`; the code reads `name` from the runtime `/me` document with a guarded cast. If a future auth strategy stops returning `name`, the UI falls back to the email.
- Full repo checks remain not green for unrelated reasons recorded in `.superpowers/sdd/2026-12-07-advanced-search/progress.md`. This note does not claim a full green suite or a full `@antislop` Delivery Gate.

## Next action

User runs `git add`/`git commit` when ready. Optionally verify the signed-in bar in a real browser session.
