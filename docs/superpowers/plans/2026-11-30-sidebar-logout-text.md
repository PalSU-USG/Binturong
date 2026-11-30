# Sidebar Logout as Text Nav Item — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the icon-only sidebar logout link with a text-only "Log out" link styled like the other nav list items.

**Architecture:** Register a custom client component at Payload's `admin.components.logout.Button` extension point. It renders an `<a className="nav__link">` (the same class the other nav list items use) with the translated "Log out" label and href `/admin/logout`. Payload's global admin CSS already styles `nav__link`, so the logout matches the list items with zero new CSS.

**Tech Stack:** Next.js, React (client component), Payload 3.90.2, TypeScript.

**Spec:** [docs/plans/2026-11-30-sidebar-logout-text-design.md](../../docs/plans/2026-11-30-sidebar-logout-text-design.md)

## Global Constraints

- `'use client'` at the top of the logout component (it is rendered inside the client nav via `RenderServerComponent`).
- Use `useConfig` and `useTranslation` from `@payloadcms/ui` (both exported from `@payloadcms/ui`).
- Use `formatAdminURL` from `payload/shared` for the href.
- Reuse `className="nav__link"` verbatim; do not add new CSS.
- After registering the component, regenerate the import map (`npm run generate:importmap`); never hand-edit `src/app/(payload)/admin/importMap.js`.

## Review Focus

- **Label text:** the link must show the translated "Log out" text (not the icon, not raw key `authentication:logOut`). Pinned by Step 3 + Step 5 browser check.
- **Nav item parity:** the rendered link must carry `nav__link` so it inherits full-width flex, padding, and no-underline styling identical to Pages/Posts. Pinned by Step 5.
- **Href:** must point at `/admin/logout` so the existing logout route handles the sign-out. Pinned by Step 3 + Step 5.
- **Icon removal:** the `LogOutIcon` SVG must be gone. Pinned by Step 5.

---

### Task 1: Custom logout nav item

**Files:**
- Create: `src/admin/logout/index.tsx`
- Modify: `src/payload.config.ts` (add `logout: { Button: '@/admin/logout' }` under `admin.components`)
- Generated: `src/app/(payload)/admin/importMap.js` (via `npm run generate:importmap`, not hand-edited)

**Interfaces:**
- Consumes: Payload `useConfig` (`config.admin.routes.logout`, `config.routes.admin`), `useTranslation` (`t('authentication:logOut')`), `formatAdminURL`.
- Produces: default-exported `LogoutButton` client component registered at `@/admin/logout#default`.

- [ ] **Step 1: Write the failing browser check**

Add a focused assertion to an existing admin browser spec, or a small new spec, that visits `/admin/browse-by-folder`, finds `a.nav__log-out`, and asserts it shows the visible text "Log out" and contains no `svg`. (Run after the component is wired.)

```ts
const logout = page.locator('a.nav__log-out')
await expect(logout).toBeVisible()
await expect(logout).toHaveText('Log out')
await expect(logout.locator('svg')).toHaveCount(0)
```

- [ ] **Step 2: Run it to verify it fails**

Run: `npm run test:e2e -- <the spec file>`
Expected: FAIL — the current `a.nav__log-out` has no text and contains an `svg`.

- [ ] **Step 3: Implement `src/admin/logout/index.tsx`**

```tsx
'use client'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { useConfig, useTranslation } from '@payloadcms/ui'

const baseClass = 'nav'

export default function LogoutButton() {
  const { t } = useTranslation()
  const { config } = useConfig()
  const { admin: { routes: { logout } }, routes: { admin } } = config

  return (
    <a
      className={`${baseClass}__link`}
      href={formatAdminURL({ adminRoute: admin, path: logout })}
    >
      {t('authentication:logOut')}
    </a>
  )
}
```

- [ ] **Step 4: Register and regenerate**

In `src/payload.config.ts`, under `admin.components` add:
```ts
logout: { Button: '@/admin/logout' },
```
Then run `npm run generate:importmap` and confirm `@/admin/logout#default` appears in `src/app/(payload)/admin/importMap.js`.

- [ ] **Step 5: Verify in browser**

Run: `npm run test:e2e -- <the spec file>`
Expected: PASS. Manually confirm on `/admin/browse-by-folder` that the sidebar shows a text "Log out" link, full-width, matching Pages/Posts, with no icon, and that clicking it signs out.

- [ ] **Step 6: Type check and lint**

Run: `npm exec -- tsc --noEmit` and `npm run lint`
Expected: clean on changed files.

- [ ] **Step 7: Commit**

```bash
git add src/admin/logout/index.tsx src/payload.config.ts src/app/\(payload\)/admin/importMap.js tests/e2e/<the spec file>
git commit -m "feat(admin): show sidebar logout as a text nav item"
```
