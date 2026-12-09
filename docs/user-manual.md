# Binturong User Manual

**PSU-USG Website and Content Administration**

| | |
| --- | --- |
| Application | Binturong, the Palawan State University University Student Government (PSU-USG) website |
| Document version | 1.0 |
| Prepared | 9 December 2026 |
| Supported application version | 1.0.0 |
| Audience | Public visitors, staff editors, publishers, administrators, and super administrators |

> This manual documents features verified in the application source. It does not document unfinished, unavailable, or internal developer-only behavior. Screenshot placeholders mark images to capture later; no fake screenshots are included.

## Table of contents

1. Introduction
2. Getting started
3. User roles and permissions
4. Feature guides
5. Common workflows
6. Account and profile management
7. Troubleshooting
8. Frequently asked questions
9. Glossary
10. Conclusion
11. Documentation coverage and known gaps

---

## 1. Introduction

### 1.1 Application overview

Binturong is the official public website and content management system of the PSU-USG. The public site presents updates, official issuances, reports, activities, government records, people, offices, archives, and transparency pages. Staff use the administration area at `/admin` to create, review, and publish that content.

The system combines:

- A public website for students and the general public.
- A staff administration area for content and account management.
- A review and publication workflow that keeps unpublished drafts away from the public.
- Private storage and controlled delivery for official documents.
- Search across published updates, issuances, and reports.

### 1.2 Purpose and objectives

The application exists to:

- Publish timely USG announcements and activities.
- Preserve official records with their metadata and source files.
- Make financial and accomplishment reports discoverable.
- Present the organizational structure, offices, and people of the USG and participating CSGs.
- Give staff a controlled workflow for drafts, review, publication, withdrawal, and restoration.
- Protect private files and staff-only information.

### 1.3 Intended users

- **Public visitors** who read published content, browse records, search, and download public documents.
- **Editors** who prepare drafts.
- **Publishers** who review and publish, withdraw, restore, or schedule records.
- **Administrators** who manage staff accounts and advanced site settings.
- **Super administrators** who manage the highest-level settings and accounts.

### 1.4 Key features

- Public home page, posts, activities, government pages, archives, and transparency pages.
- Standalone content pages addressed by their web address ending.
- Search and an advanced search page.
- Official issuances and reports with attached PDFs.
- People, offices, organizations, and academic-year records.
- Profile pictures and contact links for people.
- Organizational chart by organization with people cards.
- Media library and document uploads.
- Forms and stored form submissions.
- Redirects.
- Staff accounts, roles, access requests, Google sign-in, and password reset.
- Draft, review, publish, schedule, withdraw, and restore workflow.
- Light and dark themes.

### 1.5 System requirements

- A current web browser with JavaScript enabled for the administration area.
- An internet connection.
- A PDF viewer for official documents.
- For staff: an active account, plus either a campus Google account (when Google sign-in is configured) or an email address and password.
- No installation is required.

---

## 2. Getting started

### 2.1 Accessing the public site

Open the site address in a browser. The main areas are:

| Area | Address |
| --- | --- |
| Home | `/` |
| Latest updates | `/posts` |
| Activities | `/activities` |
| Government | `/government` |
| Organizational chart | `/government/organizational-chart` |
| Offices | `/government/offices` |
| Participating CSGs | `/government/participating-csgs` |
| Transparency | `/transparency` |
| Financial reports | `/transparency/financial-reports` |
| Accomplishment reports | `/transparency/accomplishment-reports` |
| Archives | `/archives` |
| Search | `/search` |
| Advanced search | `/advanced-search` |
| Standalone page | `/{web-address-ending}` |

### 2.2 Accessing the administration area

1. Open `/admin`.
2. Choose one of the available sign-in methods:
   - **Sign in with Google**, when configured. Use your verified campus Google account.
   - **Email and password**, for local staff accounts.
3. If you do not have an account, sign in with Google once. The site may record an access request for an administrator to review.
4. If your account is disabled, you cannot sign in. Ask a USG administrator to re-enable it.

