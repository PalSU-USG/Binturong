# Admin UX research: what other CMSes do, and what Payload 3.90 lets us copy

Status: research only. Nothing here is approved or built. Written 20 November 2026 on branch
`Hawksprey420/admin-research` (from `dev` 2655f81). Payload and `@payloadcms/ui` are 3.90.2
(read from `node_modules/*/package.json`).

Why: the owner judged the current admin home "so barebones, and barely usable". The home is a
custom server view (`src/admin/dashboard/index.tsx`) with text task cards, "Your drafts",
"Waiting for a publisher" (title and saved time only) and "Recently published or withdrawn".

All web sources below were accessed on **2026-11-20**. "Installed" means the file under
`binturong-open-usg/node_modules/` on this machine.

## 0. Settled constraints (from the 9 November spec, not reopened here)

Source: `docs/superpowers/specs/2026-11-09-admin-usability-design.md`.

- **No widget API.** The home stays a server view (`admin.components.views.dashboard`).
  The widget dashboard lets each user add and rearrange widgets, so an editor could add the
  publisher list. Payload's own docs confirm users "can add widgets ... reorder them by
  drag-and-drop" (https://payloadcms.com/docs/custom-components/dashboard).
- **No new review state.** Every saved draft counts as waiting (owner decisions 1 and 5).
  WordPress "Pending" and Strapi Review Workflows are described below as patterns only.
  The spec's trigger for revisiting is "publishers flooded". Blank autosave drafts (section 5)
  are a bug, not flooding, so they do not justify a review flag.
- **Not a SaaS dashboard.** `docs/design.md` "Deliberate non-goals" says do not "make
  Binturong look like a SaaS admin dashboard". So no metric tiles or charts as the main home.
- **Words.** Mockups use only words that pass `src/admin/bannedTerms.ts` ("Not live yet",
  "Live on the site", "Waiting for a publisher"). No "draft status", "collection", "slug".
- Hiding is presentation. Every rule stays enforced on the server.

## 1. How other CMSes structure their admin

### 1.1 WordPress

| Pattern           | What it does                                                                                                                                                     | Source                                                                  |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Dashboard widgets | Home is made of "widgets". Defaults: At a Glance, Activity, Quick Draft, Events and News, Welcome.                                                               | https://wordpress.org/documentation/article/dashboard-screen/           |
| At a Glance       | "summary of the number of posts, pages, and comments", each count is a link to that list.                                                                        | same                                                                    |
| Activity          | "upcoming scheduled posts, recently published posts, and the most recent comments".                                                                              | same                                                                    |
| Quick Draft       | Write a title and text on the home page and save a draft without opening the editor.                                                                             | same                                                                    |
| Screen Options    | A panel of checkboxes to show or hide widgets (home) or columns and rows per page (lists).                                                                       | same; https://wordpress.org/documentation/article/posts-screen/         |
| Status views      | Links above the table: "All, Published, Schedules, Pending Review, Draft, Private".                                                                              | posts-screen (above)                                                    |
| Row status label  | Next to the title, bold text shows Draft, Pending, Private, etc.                                                                                                 | posts-screen                                                            |
| Search            | One search box, "Search Posts" button, above the table on the right.                                                                                             | posts-screen                                                            |
| Filters           | "Show all dates" and "View all categories" dropdowns, then "Filter".                                                                                             | posts-screen                                                            |
| Bulk actions      | Select rows, choose Edit or Delete, press Apply.                                                                                                                 | posts-screen                                                            |
| Row actions       | Edit and Quick Edit under the title (inline edit of title, date, status, categories).                                                                            | posts-screen                                                            |
| Clickable cells   | Clicking an author or category filters the list to it.                                                                                                           | posts-screen                                                            |
| Pending Review    | A user who can edit but not publish sees "Submit for Review" instead of "Publish"; the post gets `pending`, "Awaiting a user with the publish_posts capability". | https://wordpress.org/documentation/article/post-status/                |
| Publish panel     | Editor sidebar shows Status (Draft, Pending, Private, Scheduled, Published), Publish date ("Immediately" or a date), the web address and author.                 | https://wordpress.org/documentation/article/page-post-settings-sidebar/ |
| Toolbar           | Bar above every screen with "quick-links to create new posts, pages and links".                                                                                  | https://wordpress.org/documentation/article/toolbar/                    |

