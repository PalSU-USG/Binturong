# Public layout and dialog review

Base `b9ead20`, implementation `dafd9b2`, launch polish `b44b8c7`, task branch
`codex/lighter-public-ui`.

- Home retains the PalSU palette, campus hero and featured updates. The hero is
  shorter on phones so search and direct links stay in reach. Update cards drop
  missing image frames and keep the story link.
- The public menu opens in a bounded panel. Section links collapse on phones.
  College archives display the resolved college and preserve it when resetting filters.
- Payload publishing help and actions use normal flow on narrow screens. The notice
  editor puts its required body ahead of the optional image.
- The new homepage regression failed at the base because the hero had no searchbox.
  The final Chromium run passed six checks covering the hero, 320 px with 200% text,
  the notice editor, the issuance and PDF upload dialogs, and the college filter reset.
  The notice test also opened the date picker and media chooser. A separate run passed
  the compact menu overlay and resize-focus cases. Browser checks used synthetic
  fixtures in the disposable `binturong_test`.
- The five focused Vitest files passed 119 checks. ESLint on changed source and tests,
  TypeScript, and `git diff --check` passed. The wider browser sweep was interrupted
  after navigation failures. The baseline reproduced the duplicate Offices locator
  and the wrong section highlight. The current-page styling was corrected.
- Independent review found and rechecked the navigation breakpoint and focus fixes.
- Launch polish centers the search group and aligns the shortcuts directly below it.
  The three focused Chromium checks passed, including first-screen alignment at
  1920 × 720 and 400 × 641 and reflow at 320 px with 200% text. Homepage rendering
  and design-token suites passed 94 checks. ESLint, diff checks, and independent
  review passed. The new homepage was inspected in visible Chrome at port 3018.

The main checkout already had local changes. The worktree is ready for review.
Next review the focused changes as a candidate for integration.