![Figure 1: Login page](user-manual-screenshots/01-admin-login.png)

### 2.3 Forgot password

1. On the login page, choose **Forgot password**.
2. Enter the email address of your staff account.
3. Submit the request.
4. Open the reset link in the email and set a new password.

Notes:

- Google sign-in users should use Google first. Resetting a local password creates a separate password login path.
- Email delivery requires the site's email provider to be configured. If no message arrives, check spam, then ask an administrator.
- Requests are rate limited, so wait briefly before trying again.

### 2.4 First-time use

- An account must exist and be active before you can enter the administration area.
- Your role determines what you can see and do.
- Start by checking the dashboard and your account details.
- Do not share your account or password.

### 2.5 Navigating the dashboard

After signing in, the dashboard gives an overview and a summary of recent changes. Use it to orient yourself, then open a collection or global from the sidebar.

![Figure 2: Dashboard](user-manual-screenshots/02-admin-dashboard.png)

### 2.6 Understanding the interface

- **Top bar:** menu toggle, current location, account link, and theme control.
- **Sidebar:** grouped navigation for collections and globals.
- **Main area:** lists, search, filters, columns, and documents.
- **Document controls:** Save draft, Review saved revision, Publish reviewed revision, Withdraw, Restore, and Schedule, depending on your role and the record state.
- **Sidebar fields:** relationships, dates, authors, address, and history.
- **Status:** a record is either a draft (not live) or published (live on the site).
- **Theme control:** switches between light and dark.

![Figure 3: People collection list](user-manual-screenshots/03-people-list.png)
![Figure 4: Person edit view](user-manual-screenshots/04-person-edit.png)

---

## 3. User roles and permissions

Roles are ordered from least to most privileged. A higher role includes the abilities of the roles below it, except where account-management rules are more specific.

| Role | Typical responsibility | Main access | Restrictions |
| --- | --- | --- | --- |
| Public visitor | Read and search the site | Published content, public documents, forms | Cannot see drafts or staff-only data |
| Editor | Prepare content | Create and update drafts, upload allowed media, save individual drafts | Cannot publish, withdraw, restore, schedule, or manage accounts |
| Publisher | Review and publish content | Everything an editor can do, plus review saved revisions, publish, withdraw, restore, schedule, and manage top menu and footer content | Cannot manage staff accounts |
| Administrator | Manage staff and advanced settings | Everything a publisher can do, plus invite and manage editors and publishers, access requests, forms, redirects | Cannot manage admin or super-admin accounts, search, or form submissions |
| Super administrator | Full control | Everything, including admin and super-admin accounts, search, form submissions, and lowest-level settings | Must keep at least one active super administrator |

### 3.1 Account-management rules

- Only administrators and super administrators can invite or manage staff.
- An administrator can manage **editors** and **publishers**.
- A super administrator can manage **administrators** and **super administrators**.
- The system prevents removing, disabling, or demoting the last active super administrator.
- Access requests are reviewed under **Accounts**.

### 3.2 Role-based visibility

Some areas are hidden below a minimum role. If you cannot see an item, you likely do not have the required role.

| Area | Minimum role |
| --- | --- |
| Top menu and Bottom links | Publisher |
| Staff accounts | Administrator |
| Forms and Redirects | Administrator |
| Form submissions and Search | Super administrator |

---

## 4. Feature guides

### 4.1 Dashboard

**What it does:** Shows an overview and a summary of recent changes.

**Where:** `/admin`

**How to use it:**

1. Sign in.
2. Read the overview.
3. Open a recent item or use the sidebar to go to a collection.

**What you see:** Summary information and recent activity. The dashboard is a starting point, not the place where documents are edited.

### 4.2 Pages

**What it does:** Creates standalone public pages such as About, Contact, or Student Services. A published page is served at `/{web-address-ending}`.

**Where:** Publish group, **Pages**.