What matters for USG: status links with counts, a status label in each row, one search box,
a "+ New" shortcut on every screen, and a publish panel that says when something goes live.
Quick Draft and Screen Options matter less (few content types, few columns).

### 1.2 Ghost Admin

| Pattern             | What it does                                                                            | Source                                     |
| ------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------ |
| Post list filters   | Type (draft, published, featured), Access, Author, Tag.                                 | https://ghost.org/help/organizing-content/ |
| Saved views         | Custom filtered views you "access quickly and often".                                   | same                                       |
| Default order       | "Posts appear in reverse chronological order by default".                               | https://ghost.org/help/posts/              |
| Post settings panel | One side panel: Post URL, Publish date, Tags, Post access, Excerpt, Authors, Meta data. | https://ghost.org/help/post-settings/      |

What matters for USG: a few plain dropdown filters, and one panel that holds every "about this
post" setting so the writing area stays clean.

### 1.3 Strapi 5

| Pattern            | What it does                                                                                                                                                                                        | Source                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Status filter      | Four statuses: "Draft (never published)", "Published (all)", "Published (modified)", "Published (unmodified)".                                                                                      | https://docs.strapi.io/cms/features/content-manager  |
| Configure the view | Choose columns, order, labels and sortable columns per type; quick column choice saved in the browser.                                                                                              | same                                                 |
| Search and filters | Each can be turned on or off per type; filters combine.                                                                                                                                             | same                                                 |
| Edit header        | Entry name and status ("Draft"); Draft and Published tabs; an info icon shows created, updated and published dates.                                                                                 | same                                                 |
| Review Workflows   | Stages ("To do", "Ready to review", ...), per-stage role permissions, an Assignee, "Review stage" and "Assignee" list columns, optional required stage before publishing. **Enterprise plan only.** | https://docs.strapi.io/cms/features/review-workflows |

What matters for USG: the split between "never published" and "live but changed". Our waiting
list merges the two. Review Workflows shows what a review state costs; we do not need it now.

### 1.4 Drupal core Content Moderation (Gin is only the admin theme)

I picked Drupal because it is common in government sites. Gin changes how Drupal admin looks,
not this workflow.

| Pattern           | What it does                                                                                   | Source                                                                 |
| ----------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| States            | Draft ("not publicly viewable"), Published, Archived. A live version can coexist with a draft. | https://www.drupal.org/docs/8/core/modules/content-moderation/overview |
| Transitions       | Create New Draft, Publish, Archive, Restore to Draft, Restore.                                 | same                                                                   |
| Roles             | Authors save drafts; Editors review and publish or send back.                                  | same                                                                   |
| Moderated content | One page, `/admin/content/moderated`, lists items across content types filtered by state.      | same                                                                   |

What matters for USG: the transitions match ours almost exactly (Archive = our Withdraw), and
the single cross-type "Moderated content" page is the closest precedent for a publisher inbox.

## 2. What Payload 3.90 lets us customize without forking

VERIFIED = seen in installed source/types (path given) or official docs (URL given).
Installed type paths are under `node_modules/payload/dist/`.

