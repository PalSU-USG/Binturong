# Document-upload action buttons: add spacing

**Date:** 2026-12-03
**Status:** Implemented (CSS only); not committed. e2e not run (see Verification).
**Scope:** single scoped admin styling fix on `/admin/collections/documents`.

## Problem

In the **Upload official PDF** drawer (`src/components/DocumentUpload/index.tsx`, Payload admin
`beforeListTable` on the `documents` collection), the action row
`<div className="document-upload__actions">` contained the buttons **Upload and verify PDF** and
**Close** (plus `Pause upload` / `Resume upload`, `Refresh document list`, and the verified-download
link) with **no spacing**. `.document-upload__actions` had no rule anywhere in `src/`, so buttons
rendered flush against each other. (A superpowers SDD note mentioned adding this class, but no CSS
rule exists in this tree.)

This is a **label/spacing issue only**. The buttons `Upload and verify PDF` and `Close` are the
*documents upload* buttons — distinct from feature #11, `posts.publishedAt` ("Date shown to readers"
crop/time), which is a separate in-progress item. The handout numbers both as "11"; they are not the
same change.

## Change

Appended to `src/app/(payload)/custom.scss` (Payload admin global stylesheet; no TSX edit):

```scss
.document-upload__actions {
  display: flex;
  flex-wrap: wrap;   // stack on narrow drawers; keep targets reachable, no overflow
  align-items: center;
  gap: 0.75rem;      // restrained spacing scale
  margin-top: 1rem;
}
```

Markup already wraps actions in `.document-upload__actions`, so no component change is needed.

## Why this shape

- **No schema / type / routing changes.** No `npm run generate:types`, `generate:importmap`, or
  Payload migration; no regenerated artifacts.
- **Reuse existing tokens/patterns.** Keep Payload's own layout; restrained spacing; works in
  light and dark; touch targets stay reachable on narrow screens (see `docs/design.md` →
  Responsive behavior, Spacing and surfaces; accessible target sizing).
- **Scoped selector.** Only affects this drawer's action row; doesn't restyle `DocumentUpload`
  buttons globally or interact with the separate `.document-published-at` (posts) styling.

## Verification

Actually ran (from `binturong-open-usg/`):

- `npm run lint` → **4 errors + 32 warnings, all pre-existing** (`Cannot access refs during render`,
  `setState` synchronously in effect, etc. in `src/providers/Theme` and others); **nothing flagged
  in `custom.scss`**; not introduced by this change.
- SCSS compile check: `node_modules/.bin/sass --no-source-map "src/app/(payload)/custom.scss" …`
  → compiles; emitted `.document-upload__actions { display:flex; flex-wrap:wrap; align-items:center;
  gap:0.75rem; margin-top:1rem; }`.

Not run / not added:

- **No regression test added.** Single visual CSS rule, scoped change; no existing test asserts
  button spacing (`tests/e2e/documents.e2e.spec.ts` checks `Upload and verify PDF` visibility,
  not gap). A Playwright computed-`gap`/not-adjacent assertion would be the follow-up.
- **e2e not run.** `npm run test:e2e -- tests/e2e/documents.e2e.spec.ts` blocked: another
  `next dev` already running in `binturong-open-usg` (PID 743520, `:3000`); Playwright starts its
  own server on `:3003` with reuse disabled. Test DB on `127.0.0.1:55322` is up. Server left
  untouched.
- **No commit.** Not requested; unresolved item-99 co-author conflict + repo commit rules
  (`docs/engineering-workflow.md`: conventional message, explicit staging, no AI/co-author trailer
  for agents).

## Commit guidance (when authorized)

Single coherent unit → `fix(admin): add gap between document upload actions`, stage explicitly
`binturong-open-usg/src/app/(payload)/custom.scss`, no generated artifacts, no unrelated user
changes (`plans/…`, `bintu.sql`, `reso/`, `docs/…`, untracked tests, `tsconfig.tsbuildinfo`).

## References

- `binturong-open-usg/src/components/DocumentUpload/index.tsx` (`.document-upload__actions`, buttons)
- `binturong-open-usg/src/app/(payload)/custom.scss`
- `binturong-open-usg/src/collections/Documents.ts` (`documents`, `@/components/DocumentUpload`)
- `docs/design.md`, `docs/engineering-workflow.md`, `binturong-open-usg/AGENTS.md`
- `plans/(2026-12-01)_handout.MD` (duplicate "11"; separate documents item)