**What you see:** A list of pages, with search, filters, columns, and status. Opening a page shows the title, hero, content blocks, search and sharing fields, address, and publication controls.

**How to create a page:**

1. Open **Pages** and choose **Add new**.
2. Enter a clear **Page title**.
3. Add the hero and the content blocks you need. Available blocks include Content, Media, Call to action, Archive, and Form.
4. Open **Search and sharing** and complete the title, description, and image if needed.
5. Open **Address and history** and check the **Web address ending**.
6. Choose **Save draft**.
7. Choose **Review saved revision**, then **Publish reviewed revision**.

**Required information:** A title, usable content, a unique web address ending, and a valid publication state.

**Expected result:** The page is live at its address after publication.

**Notes:**

- Pages do not appear in the menu automatically. Add them to the **Top menu** global if you want them linked.
- The home page **Student services** section reads the Top menu item whose section identity is `Student services` and lists its section links. Creating a Page alone does not fill that section.
- The published web address is treated as permanent. Correct a published address with a redirect, not by silently changing it.

![Figure 5: Office edit view](user-manual-screenshots/06-office-edit.png)

### 4.3 Posts

**What it does:** Publishes editorial updates and announcements. Posts appear in Latest updates, the home page, and search.

**Where:** Publish group, **Posts**.

**How to create a post:**

1. Open **Posts** and choose **Add new**.
2. Enter the title.
3. Write the notice or content.
4. Add a hero image if useful.
5. In the sidebar, set **Related posts**, **Topics**, **Date shown to readers**, and **Authors** as needed.
6. Check **Address and history** for the web address ending.
7. **Save draft**, then review and publish.

**Validation notes:**

- Authors are staff accounts. They are shown publicly by name.
- A published address cannot be silently replaced.
- The date shown to readers can be left empty; the site then uses the publication day.

### 4.4 Activities

**What it does:** Publishes events and programs. Activities appear on `/activities`, the home page when upcoming, and can be related to other records.

**Where:** Publish group, **Activities**.

**How to create an activity:**

1. Open **Activities** and choose **Add new**.
2. Enter the title and details.
3. Set the event date and the organization.
4. Add an academic year if relevant.
5. Add any related content or media.
6. **Save draft**, review, and publish.

**Notes:** The organization must be published before the activity can be published.

### 4.5 Documents

**What it does:** Stores official files, primarily PDFs, that are attached to issuances and reports.

**Where:** Publish group, **Documents**.

**How to upload a document:**

1. Open **Documents** and choose **Add new**.
2. Select the file.
3. Complete the required metadata, including the organization where requested.
4. Save the record.
5. Wait for the file checks to finish. The system verifies the PDF content and records its type, size, and checksum.

**Notes:**

- Documents are stored privately and delivered through controlled links.
- A document that fails validation cannot be attached as an official file.
- Documents are not public search results. They are reached through the record that publishes them.

### 4.6 Issuances

**What it does:** Publishes official issuances such as executive orders, memoranda, acts, resolutions, and advisories.

**Where:** Records group, **Issuances**.

**How to create an issuance:**

1. Open **Issuances** and choose **Add new**.
2. Enter the title.
3. Choose the type: Executive order, Memorandum, Act, Resolution, or Advisory.
4. Enter the document number and summary.
5. Choose the issuing organization and issuing office.
6. Choose the academic year if relevant.
7. Attach the main document and any attachments.
8. Add related records if useful.
9. **Save draft**, review, and publish.

**Public result:** The issuance appears in the Archives area, on its detail page at `/issuances/{web-address-ending}`, and in search when published and indexed.

**Validation notes:** The organization and any referenced office or document must be published or otherwise valid. The main document must be a checked official file.

### 4.7 Reports

**What it does:** Publishes financial and accomplishment reports.

**Where:** Records group, **Reports**.

**How to create a report:**

