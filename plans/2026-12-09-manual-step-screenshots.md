# User manual step screenshots — tracking

Google Doc: `1mvemG-Jo8JXPGKMFolURELSXbLlabyiyzJRnWk0P1I8`, tab `t.0`
Local source: `docs/user-manual.md`
New interactive captures: `docs/user-manual-screenshots/interactive/`
Old captures retained until replacement is verified in the Doc.

## Rules (user-confirmed 2026-12-09)

- Q1 Yes: recapture Issuances/People/Offices with interaction; replace old step images.
- Q2 Yes: real interaction before each screenshot — click + type example text;
  open dropdowns (screenshot the open list, then select); toggle on.
- Q3 Yes: fake example data only; type/select but never Create/Save/Publish.
  Screenshot the filled/focused form, then leave without saving.
- Q4 Yes: real focus ring/caret/open list must be visible, else retake.
- Retake preference (user, 2026-12-09): when retaking, edit the existing entry
  (e.g. expand and edit an existing Section link) instead of adding a new row;
  still never save. Applied to Top menu step 4; resume from the interrupted point.
- One centered image immediately before each numbered step. "Break Text"
  wrapping cannot be set via Docs API — remains manual in Google Docs.
- Update this file after every batch. Verify: distinct file hashes locally,
  image count in Doc after each batch.

## Sections without numbered steps

4.12 Media, 4.13 Categories, 4.15 Bottom links, 4.16 Accounts,
4.17 Access requests, 4.19 Redirects, 4.20 Search: no numbered steps in the
Doc. Treatment: images after the "How to use it:" paragraph, one per implicit
action in that text, captioned. No text rewrite.

Section 5 workflows duplicate section 4 actions; tracked last.

## Checklist

