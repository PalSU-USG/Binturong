# Design: Sidebar Logout as a Text Nav Item

**Date:** 2026-11-30
**Status:** Approved (user chose "Text-only label" + "Custom logout.Button")
**Topic:** Make the admin sidebar logout match the nav list items (text-only, no icon)

## Problem

The Payload admin sidebar logout button is a bare icon-only link: a single
`LogOutIcon` SVG (~25px wide) with `aria-label="Log out"` and no visible text.
Every other item in the sidebar nav (Pages, Posts, Official documents, etc.)
is a full-width text label (`a.nav__link`). The icon-only logout looks out of
place and the icon adds no meaning — the accessible label is already "Log out".

The user wants the logout to match the list items: text-only, styled like the
`nav__link` items.

## Approach (Approach A — Custom `logout.Button`)

Payload exposes `admin.components.logout.Button` as the official extension point
to replace the sidebar logout button (confirmed in `node_modules/payload/dist/config/types.d.ts`:
`logout?: { Button?: CustomComponent }`). `DefaultNav` renders it via
`RenderServerComponent` with a `Fallback` of the built-in `Logout`.

Register a small client component that renders a text-only "Log out" link with
`className="nav__link"`, so it inherits the exact same styles as the other nav
list items (display:flex, padding, font-size, color, text-decoration:none).

**Why this works:** The nav list items use the `nav__link` class. Payload loads
its global admin CSS on every admin page, so a custom component can reuse
`nav__link` directly — zero new CSS, perfect match by construction.

**Why not the alternatives:**
- Override the whole `admin.components.Nav`: duplicates Payload's entire nav
  grouping/browse-by-folder/entity logic for one link — large, fragile diff.
- CSS-only override to hide the icon / inject text: fights Payload's CSS, brittle
  across upgrades, and can't produce a real text label accessibly.

## Architecture

```
DefaultNav (Payload, unchanged)
  └─ nav__controls
       ├─ SettingsMenuButton (gear, unchanged)
       └─ logout.Button  →  src/admin/logout/index.tsx  (client)
            └─ <a className="nav__link" href="/admin/logout">Log out</a>
```

## Components

**New file: `binturong-open-usg/src/admin/logout/index.tsx`**

```tsx
'use client'

import { formatAdminURL } from 'payload/shared'
import React from 'react'

import { useConfig } from '@payloadcms/ui'
import { useTranslation } from '@payloadcms/ui'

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

`useTranslation` returns `t`, and `t('authentication:logOut')` resolves to
"Log out" via Payload's i18n. `formatAdminURL` produces `/admin/logout`.

**Register in `src/payload.config.ts`:**

```ts
admin: {
  components: {
    // ...
    logout: { Button: '@/admin/logout' },
  },
}
```

## Data flow

Pure presentation. The link navigates to the existing `/admin/logout` route;
Payload's logout endpoint/strategy is unchanged. No data, no new queries.

## Error handling

None new — this is a link to an existing route. The `nav__link` class carries
the existing focus/hover states.

## Testing

- Run `npm run generate:importmap` (registers `@/admin/logout#default`).
- Browser verify on `/admin/browse-by-folder`: logout link shows text "Log out",
  no icon, full-width, matching the Pages/Posts list items.
- `npm exec -- tsc --noEmit` and `npm run lint` on changed files.