1. Open **Reports** and choose **Add new**.
2. Enter the **Report title**.
3. Choose **Issued by** (organization).
4. Choose **Kind of report**: Financial report or Accomplishment report.
5. Enter the **Period covered**, for example `First Semester 2026-2027`.
6. Optionally set the period start and end dates, academic year, short summary, and edition note.
7. Upload the **Report PDF** and any extra files.
8. Add related items if useful.
9. **Save draft**, review, and publish.

**Public result:**

- Financial reports appear at `/transparency/financial-reports`.
- Accomplishment reports appear at `/transparency/accomplishment-reports`.
- Each report has a detail page at `/reports/{web-address-ending}`.
- Published reports also appear in search and Latest updates.

**If it does not appear:** Confirm the status is published, the kind is correct, the web address ending is not empty, and the organization and academic year are published.

### 4.8 Academic Years

**What it does:** Groups records, terms, and posts by school year.

**Where:** Records group, **Academic years**.

**How to create an academic year:**

1. Open **Academic years** and choose **Add new**.
2. Enter the label, for example `2026-2027`.
3. Set the start date and end date.
4. **Save draft**, review, and publish.

**Validation notes:**

- The start date must be before the end date.
- The date range must be unique. If an overlapping year already exists, choose the existing one instead of creating a duplicate.

### 4.9 People

**What it does:** Manages officials and members shown on the site.

**Where:** People & Offices group, **People**.

**How to create a person:**

1. Open **People** and choose **Add new**.
2. Enter the **Full name**.
3. Enter the **Corporate email** if there is an official address. It is now shown publicly on published people.
4. Add one or more **Positions held** rows:
   - Office
   - Position
   - Started on
   - Ended on
   - Academic year
5. Add social links with a label and URL.
6. Upload the required profile picture. Accepted formats are JPEG, PNG, and WebP, up to 5 MB.
7. Check the **Web address ending** in Address and history.
8. **Save draft**, review, and publish.

**Validation notes:**

- The office and academic year referenced by a term must be published before the person can be published.
- The profile picture must be a valid image and within the size limit.
- The web address ending must be unique and present.

**Public result:** Published people appear in their organization's organizational chart page as profile cards. There is no separate public person detail page.

![Figure 6: Person profile cards on the organizational chart](user-manual-screenshots/25-org-chart-people.png)

### 4.10 Offices

**What it does:** Manages offices and bodies of the student government.

**Where:** People & Offices group, **Offices**.

**How to create an office:**

1. Open **Offices** and choose **Add new**.
2. Enter the **Office name**.
3. Choose the **Organization**.
4. Optionally choose **Part of office** (the parent office) and the **Branch** (executive, legislative, or judicial).
5. **Save draft**, review, and publish.

**Validation notes:**

- An office cannot be its own parent.
- Parent chains cannot form a cycle.
- A parent office must belong to the same organization, in both saved and draft states.
- The parent picker hides the office itself and offices from other organizations.

### 4.11 Organizations

**What it does:** Manages organizations such as the USG and participating CSGs.

**Where:** People & Offices group, **Organizations**.

**How to create an organization:**

1. Open **Organizations** and choose **Add new**.
2. Enter the name.
3. Choose the kind (USG or CSG).
4. For a CSG, mark whether it is participating.
5. Check the web address ending.
6. **Save draft**, review, and publish.

**Notes:** A non-participating CSG is not presented as participating on public pages. The organization must be published before dependent offices, people, activities, or reports can be published.

### 4.12 Media

**What it does:** Stores images and other media used by pages, posts, people, and the site.

**Where:** Site group, **Media**.

**How to use it:** Upload a file, add useful alternative text, and save. Reuse existing media instead of uploading duplicates. Alternative text should describe the image for people who cannot see it.

### 4.13 Categories (Topics)

**What it does:** Groups posts by topic. The interface uses **Topics**; the underlying collection is Categories.

**Where:** Site group, **Categories**.

**How to use it:** Create a topic, optionally under a parent topic, and assign it to posts. Do not treat it as a tag system.

