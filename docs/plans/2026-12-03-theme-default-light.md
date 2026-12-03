# Theme default: light for new users (approach B)

**Date:** 2026-12-03
**Status:** Implemented (approach B). No commit.
**Scope:** `@brainstorming` **M1b** theme switch default only. **M1a branded create-first-user unchanged.**

## Problem / conflict

Handout item 1 says the theme switch in the **footer** should default **light for new users**, use
**`@radix-ui/react-switch`**, show **sun** for `light`, **moon** for `dark`, and persist on
localStorage key **`payload-theme`** (`light` default, `dark` dark).

Prior code already had `defaultTheme='light'` + `ThemeSelector`, **but** `ThemeProvider` and
`InitTheme` fell back to **`prefers-color-scheme`** when no valid `payload-theme` existed, so a
**new user on a dark-OS browser could start dark**. That conflicted with “new users light.”

## Approved approach

**B. Requirement behavior.** Keep existing `@radix-ui/react-switch`, `Sun`/`Moon`, key
`payload-theme`, `ThemeProvider`, `InitTheme`, `ThemeSelector`, `setTheme`. Change **initialization
only**:

- No valid `payload-theme` in `localStorage` ⇒ **`light`**.
- Invalid `payload-theme` ⇒ **`light`**.
- Stored **`payload-theme=light`** ⇒ `light`.
- Stored **`payload-theme=dark`** ⇒ `dark`.
- `setTheme('light'|'dark')` writes exactly **`payload-theme=light|dark`**.
- `setTheme(null)` clears `payload-theme`, resets **`light`**, sets `data-theme='light'`.
- **Remove `prefers-color-scheme` fallback** for initial `data-theme`. **Not** “explicit system +
  light fallback.” No `payload-theme ` trailing-space key. No admin-theme claim. No M1a change.

## Implementation

**`src/providers/Theme/InitTheme/index.tsx`** (pre-render inline script):

- `themeToSet = defaultTheme` (`'light'`).
- if `themeIsValid(preference)` → `themeToSet = preference`.
- `document.documentElement.setAttribute('data-theme', themeToSet)`.
- Removed inline `getImplicitPreference()` + `prefers-color-scheme` branch.

**`src/providers/Theme/index.tsx`** (`ThemeProvider` effect + `setTheme`):

- `themeToSet = defaultTheme`; only valid stored `preference` overrides.
- `setTheme(null)` removes `payload-theme`, `setThemeState(defaultTheme)`, `data-theme=defaultTheme`.
- `setTheme(theme)` `localStorage.setItem(themeLocalStorageKey, themeToSet)`, `data-theme`.
- No `getImplicitPreference` import/use.

**Unchanged:** `src/providers/Theme/shared.ts` `defaultTheme='light'`, `themeLocalStorageKey='payload-theme'`,
`themeIsValid`, `getImplicitPreference` export (no initialization use); `ThemeSelector` uses `payload-theme`,
`preference==='dark'`, `Sun`/`Moon`, `@radix-ui/react-switch`; **`src/Footer/Component.tsx`** public footer;
**`@/admin/createFirstUser`** + `CreateFirstUserView` + `@/admin/graphics/Logo`; `@radix-ui/react-switch` package.

## Public contract

- Theme values: **`light` | `dark`**.
- Storage key: **`payload-theme`**.
- DOM: `document.documentElement` **`data-theme=light|dark`**.
- No persisted schema change; no Payload collection change; no `generate:types`/`generate:importmap`; no migration.
- No server authorization impact.

## Verification matrix (not all run)

| Case | Expected |
|---|---|
| New user, no `payload-theme`, dark OS | **`light`** |
| New user, no `payload-theme`, light OS | **`light`** |
| Invalid `payload-theme` | **`light`** |
| `payload-theme=light` | `light`, sun unchecked |
| `payload-theme=dark` | `dark`, moon checked |
| Toggle off→on→off | `light`→`dark`→`light`, storage exact, no trailing-space key |
| `setTheme(null)` | clear key + `light` (no current caller found) |
| Pre-render `InitTheme` + provider effect | same result; no system override |

## Verification actually run

- `npm exec -- tsc --noEmit` → **no `providers/Theme` errors**.
- Changed-file `npx eslint src/providers/Theme/index.tsx src/providers/Theme/InitTheme/index.tsx` →
  **pre-existing `react-hooks/set-state-in-effect`** in `ThemeProvider` (`setThemeState` in effect);
  **not introduced by this change**, **not fixed**.
- `npm run lint` overall already has pre-existing errors in `Theme`, `Header`, `Card`, etc.

## Not done

- No regression test added; no Playwright run; no jsdom/unit test.
- No full e2e; previously e2e blocked by existing `next dev`; no test-DB reset.
- `set-state-in-effect` **not** fixed.
- `getImplicitPreference` **not** removed.
- **`prefers-color-scheme` still available elsewhere?** only removed from `ThemeProvider` + `InitTheme`;
  not claiming no other UI uses it.
- No commit/push; no git in latest step.

## Conflicts / notes

- Original handout says `@radix-ui/react-switch`, `payload-theme`, `dark`/`light`, default light;
  actual package is **`@radix-ui/react-switch`**; key is `payload-theme` **without trailing space**.
- **Public site footer theme**, not verified Payload admin theme.
- **M1a** `/admin/create-first-user`, not `/admin/first-create-user`; hide `role`/`disabled` when no `user`;
  **server first-user hardening separate** (M2); `super_admin` not `superadmin`.
- Brainstorming approval **B** chosen; **not** current behavior **A**, **not** system-preference **C**.

## Suggested follow-ups

- Add e2e: dark-OS new user no storage → light; stored dark → dark; toggle persists; sun/moon; key exact.
- Fix `set-state-in-effect` separately if cleaning pre-existing lint.
- Consider removing unused `getImplicitPreference` after confirming no external consumers.

## Related commits

- `10785a933371c4f280d702ed1b890a5407c31db8` — `Change theme switch with react-switch`
  - adds `@radix-ui/react-switch` (`package.json`, `package-lock.json`), `src/components/ui/switch.tsx`, updates `ThemeSelector`, adds `src/migrations/20261130_035258` snapshot + registration.
- `7778cd119b591b4ab3a4bcf20289263fd42859d5` — `patch theme doesnt change default value`
  - `src/Header/Component.client.tsx`; `tests/int/header-client.int.spec.ts`; related `set-state-in-effect`, not necessarily this latest B change.

*(Appended after checking `git show`. Not claiming these commits are applied to production; current checkout may have later changes.)*