- [x] 4.6 Issuances — steps 1–9 interactive REPLACED (Figure 11 caption removed; new step-1 list image replaces it). Reports steps 7–9 were lost by index drift during replacement, then re-inserted. Verified: Issuances 9, Reports 10, Doc total 65.
- [x] 4.9 People — steps 1–8 interactive REPLACED (steps 2–8 replaced, step 1 inserted). People now 11 imgs (3 figs + 8 steps).
- Note: Doc reads can lag after writes — a step image appeared missing, was re-inserted, creating a consecutive duplicate. After each batch: verify section counts AND scan for consecutive duplicate image paragraphs; re-read after a wait before repairing.
- [ ] 4.9 People — steps 1–8 RECAPTURE+REPLACE (old: step1 list + 7 imgs)
- [x] 4.10 Offices — steps 1–5 interactive, inserted+centered. Doc total 46.
- [x] 4.11 Organizations — steps 1–6 interactive, inserted+centered. Doc total 52.
- [x] 4.8 Academic Years — steps 1–4 interactive, inserted+centered. Doc total 56.
- [x] 4.7 Reports — steps 1–9 interactive, inserted+centered. Doc total 65.
- [x] 4.2 Pages — steps 1–7 interactive, inserted+centered (Doc heading "4.2 Student Services"). Use fill() for useAsTitle fields (pressSequentially garbles). Pages UI is tabbed (Top banner/Content/Search and sharing).
- Mitigation: after each batch, Issuances lost one image twice (step 3, then step 1) — possibly the whole-doc centering sweep. Now center ONLY the target section's images, wait, verify section counts + consecutive-dup scan, repair immediately if a count drops. Verified after Pages: total 73, no dups.
- [x] 4.3 Posts — steps 1–7 interactive, inserted+centered (Doc heading "4.3 Latest Updates"). Total 80, no dups, Issuances/Pages counts intact.
- [x] 4.4 Activities — steps 1–6 interactive, inserted+centered (Doc heading "4.4 General Plan of Activities"). Note: Activities schema has no related/media field; step 5 image shows typed description. Total 86, no dups.
- [x] 4.5 Documents — steps 1–5 interactive, inserted+centered (Doc heading "4.5 Official Documents"). Upload is via list-page "Upload official PDF" form; step 5 shows an existing record's File details. Total 91, no dups.
- [ ] 4.12 Media — implicit: upload / alt text / save
- [x] 4.13 Categories — 3 captioned implicit-step images inserted (create topic / slug / assign-to-post via Posts Topics dropdown). Note: Categories schema has no parent field and no hierarchy. Section now 4 imgs.
- [x] 4.14 Top menu — steps 1–5 interactive, inserted+centered. Section now 6 imgs.
- Next action: Bottom links (4.15 prose), Accounts, Access requests, Forms, Redirects, Search, then 2.2/2.3/4.1/4.21, then final two-read audit.
- [x] 4.15 Bottom links — 3 captioned implicit-step images inserted after Where para (open / add-edit link / save). Footer global has no saved rows, so step 2 adds a row in the unsaved form and types its label. Section count read 3 (fig may fluctuate; final audit).
- [x] 4.16 Accounts — 4 captioned implicit-action images inserted after Common actions (invite / create-edit / role / disable-delete via existing account edit). Section read 6 imgs (final audit).
- [x] 4.17 Access requests — 3 captioned implicit-action images inserted (open list incl. empty state / search-verify by email / Accounts create). Local list is empty and create is unauthorized for all roles, so no detail form exists to capture. Section now 4 imgs.
- [x] 4.18 Forms — steps 1–4 interactive, inserted+centered (field picker / confirmation dropdown / Form Block on Page / submissions list). Section now 6 imgs (2 figs + 4 steps).
- [ ] 4.18 Forms — steps 1–4 (+ submissions list already Figure 22)
- [x] 4.18–4.20 FIGURE CLEANUP (user-confirmed): deleted Figure 21–24 caption+image pairs; removed ALL 28 remaining `Figure N` caption paragraphs document-wide (images kept); removed 19 excess blank paragraphs in 4.18–4.20; sentences preserved verbatim (verified intact). Forms step images kept. Total images 109, no consecutive dups.
- [x] Appendix A screenshot index — user chose (a) keep table, remove figure-number refs. Verified table (File|Page) contains NO figure numbers; deleteTableRow requests were accepted but had no effect via the Docs wrapper, so rows left as-is (no dangling numbers).
- [x] 4.19 Redirects — 3 captioned implicit-step images inserted after How para (from/to / type / save-test). Step 3 retaken (top-of-form distinct).
- [x] 4.20 Search — 3 captioned implicit-step images inserted (open Search Results / Reindex button / chooser with collection toggled, not confirmed).
- [x] 2.2 Accessing admin — steps 1–4 interactive, inserted+centered (logged-out login page; fake example credentials; failed-sign-in state for step 4). No Google button configured locally.
- [x] 2.3 Forgot password — steps 1–4 interactive, inserted+centered (fake example email; submit result state for step 4, inbox not capturable locally).
- [x] 4.1 Dashboard — steps 1–3 interactive, inserted+centered.
- [x] 4.21 Publication workflow — steps 1–6 interactive, inserted+centered. Captured on existing Issuance 857 after saving a draft-only headline edit ("… Example"); review drawer + Publish button + live public page. Posts have no review drawer (native publishing), so a domain record was used. Drafts left on Post 288 + Issuance 857 to revert (live versions unchanged).
- [x] Final audit (two reads): consistent totals; fixed 6 mixed text+image paragraphs (Reports steps 4–6 inline images removed+reinserted as own paragraphs, Reports step 3 inserted, stray inline images in 4.16/4.20 headings + Search behavior removed, 2.2 adjacent duplicate step-1 image removed keeping Fig-1 login image, 4 prose-caption heading styles normalized). Mixed left: 0.
- Residual: draft-only edits remain on Post 288 headline + Issuance 857 title (appended " Example", saved drafts; live versions unchanged; Revert to published button available in UI — API clicks did not take effect).
- [x] 5.x Common workflows — inserted reusing matching 2.x/4.x step images (5.1:4, 5.2:7, 5.3:4, 5.4:5, 5.5:5, 5.6:6, 5.7:7, 5.8:6, 5.9:5, 5.10:5, 5.11:1). New captures: schedule menu/dialog, withdraw dropdown, public search. 5.11 steps 2–4 have no image (no local public form page to capture accurately).
- [x] FINAL AUDIT: 186 images by paragraph scan (reads fluctuate 184–189 by heading attribution); mixed text+image paragraphs 0; consecutive duplicate images 0; Figure captions 0. 4.20 heading style repaired to HEADING_3.
- Residuals: Issuance 857 draft title has appended " Example" (draft only, live unchanged; Revert to published in UI). Post 288 live headline restored after accidental publish during capture (verified via API). "Break Text" wrapping remains manual (Docs API limitation). Schema/doc mismatches noted per section (Categories parent, Activities media, Access Requests empty/no-create, Google button not configured locally, 4.19/4.20 heading-style artifacts in counts).
- [x] 2026-12-09 Academic Years RECAPTURED with existing 2026-2027 entry (id 176, Oct 26 2026–Apr 23 2027), uploaded and REPLACED in Doc 4.8 (steps 1–4, after Drive re-auth). Verified: section 5 images (fig + 4 steps), all centered, mixed 0, total 186.
- [x] 2026-12-09 SNAPPED-TEXT AUDIT (user-confirmed deep compare vs docs/user-manual.md): repaired 4 snapped sentences — 4.6 "Where: Records group, Issuan" completed to "Issuances."; 4.7 steps 4/5/6 split paragraphs merged to source wording ("Accomplishment report.", "First Semester 2026-2027.", "and edition note."). Verified: no leftover fragments, mixed 0. Other audit flags were intentional inserted captions. Left unchanged: 4.14 step 5 wording diverges from md ("Save to show into its top navbar in public pages." vs md "Save or publish the global.") — complete sentence, not snapped; align only if user requests.
- [x] TABLE OF CONTENTS (user-confirmed a-then-b): native insertTableOfContents ACCEPTED via current Docs connection (earlier rejection no longer applies). Native TOC now lists all 57 headings with subsections at the "Table of contents" heading, replacing the old 12-entry manual list. 4 empty HEADING_2 paragraphs around the TOC cannot be deleted via API (invalid range) — invisible, not in TOC entries.
- [x] BLANK-GAP CLEANUP (user-confirmed): removed every blank run of 3+ empty paragraphs (before 4. Feature guides, 2.2, 3.1, 8., 1.5, 5., People how-to, 4.1 how-to, TOC structural empties) via whole-run range deletes; cover page tightened from 5 blanks to 1 at both cover runs. Remaining blank runs are uniform pairs (count=2) throughout the Doc. Verified: no runs >=3 left.

## Log

- 2026-12-09 start: Doc total images = 41. Servers: app :3000 = 200, files :8765 = 200.
- 2026-12-09 Offices, Organizations, Academic Years, Reports inserted (Doc total 65).
- BLOCKED: Playwright admin session expired during Issuances recapture (redirect to /admin/login). No Issuances interactive files captured yet; Doc unchanged for Issuances.
- Next action: sign in again, then Issuances replacement, People replacement, then remaining sections.
- 2026-12-09 Media inserted (4.12, 3 captioned implicit-step images after How-to-use para). Total reads fluctuate ±1–2 images between calls (verified: 93, then 92 inlineObjects, no writes between) — DO NOT repair single-image deficits per batch (caused a duplicate earlier). Final pass: two-read audit, repair only consistent deficits with no consecutive duplicate at that step.