### 4.14 Top menu (Header)

**What it does:** Controls the main navigation and the section links shown on the home page.

**Where:** Site group, **Top menu**. Requires publisher or higher.

**How to add an item:**

1. Open **Top menu**.
2. Add a menu item with a label and destination.
3. Set the **Section identity** when the item represents a named section.
4. Add **Section links** for the pages shown under that section.
5. Save or publish the global.

**Important:** The home page Student services section lists the children of the Top menu item whose section identity is `Student services`. It does not read the Pages collection directly.

### 4.15 Bottom links (Footer)

**What it does:** Controls the links in the site footer.

**Where:** Site group, **Bottom links**. Requires publisher or higher.

### 4.16 Accounts

**What it does:** Manages staff accounts.

**Where:** Accounts group, **Accounts**.

**Who can use it:** Administrators and super administrators, with the limits described in section 3.

**Common actions:**

- Invite a Google staff account with an email, name, and role.
- Create or edit an account.
- Change a role within your authority.
- Disable or enable an account.
- Delete an account when allowed.

**Notes:** You cannot disable or demote the last active super administrator. An administrator cannot manage another administrator or super administrator.

### 4.17 Access requests

**What it does:** Stores requests from people who signed in with Google but did not have an active staff account.

**Where:** Accounts group, **Access requests**.

**How to use it:** Open a request, verify the person and the campus email, then create or enable the appropriate account if authorized. Do not approve an identity you cannot verify.

### 4.18 Forms and form submissions

**What it does:** The Forms area builds public forms. Form submissions stores responses.

**Where:** Advanced group, **Forms** (administrator or higher) and **Form submissions** (super administrator).

**How to use it:**

1. Create a form with a title and fields.
2. Choose confirmation behavior, such as an on-page message or a redirect.
3. Attach the form to a page with the Form block.
4. Review responses under **Form submissions**.

**Notes:** Payment fields are not enabled. Do not promise payment collection in a form.

### 4.19 Redirects

**What it does:** Sends an old address to a new one.

**Where:** Advanced group, **Redirects** (administrator or higher).

**How to use it:** Create a redirect from the old path to the new path, choose the redirect type, and save. Test the old address afterward. Avoid pointing redirects at each other in a loop.

### 4.20 Search

**What it does:** The public search index for published updates, issuances, and reports.

**Where:** Advanced group, **Search** (super administrator). Public search is at `/search` and `/advanced-search`.

**How to use it:** If a published record is missing from search, open the Search area and reindex the affected collection. Search only contains content that is published and readable by the public.

**Search behavior:** Matching is case-insensitive text matching across title, document number, summary, and related text. It is not a web search engine. It does not offer typo correction or relevance scoring beyond the current order.

### 4.21 Publication workflow

Domain records use a reviewed publication workflow.

1. Edit the record.
2. **Save draft**.
3. Choose **Review saved revision**.
4. Read the saved content in the review drawer.
5. Choose **Publish reviewed revision**.
6. Confirm that the record shows as live.

Other actions:

- **Withdraw:** removes a published record from public view while retaining it.
- **Restore:** restores a saved historical version.
- **Schedule publication or withdrawal:** queues the change for a future date and time.
- **Cancel a scheduled change:** in the review drawer under Scheduled changes.

Rules:

- You need publisher access or higher to publish, withdraw, restore, or schedule.
- A revision must be reviewed before it is published.
- If the revision changed after review, review it again.
- The published web address is permanent. Use a redirect for corrections.
- Referenced records must be published first.
- Saving a draft does not publish it.

![Figure 7: Review saved revision drawer](user-manual-screenshots/26-review-drawer.png)

---

## 5. Common workflows

### 5.1 Sign in and start work

1. Go to `/admin`.
2. Sign in with Google or email and password.
3. Check the dashboard.
4. Open the collection you need from the sidebar.

### 5.2 Create and publish a post