| Option                                                                        | What it gives us                                                                                                                                                  | Status and evidence                                                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom dashboard view                                                         | Replace `/admin` with our server component. Already used.                                                                                                         | VERIFIED: `config/types.d.ts:765-771` (`views.dashboard`); `src/payload.config.ts:40`                                                                                                                                                                     |
| Extra admin views                                                             | New pages such as `/admin/how-to` or `/admin/waiting`.                                                                                                            | VERIFIED: same; `howTo` view in `src/payload.config.ts`                                                                                                                                                                                                   |
| Dashboard widgets                                                             | Per-role `defaultLayout`, but users can add and move widgets. Experimental.                                                                                       | VERIFIED: `config/types.d.ts:640-645`; https://payloadcms.com/docs/custom-components/dashboard. Rejected (section 0).                                                                                                                                     |
| `beforeDashboard` / `afterDashboard`                                          | Inject around the stock dashboard. Not needed while we replace it.                                                                                                | VERIFIED: `config/types.d.ts:697,713`                                                                                                                                                                                                                     |
| `actions` (root)                                                              | Buttons in the admin header on every screen. A "+ New" menu or "View the site" link fits here.                                                                    | VERIFIED: `config/types.d.ts:693`; https://payloadcms.com/docs/custom-components/root-components                                                                                                                                                          |
| `header`                                                                      | Components above the header (a banner).                                                                                                                           | VERIFIED: `config/types.d.ts:736`                                                                                                                                                                                                                         |
| `beforeNavLinks` / `afterNavLinks`                                            | Content in the sidebar before or after the links.                                                                                                                 | VERIFIED: `config/types.d.ts:709,725`                                                                                                                                                                                                                     |
| `Nav`                                                                         | Replace the whole sidebar. Large and fragile; avoid.                                                                                                              | VERIFIED: `config/types.d.ts:745`                                                                                                                                                                                                                         |
| `settingsMenu`                                                                | Items in the gear menu above logout.                                                                                                                              | VERIFIED: `config/types.d.ts:758`                                                                                                                                                                                                                         |
| `graphics.Icon` / `graphics.Logo`                                             | Nav icon and login logo. Placeholder identity only (design.md).                                                                                                   | VERIFIED: `config/types.d.ts:727-731`                                                                                                                                                                                                                     |
| `admin.meta`                                                                  | `titleSuffix` and Next metadata (icons, Open Graph).                                                                                                              | VERIFIED: `config/types.d.ts` `MetaConfig` (`titleSuffix`, `& DeepClone<Metadata>`), root `meta` at line 824                                                                                                                                              |
| `admin.group`, `admin.hidden({ user })`                                       | Sidebar groups; per-user hiding. Already used.                                                                                                                    | VERIFIED: `collections/config/types.d.ts:403,414`; `src/collections/Users/index.ts`                                                                                                                                                                       |
| `defaultColumns`                                                              | Columns shown first in each list. Already used.                                                                                                                   | VERIFIED: `collections/config/types.d.ts:355`; e.g. `src/collections/Issuances/index.ts:38`                                                                                                                                                               |
| `listSearchableFields`                                                        | Which fields the list search box searches (default: `useAsTitle`).                                                                                                | VERIFIED: `collections/config/types.d.ts:424`; https://payloadcms.com/docs/configuration/collections. Not used yet.                                                                                                                                       |
| `defaultSort`, `pagination`                                                   | Default order and page sizes.                                                                                                                                     | VERIFIED: `collections/config/types.d.ts:432,490`                                                                                                                                                                                                         |
| `baseFilter`                                                                  | A filter always applied to the list (and link pickers).                                                                                                           | VERIFIED: `collections/config/types.d.ts:247`                                                                                                                                                                                                             |
| `groupBy`                                                                     | Group list rows by a field. Beta.                                                                                                                                 | VERIFIED: `collections/config/types.d.ts:405-410`                                                                                                                                                                                                         |
| Query presets                                                                 | Saved and shared filters, columns and sort, per collection (`enableQueryPresets`).                                                                                | VERIFIED: `collections/config/types.d.ts:507`, root `queryPresets` at `config/types.d.ts:1174`; https://payloadcms.com/docs/query-presets/overview. Stored in a `payload-query-presets` collection, so it adds a table, a migration and an access review. |
| Filters from the URL                                                          | The list reads its query (including `where`) from the request and runs it with `draft: true` and `overrideAccess: false`. So a link can open a pre-filtered list. | VERIFIED in code: `@payloadcms/next/dist/views/List/index.js:68,106,195-211`. The exact URL shape (`?where[_status][equals]=draft`) was not run.                                                                                                          |
| `beforeList`, `beforeListTable`, `afterList`, `afterListTable`                | Our components above or below the list table. Already used for the upload box on Documents.                                                                       | VERIFIED: `collections/config/types.d.ts:263-265`; `src/collections/Documents.ts:29`; https://payloadcms.com/docs/custom-components/list-view                                                                                                             |
| `listMenuItems`                                                               | Items next to the Columns and Filters controls.                                                                                                                   | VERIFIED: `collections/config/types.d.ts:314`                                                                                                                                                                                                             |
| Replace list view                                                             | `views.list.Component`, or wrap `DefaultListView`.                                                                                                                | VERIFIED: `collections/config/types.d.ts` (`list?: { actions, Component }`); list-view docs                                                                                                                                                               |
| Custom Cell / Filter                                                          | Per-field cell and filter input in the list.                                                                                                                      | VERIFIED: `fields/config/types.d.ts:175,182`; https://payloadcms.com/docs/fields/overview                                                                                                                                                                 |
| `disableListColumn`, `disableListFilter`                                      | Keep technical fields out of column and filter pickers.                                                                                                           | VERIFIED: `fields/config/types.d.ts:207,212`; fields overview                                                                                                                                                                                             |
| Document views and tabs                                                       | Replace or add document sub-views; a `tab` config per view.                                                                                                       | VERIFIED: `config/types.d.ts:301,1384-1422` (the list-view docs page does not cover this)                                                                                                                                                                 |
| `beforeDocumentControls`                                                      | Our panel before the save buttons. Already used for the status panel.                                                                                             | VERIFIED: `collections/config/types.d.ts:274`                                                                                                                                                                                                             |
| `PublishButton`, `UnpublishButton`, `SaveDraftButton`, `SaveButton`, `Status` | Replace the edit-view buttons. **`SaveDraftButton` requires autosave off.**                                                                                       | VERIFIED: `collections/config/types.d.ts:280-307` (comment: "autosave must be disabled")                                                                                                                                                                  |
| `editMenuItems`                                                               | Items in the three-dot menu of a document.                                                                                                                        | VERIFIED: `collections/config/types.d.ts:278`                                                                                                                                                                                                             |
| Custom CSS                                                                    | `custom.scss`, `@layer payload-default`, `--theme-*` variables, dark mode inverts elevation.                                                                      | VERIFIED: https://payloadcms.com/docs/admin/customizing-css; `src/app/(payload)/custom.scss`; `--theme-elevation-0` in `@payloadcms/ui/dist/styles.css`                                                                                                   |
| `trash`                                                                       | Soft delete per collection.                                                                                                                                       | VERIFIED: `collections/config/types.d.ts:615`. Not proposed.                                                                                                                                                                                              |
| Bulk publish / unpublish UI                                                   | `PublishMany`, `UnpublishMany` exist in `@payloadcms/ui/dist/elements/`.                                                                                          | VERIFIED exists. Whether they show for our roles: UNVERIFIED.                                                                                                                                                                                             |

