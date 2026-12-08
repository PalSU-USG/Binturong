# Navigation, section index and bottom spacing checkpoint

**Goal:** document the public UI fixes made in this session. **No-git / no-`gh`:** no commits, no GitHub actions; the user runs git.

**Date:** 2026-12-07. **App:** `binturong-open-usg`.

## What changed

- **Search result summary.** `src/search/searchRow.ts` derives a post summary from `content`; `src/search/query.ts` falls back to the source record when a stored search row has a null summary. `globals.css` clamps the summary to three lines.
- **Breadcrumbs.** Removed underline and bold from `.site-breadcrumbs`; `aria-current="page"` stays.
- **Primary navigation state.** Removed the inset left border (`box-shadow`) on `data-section-current`; active rows keep weight and now underline in both the page and section states.
- **Theme hydration.** `ThemeProvider` starts from the server-safe default and applies the stored preference after mount; no `prefers-color-scheme` branch.
- **Section index completeness.** New `src/Header/sectionPages.ts` holds the public child pages per section and merges them with the Header CMS rows, deduped by `href`, CMS labels kept, CMS-only rows preserved. Each section overview is first. `SectionIndex` consumes the merge.
  - Updates: All updates.
  - Government: Government, Organizational chart, Offices, Participating CSGs.
  - Transparency: Transparency, Financial Reports, Accomplishment reports.
  - Archives: Archives, Executive, Legislative, Judicial, Participating CSGs.
- **Bottom spacing.** `main#main-content` owns `padding-block-end: var(--space-16)` (4rem). Removed the duplicate `pb-16` from the ten page wrappers so the gap is one 4rem step.
- **Agent shell guard.** `.opencode/opencode.json` denies process-killing commands (`kill`, `pkill`, `fuser -k`, `taskkill`, `Stop-Process`, and similar). If a process must be stopped, the agent asks the user to do it manually.

## Verified in this session

- Sidebar checked in the browser on `/transparency`, `/transparency/financial-reports`, `/transparency/accomplishment-reports`, `/government`, `/government/organizational-chart`, `/government/offices`, `/archives`, `/posts/first-launch-usg-website`; `aria-current` follows the page.
- `main` computed `padding-bottom: 64px` on the checked routes.
- Navbar active rows: `box-shadow: none`, underline, weight 600 or 700.
- `/search?q=first` shows the post content summary.
- Theme: zero hydration errors; stored dark theme applied after reload.
- `kill -0` rejected by the permission rule.
- Focused tests: navigation, section index, design tokens (105 passed latest). `tsc --noEmit` exit 0. `eslint` 0 errors on changed files (one pre-existing `<img>` warning).

## Not verified / limits

- No full `test:int` or `test:e2e` run in this session; the project Playwright browser version did not match the installed one, so browser checks used the cached Chromium shell manually.
- `/activities` still has no section index: its layout passes `section={null}` and the Header has no Activities section.
- `/posts` hides the index by the existing rule that a menu with only the current page is useless.
- Advanced search work is tracked in `plans/2026-12-07-advanced-search.md`, which another session is maintaining; this note does not re-verify its state.

## Next exact action

Run the app checks you want (full `test:int`, `test:e2e` with the installed browser), then commit the changed files yourself.