1. Open **Posts**, then **Add new**.
2. Enter the title and content.
3. Add topics, authors, related posts, and a date if needed.
4. Check the web address ending.
5. **Save draft**.
6. **Review saved revision**.
7. **Publish reviewed revision**.

### 5.3 Publish a record that depends on other records

Publish dependencies first, in this order when applicable:

1. Organization
2. Office
3. Academic year
4. Person, activity, issuance, or report

If a dependency is still a draft, the dependent record fails with a field error such as `Organization: Publish the referenced record before using it here.`

### 5.4 Schedule a publication

1. Complete the record and save the draft.
2. Review the saved revision.
3. Choose a future date and time under Schedule this reviewed change.
4. Confirm the schedule.
5. Check Scheduled changes to verify or cancel it.

A date in the past is rejected. Choose a future time.

### 5.5 Withdraw and restore

1. Open the published record.
2. Review the current saved revision.
3. Choose Review withdrawal for a withdrawal, or select a saved version to restore.
4. Confirm the action.
5. Verify the public page no longer shows the record, or shows the restored version.

### 5.6 Upload a PDF and attach it

1. Open **Documents**, then **Add new**.
2. Upload the PDF and complete its metadata.
3. Save and wait for the checks.
4. Open the issuance or report that needs it.
5. Choose the checked document in the main document field.
6. Save, review, and publish.

### 5.7 Add a person with a position

1. Publish the office and academic year first.
2. Open **People**, then **Add new**.
3. Enter the name and corporate email.
4. Add a Positions held row with the office, position, dates, and academic year.
5. Add social links and a profile picture.
6. Check the web address ending.
7. Save draft, review, and publish.

### 5.8 Build a page and link it in the menu

1. Create and publish the Page.
2. Open **Top menu**.
3. Find or create the section item.
4. Add a section link pointing to the page.
5. Save or publish the menu.
6. Open the public page and click the new link.

### 5.9 Manage a staff account

1. Open **Accounts**.
2. Find the person or invite a Google staff account.
3. Assign the least role that lets them do their work.
4. Save.
5. Ask them to sign in.

### 5.10 Reindex search

1. Open **Search** as a super administrator.
2. Choose the affected collections.
3. Confirm the reindex.
4. Wait for completion.
5. Search again on the public site.

### 5.11 Submit a public form

1. Open the page containing the form.
2. Complete every required field.
3. Submit.
4. Read the confirmation message or follow the redirect.

---

## 6. Account and profile management

Every staff member has an account. Account fields include name, email, role, disabled status, and authentication history.

You can:

- Sign in with Google when configured.
- Use email and password for a local account.
- Request a password reset.
- Change your own password through the account area when allowed.
- Switch the interface theme.
- Log out.

Administrators can manage other staff accounts within their authority. They cannot see or change passwords, and they cannot remove the last active super administrator.

Access requests are not accounts. They are reviewed before an account is created or enabled.

---

## 7. Troubleshooting