Current server rules that limit list actions (read in source, not run):

- Domain records refuse any update without an id, any non-draft `_status`, and autosave
  (`src/collections/shared/protectDomainWrites.ts:40-50`). So bulk publish on domain records is
  refused on the server. Publishing goes only through the review drawer.
- Bulk content deletion is denied (`binturong-open-usg/AGENTS.md`).
- Editors and publishers can read only their own account
  (`src/collections/Users/hooks/protectAccounts.ts:20-28`). So the waiting list cannot show
  "saved by <name>" for a publisher without a privileged read. That needs a privacy decision.

## 3. Gap map: each useful pattern against Payload

Effort: S = under a day, M = a few days, L = a week or more (guesses).

| Pattern (source)                                                                               | Helps whom | Payload support                                                                                                        | Effort            |
| ---------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Status links with counts above each list: "All (12) · Not live yet (3) · Live (9)" (WordPress) | all        | Custom `beforeListTable` component: links set the URL filter; counts from `payload.count` with `overrideAccess: false` | S                 |
| Status label in each row: "Not live yet", "Live", "Live, with changes" (WordPress, Strapi)     | all        | `_status` column exists natively; plain wording needs a custom Cell or label override                                  | S to M            |
| "New" vs "Changes to a live page" in the waiting list (Strapi)                                 | publisher  | Custom, in our dashboard query: read the main row status next to the draft                                             | M                 |
| Counts on the home, each a link to a filtered list (At a Glance)                               | all        | Custom, in our dashboard view                                                                                          | S                 |
| One search box that finds by title and number (WordPress)                                      | all        | Native search + `listSearchableFields` (e.g. `documentNumber`)                                                         | S                 |
| Plain filters: type, academic year, office (Ghost)                                             | all        | Native "Filter by" builder; plain-wording filters need a custom `beforeListTable`                                      | S native, M plain |
| Saved views (Ghost, Payload presets)                                                           | publisher  | Native query presets, but adds a table, migration and access review                                                    | M                 |
| "+ New" on every screen, "View the site" (WordPress toolbar)                                   | all        | Custom root `actions` component, permission-checked                                                                    | S                 |
| Publish panel that says when it goes live (WordPress)                                          | all        | Already built (`beforeDocumentControls` status panel)                                                                  | done              |
| Editors see only "Save draft" on Pages/Posts                                                   | editor     | `SaveDraftButton`/`PublishButton` overrides; possible only after autosave is off                                       | S after fix       |
| Pending Review / Submit for review (WordPress)                                                 | publisher  | Not native in Payload (only draft and published); needs a field and migration                                          | M, not proposed   |
| Review stages and assignee (Strapi)                                                            | publisher  | Not native; would be our own fields, access and UI                                                                     | L, not proposed   |
| Single cross-type queue (Drupal Moderated content)                                             | publisher  | Custom admin view (`views.waiting`) using the existing dashboard queries                                               | M                 |
| Bulk edit and bulk publish (WordPress)                                                         | publisher  | UI exists; server refuses it on domain records by design                                                               | not proposed      |
| Quick Edit inline (WordPress)                                                                  | editor     | Not native; would bypass the review drawer                                                                             | not proposed      |
| Screen Options per user (WordPress)                                                            | few        | Native column picker; saved per user in Payload preferences                                                            | done              |
| Separate settings panel next to the text (Ghost)                                               | editor     | Native `admin.position` on fields (`fields/config/types.d.ts:214`, `FieldPosition`)                                    | S                 |

## 4. Three directions

All three keep the server view, current access, and the existing review drawer.

### A. "At a glance" home (WordPress-style, without widgets)

```
+------------------------------------------------------------------+
| Binturong admin                     [+ New v]  [View the site]   |
+------------------------------------------------------------------+
| What do you want to do?                                          |
| [Post a notice] [Add an issuance] [Upload a report] [Add person] |
|                                                                  |
| On the site                                                      |
|  Notices        12 live    3 not live yet     -> open list       |
|  Issuances      40 live    2 not live yet     -> open list       |
|  Reports         8 live    0 not live yet     -> open list       |
|                                                                  |
| Your work not live yet        | Recently live or withdrawn       |
|  Library closed Fri  2h ago   |  Res. 2026-014  Live    Mon      |
|  Res. 2026-015      yesterday |  Budget Q3      Withdrawn Sun    |
+------------------------------------------------------------------+

Official issuances                                   [+ Add new]
All (42) | Not live yet (2) | Live (40)         [Search title or no.]
+----------------------+----------+--------+-----------+----------+
| Title                | Number   | Year   | State     | Saved    |
+----------------------+----------+--------+-----------+----------+
| Res. on library hrs  | 2026-015 | 2026   | Not live  | 2h ago   |
| Budget approval      | 2026-014 | 2026   | Live      | Mon      |
+----------------------+----------+--------+-----------+----------+
```

- Pros: familiar to anyone who used WordPress; counts show the size of the work; every count
  is a link. Status links help every list.
- Cons: count rows drift toward the "SaaS dashboard" non-goal if they grow; about 2 x N small
  count queries per load (N = content types shown).
- Effort: M. Benefits: editors and publishers equally.

### B. Single inbox (Drupal "Moderated content" style)

```
+------------------------------------------------------------------+
| Waiting for a publisher (5)            [Search]  Type: [All v]   |
+------------------------------------------------------------------+
| NEW      Resolution on library hours   Issuance   saved 2h ago   |
|          [Open and review]                                       |
| CHANGED  Student handbook              Page       saved 1d ago   |
|          Live on the site; saved changes not live yet            |
|          [Open and review]                                       |
| NEW      (No title yet)                Notice     saved 3d ago   |
+------------------------------------------------------------------+
| Your work not live yet (2)   | Recently live or withdrawn        |
+------------------------------------------------------------------+
```

List view: same as A (status links), linked from each inbox row type.

- Pros: the publisher's job becomes one screen, oldest first, with "new" vs "changed" clear.
  Closest to how a records office works (an in-tray).
- Cons: editors gain little; it is a custom view to maintain; without a review flag every
  saved draft lands here, including unfinished ones.