| Problem | Likely cause | What to do |
| --- | --- | --- |
| Cannot sign in | Wrong email or password | Check the address, retry, or use Forgot password |
| Cannot sign in with Google | Not a verified campus account, or the domain is not allowed | Use your official campus Google account |
| Account disabled | An administrator disabled it | Contact a USG administrator |
| Access request pending | No active account yet | Wait for review under Access requests |
| Forgot-password email not received | Email delivery is not configured, or it went to spam | Check spam, try Google sign-in, or contact an administrator |
| Session expired | Inactivity or a token limit | Sign in again |
| Cannot publish | No publisher role | Ask a publisher or administrator |
| `Organization: Publish the referenced record...` | The referenced organization is a draft | Publish the organization first |
| `Office: Publish the referenced record...` | The office is a draft | Publish the office first |
| `Academic year: Publish the referenced record...` | The academic year is a draft | Publish the academic year first |
| The published revision changed | Someone saved after your review | Review the saved revision again |
| Slug required | Web address ending is empty | Fill it in and save |
| Slug already used | Another record or draft has it | Choose a unique ending |
| Published slug is permanent | You changed a published address | Use a redirect for corrections |
| Academic year duplicate | The date range already exists | Choose the existing year |
| Office parent invalid | Self-parent, cycle, or different organization | Choose a valid parent in the same organization |
| Upload rejected | Wrong file type, too large, or failed checks | Use a supported PDF or image and retry |
| Page not showing | Draft, wrong slug, or no menu link | Check status, address, and Top menu |
| Student services section empty | No Top menu section links | Add children under the `Student services` section |
| Search result missing | Not reindexed, or not published | Reindex the collection |
| Redirect not working | Wrong path or a loop | Correct the from and to paths |
| Cannot delete a record | It is referenced by retained content or history | Withdraw it or remove references deliberately |
| 403 or not found | Not signed in, insufficient role, or unpublished record | Check your account and the record status |
| Mobile admin sidebar will not open | Unresolved in this documentation pass | Report the exact width and a screenshot to an administrator |

---

## 8. Frequently asked questions

**What is the difference between a Post and a Page?**
A Post is an editorial update that appears in Latest updates and search. A Page is a standalone destination such as About, Contact, or Student Services.

**Why did my published Page not appear on the home page?**
The home page does not list every Page. Link it from the Top menu, or add it to the relevant section links.

**Why is the Student services section empty?**
It reads the Top menu `Student services` section and its children. Add section links there.

**Where do Accomplishment Reports appear?**
At `/transparency/accomplishment-reports` and on each report detail page at `/reports/{web-address-ending}`. Create them under Reports with kind `Accomplishment report`.

**Why can I not see Search or Form submissions?**
They require super-administrator access.

**Why can I not publish?**
You may have editor access only, or a referenced record may still be a draft. Review the field error.

**Why is a corporate email public now?**
The site was configured to show official corporate email on published people. Do not enter a personal address there.

**What is a Term?**
A term is one period a person held an office, with a position, dates, and an optional academic year.

**Can I change a published URL?**
The published address is treated as permanent. Create a redirect for a correction.

**Do drafts appear on the public site?**
No. Public readers see published records only.

**How do I reset my password?**
Use Forgot password on the login page. Google users may use Google sign-in instead.

**Why does Google sign-in fail?**
The account may not be verified, the domain may not be allowed, or your staff account may be disabled.

**Can I delete a published record?**
Usually no. Published records are withdrawn instead. Draft-only records may be deleted when unreferenced.

**How do I know a save worked?**
Wait for the success message and check that the record's last saved time changed.

**Why is my document not in search?**
Documents are private and are not indexed. Search covers published updates, issuances, and reports.

---

## 9. Glossary

- **Access request:** A request from a Google user who does not yet have an active staff account.
- **Account:** A staff login record with name, email, role, and status.
- **Active account:** An enabled account with at least editor access.
- **Administrator (admin):** A role that manages staff and some advanced settings.
- **Advanced search:** A search page with content type, title-only, posted-by, date range, and order controls.
- **Archive:** The public area for executive, legislative, and judicial records.
- **Block:** A content component placed in a Page layout, such as Content, Media, Form, or Archive.
- **Category / Topic:** A subject label for posts. The interface calls it Topics.
- **Corporate email:** An official institutional email address. It is not a personal address.
- **Document:** A stored official file, usually a PDF, used as an issuance or report attachment.
- **Draft:** A saved record that is not live to the public.
- **Editor:** A staff role that prepares drafts.
- **Form submission:** A stored response to a public form.
- **Global:** A site-wide settings area such as Top menu or Bottom links.
- **Issuance:** An official USG record such as an executive order, memorandum, act, resolution, or advisory.
- **Media:** An uploaded image or file used by content.
- **Office:** An organizational unit or body that a person may hold.
- **Organization:** A USG or CSG entity.
- **Page:** A standalone public destination at a web address ending.
- **Payload:** The content management system underlying the admin area.
- **Person:** An official or member with positions, terms, contact links, and a profile picture.
- **Post:** An editorial update or announcement.
- **Publisher:** A staff role that can publish, withdraw, restore, and schedule.
- **Publish:** Make a reviewed record live to the public.
- **Redirect:** A rule that sends an old address to a new one.
- **Report:** A financial or accomplishment record with a PDF.
- **Restore:** Bring a saved historical version back.
- **Revision / Version:** A saved snapshot of a record.
- **Role:** The permission level of an account.
- **Search index:** The stored searchable copy of published records.
- **Slug / Web address ending:** The final part of a public URL.
- **Super administrator:** The highest staff role.
- **Term:** One period a person held an office.
- **Withdraw:** Remove a published record from public view while keeping it.