- Effort: M. Benefits: publishers most.

### C. Task-first home with a status board (recommended)

```
+------------------------------------------------------------------+
| Good morning, Ana                   [+ New v]  [View the site]   |
+------------------------------------------------------------------+
| What do you want to do?                                          |
|  [Post a notice]        Short news for students.                 |
|  [Add an issuance]      A resolution, memo or order.             |
|  [Upload a report]      A PDF, then its details.                 |
|  [Find something]       Search everything by title or number.    |
|                                                                  |
| Where your work is                                               |
|  Not live yet (2)          | Waiting for a publisher (5)  [pub]  |
|   Library closed Fri       |  NEW  Res. library hours  2h        |
|   Notice . saved 2h ago    |  CHANGED Handbook page    1d        |
|   [Continue]               |  [Open and review]                |
|                            |  See all 5 ->                     |
|  Recently live or withdrawn                                      |
|   Res. 2026-014 . Live on the site . Mon 3:10 PM                 |
+------------------------------------------------------------------+

Notices                                              [+ Add new]
All (15) | Not live yet (3) | Live (12)               [Search]
+-----------------------------+----------------------+------------+
| Title                       | State                | Saved      |
+-----------------------------+----------------------+------------+
| Library closed Friday       | Not live yet         | 2h ago     |
| Enrolment schedule          | Live, with changes   | yesterday  |
| Welcome week                | Live on the site     | 12 Nov     |
+-----------------------------+----------------------+------------+
```

- Pros: keeps the approved task-first home; adds what the owner found missing (type, kind of
  change, a clear next button, and links from home to filtered lists); no new state, no schema.
- Cons: two columns need care at 360px (stack them); "See all" needs a filtered list or a
  small inbox view later.
- Effort: M overall; first slice S. Benefits: editors (Not live yet, Continue) and publishers
  (NEW/CHANGED queue).

### Recommendation: C, built in slices

1. **Slice 1 (S): status links with counts on list views.** One shared `beforeListTable`
   component on Pages, Posts and the seven record types: "All (n) | Not live yet (n) |
   Live (n)", each a link to the list filtered by `_status`. Counts use `payload.count` with the
   request user and `overrideAccess: false`; a failed count shows an error, not zero.
   No schema, no migration. Before building, confirm the URL filter shape in a browser.
2. Slice 2 (S): type label and "Continue" / "Open and review" buttons on home rows; home
   counts link to the slice-1 filtered lists.
3. Slice 3 (M): NEW vs CHANGED in the waiting list (main row status read next to the draft).
4. Slice 4 (S): root `actions` with "+ New" (permission-checked) and "View the site".
5. Later, only if asked: inbox view (B), query presets.

**Done for slice 1 when:** each of the nine lists shows the three links with correct counts for
an editor and a publisher; the "Not live yet" link shows only unpublished work; a forced count
failure shows an error message; jargon test and keyboard check pass.

**Hallway test.** Extend `docs/superpowers/plans/2026-11-09-admin-usability-hallway-test.md`
with these tasks (same rules: no hints; any unfinished task is a defect):

5. (editor) "Find the notice you saved earlier that is not live yet and finish it."
   Done when they reach it from the home or the "Not live yet" link in under a minute.
6. (publisher) "Which waiting item is a change to something already on the site?"
   Done when they name it correctly from the home without opening each item.
7. (publisher) "How many issuances are live right now?" Done when they read the count from
   the Issuances list.

## 4a. Direction C: layout and UI rules

Owner, 20 November 2026, after seeing A, B and C side by side: "You could go, although you need
to give me UI/UX recommendations + layout in markdown". This approves C and replaces the open
"pick a direction" question. Mockups are wireframes for a 1280 px screen inside Payload's own
side menu and header; names and numbers are placeholders.

### Home, publisher (wide screen)

```
+---------------------+------------------------------------------------------------------------------------------+
| PalSU USG admin     |  Home                                                   [+ New v]   [View the site ->]   |
|                     +------------------------------------------------------------------------------------------+
| Content             |  Good morning, Ana                                                                       |
|   Pages             |  You are a publisher: you can put saved work on the site.                                |
|   Notices           |                                                                                          |
|   Issuances         |  What do you want to do?                                                                 |
|   Reports           |  Post a notice ........ Short news for students.                                         |
|   People            |  Add an issuance ...... A resolution, memo or order.                                     |
| Records             |  Upload a report ...... A PDF, then its details.                                         |
|   Offices           |  Add a person ......... An officer or member, with their term.                           |
|   Academic years    |  Edit the site menu ... The links at the top of every page.                              |
|   ...               |  How to use this ...... Short guides for each task.                                      |
| Site                |                                                                                          |
|   Menu              |  Where the work is                                                                       |
|   How to            |  +------------------------------------------+  +---------------------------------------+ |
|                     |  | Waiting for a publisher (5)              |  | Not live yet, yours (2)               | |
|                     |  |------------------------------------------|  |---------------------------------------| |
|                     |  | NEW      Res. on library hours           |  | Library closed Friday                 | |
|                     |  |          Issuance . 2 days     [Review]  |  | Notice . 2 hours ago     [Continue]   | |
|                     |  | CHANGED  Student handbook                |  | Res. 2026-015                         | |
|                     |  |          Page . 1 day          [Review]  |  | Issuance . yesterday     [Continue]   | |
|                     |  |                         See all 5 ->     |  |                     See all 2 ->      | |
|                     |  +------------------------------------------+  +---------------------------------------+ |
|                     |                                                                                          |
|                     |  Recently live or withdrawn                                                              |
|                     |  Res. 2026-014         Issuance    Live on the site    Mon 17 Nov, 3:10 PM               |
|                     |  Budget report Q3      Report      Withdrawn           Sun 16 Nov, 9:00 AM               |
+---------------------+------------------------------------------------------------------------------------------+
```

### Home, editor

Same page with two differences: the role line reads "You are an editor: you save drafts, and a
publisher puts them on the site.", and there is no "Waiting for a publisher" box, so "Not live
yet, yours" takes the left column and "Recently live or withdrawn" moves up beside it.

```
|  Where your work is                                                                      |
|  +------------------------------------------+  +---------------------------------------+ |
|  | Not live yet, yours (2)                  |  | Recently live or withdrawn            | |
|  |------------------------------------------|  |---------------------------------------| |
|  | Library closed Friday                    |  | Res. 2026-014                         | |
|  | Notice . 2 hours ago        [Continue]   |  | Issuance . Live on the site . Mon     | |
|  |                         See all 2 ->     |  |                                       | |
|  +------------------------------------------+  +---------------------------------------+ |
```

### List view (every collection)

```
+---------------------+------------------------------------------------------------------------------------------+
| ...side menu...     |  Issuances                                         [Create new]   [View the site ->]     |
|                     |                                                                                          |
|                     |  All (42)   |   Not live yet (2)   |   Live (40)          <- slice 1, current one bold  |
|                     |                                                                                          |
|                     |  [Search by title or number ............................]  [Filters v]  [Columns v]      |
|                     |  +---+-------------------------------+----------+------+---------------------+---------+ |
|                     |  |[ ]| Title                         | Number   | Year | State               | Saved   | |
|                     |  +---+-------------------------------+----------+------+---------------------+---------+ |
|                     |  |[ ]| Res. on library hours         | 2026-015 | 2026 | Not live yet        | 2h ago  | |
|                     |  |[ ]| Res. on the USG budget        | 2026-014 | 2026 | Live, with changes  | 1d ago  | |
|                     |  |[ ]| Memo on the general assembly  | 023      | 2026 | Live on the site    | 12 Nov  | |
|                     |  +---+-------------------------------+----------+------+---------------------+---------+ |
|                     |  1-3 of 42                                                            [< Prev] [Next >]  |
+---------------------+------------------------------------------------------------------------------------------+
```

The table, search, filters, columns and paging are Payload's own. Slice 1 adds only the status
links row. The "State" wording arrives with slice 3, because "Live, with changes" needs the
same draft-next-to-live read as NEW vs CHANGED.

### Phone (360 px)