---

## 10. Conclusion

Use the least access you need, keep drafts clear, and publish dependencies before the records that use them. Always check the public address after publishing. When something does not appear, verify the status, the web address ending, the menu link, and the publication state of referenced records. Ask an administrator for access or a reindex when the cause is outside your role.

---

## 11. Documentation coverage and known gaps

### Documented features

Pages, Posts, Activities, Documents, Issuances, Reports, Academic years, People, Offices, Organizations, Media, Categories (Topics), Top menu, Bottom links, Accounts, Access requests, Forms, Form submissions, Redirects, Search, publication workflow, public site, search, advanced search, organizational chart, people profile cards, authentication, password reset, and themes.

### Excluded because incomplete or unavailable

- XenForo-style media, albums, profile posts, direct messages, and tags: not part of this application.
- Payment collection in forms: disabled.
- Person detail pages: not implemented.
- A fully verified mobile admin navigation fix: not established.
- Search relevance ranking, typo tolerance, and full-text ranking: not implemented.
- Public access to private documents: intentionally not provided.

### Known documentation gaps

- Screenshots were captured from the local development instance on 9 December 2026. Re-capture them if the interface changes before publication.
- The production site address is not established in this manual; deployment configuration determines it.
- Email delivery for password reset requires provider credentials that were not supplied.
- Some role boundaries are documented from access configuration and should be confirmed by the site owner.
- The mobile admin sidebar issue is recorded as unresolved, not documented as fixed.

### Generated files

- `docs/user-manual.md`

### Google Docs

The original walkthrough draft is preserved at `docs/user-manual-original-draft.md`. The Google Doc holds the verified manual and the screenshot gallery.

---

## Appendix A. Screenshot index

All screenshots are stored in `docs/user-manual-screenshots/`.

| File | Page |
| --- | --- |
| `01-admin-login.png` | Admin login |
| `02-admin-dashboard.png` | Dashboard |
| `03-people-list.png` | People list |
| `04-person-edit.png` | Person edit view |
| `05-offices-list.png` | Offices list |
| `06-office-edit.png` | Office edit view |
| `07-organizations-list.png` | Organizations list |
| `08-academic-years-list.png` | Academic years list |
| `09-issuances-list.png` | Issuances list |
| `10-reports-list.png` | Reports list |
| `11-pages-list.png` | Pages list |
| `12-posts-list.png` | Posts list |
| `13-activities-list.png` | Activities list |
| `14-documents-list.png` | Documents list |
| `15-media-list.png` | Media list |
| `16-categories-list.png` | Categories (Topics) list |
| `17-users-list.png` | Accounts list |
| `18-access-requests-list.png` | Access requests list |
| `19-forms-list.png` | Forms list |
| `20-form-submissions-list.png` | Form submissions list |
| `21-redirects-list.png` | Redirects list |
| `22-search-list.png` | Search list |
| `23-top-menu.png` | Top menu global |
| `24-bottom-links.png` | Bottom links global |
| `25-org-chart-people.png` | Public organizational chart people cards |
| `26-review-drawer.png` | Review saved revision drawer |