```
+--------------------------------------+
| = Home                 [+ New v]     |
+--------------------------------------+
| Good morning, Ana                    |
| You are a publisher: you can put     |
| saved work on the site.              |
|                                      |
| What do you want to do?              |
| Post a notice                        |
|   Short news for students.           |
| Add an issuance                      |
|   A resolution, memo or order.       |
| ...                                  |
|                                      |
| Waiting for a publisher (5)          |
| NEW  Res. on library hours           |
|      Issuance . 2 days               |
| [ Review                           ] |
| CHANGED  Student handbook            |
|      Page . 1 day                    |
| [ Review                           ] |
| See all 5 ->                         |
|                                      |
| Not live yet, yours (2)              |
| ...                                  |
+--------------------------------------+
```

The two boxes stack below 48rem, and buttons stretch to full width. On the list view the
status links wrap onto two lines, and Payload's table scrolls sideways inside its own box,
never the whole page.

### UI rules

1. **One set of words everywhere:** "Not live yet", "Live on the site", "Live, with changes",
   "Withdrawn". The interface never says "draft", "published" or "status" except on Payload's
   own buttons. New wording goes in `src/admin/copy.ts`.
2. **Every row says what it is and what to do next:** title, type, age, and one button
   ("Continue" for your own work, "Review" for the publisher's queue). The title is a link
   too; the button is a larger target for the same place.
3. **Counts are links and are never guessed.** Each count opens the list already filtered. If
   a count fails it shows "Couldn't count" with `role="alert"`, never 0, and the same goes for
   the home boxes, which already fail visibly.
4. **The role decides the order.** Publishers see their queue first; editors never see it.
   That already holds on the server (`canPublish` gates the query), not only in the UI.
5. **Empty boxes say what happens next:** "Nothing is waiting. Drafts that editors save show
   up here." and "You have nothing unfinished."
6. **Times:** "2 hours ago" under a week, then "Mon 17 Nov"; the full date and time sit in a
   `<time datetime>` so screen readers and hover get the exact value.
7. **Keyboard and screen reader:** the status links sit in `<nav aria-label="Show by state">`
   with `aria-current="page"` on the active one; headings go h1 (Home) then h2 per box; every
   button and link is at least 44 px tall; focus stays visible on Payload's theme.
8. **Colour:** use Payload's admin theme variables so light and dark both work. Brand orange
   appears only on "+ New", with black text (9.1:1). No status colours on their own; the word
   always carries the meaning.
9. **Not doing:** widgets, charts, drag-and-drop, bulk publish, Quick Edit (they skip the
   review drawer), and "saved by" names until the owner makes the privacy call.
10. **Later, only if asked:** one search across all types ("Find something"), and the full
    inbox view (B) behind "See all".

## 5. Known defect: blank autosave drafts

- Pages and Posts use the template autosave: `versions.drafts.autosave.interval: 100`
  (`src/collections/Pages/index.ts:153-156`; Posts at `src/collections/Posts/index.ts:253`).
  Opening "create" and leaving saves a blank draft. These show as "Untitled" in "Waiting for a
  publisher" (`index.tsx:44` falls back to `'Untitled'`).
- It is being fixed separately by turning autosave off. That fix also unblocks the
  `SaveDraftButton` override (types say it requires autosave off), so editor-only buttons on
  Pages/Posts become possible.
- The fix stops new blank drafts but does not remove existing ones. Proposed treatment: the
  waiting list and counts ignore drafts with an empty title and never published, and a
  publisher deletes the old blanks once from the "Not live yet" list (draft deletion is
  allowed one at a time). Counting them would inflate slice-1 numbers. Needs owner approval
  because it hides records from a list.
- Blank drafts are a bug, not evidence that publishers are flooded; they do not reopen the
  review-flag decision.

## UNVERIFIED claims in this note

1. The exact list URL filter shape (`?where[_status][equals]=draft`) works as a link; only the
   code path was read.
2. Whether `PublishMany` / `UnpublishMany` bulk buttons appear for editors or publishers on
   our lists.
3. Whether WordPress's toolbar has a "Visit site" link (the Toolbar doc does not say), and
   whether Payload has any built-in "view site" link (a grep of `@payloadcms/ui` found none).
4. Ghost list sorting options and a "scheduled" filter (not on the pages read).
5. That `FieldPosition` includes `'sidebar'` (the type name was seen, its values were not).
6. Effort sizes S/M/L are estimates.
7. Count query cost (about two `count` calls per list load) was not measured.
