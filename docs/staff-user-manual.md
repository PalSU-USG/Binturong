# PalSU USG Transparency Portal — Staff User Manual

This manual explains how USG staff sign in, upload official PDFs, create records, and publish them on the site.

---

## 1. Signing in and roles

Open **`/admin`** in your browser.

- **Campus Google (normal sign-in):** Click **Sign in with Google** and use your `@psu.palawan.edu.ph` account.
  - If you do not have an account yet, your first Google sign-in automatically submits an **Access request**. An Admin or Super-admin must approve it before you can enter.
- **Email and password:** Backup sign-in for administrator accounts.

### What each role can do

| Role | Can save drafts | Can publish / withdraw / schedule | Can edit menus & redirects | Can manage staff accounts | Can manage admins |
| --- | :---: | :---: | :---: | :---: | :---: |
| **Editor** | Yes | No | No | No | No |
| **Publisher** | Yes | Yes | Yes | No | No |
| **Admin** | Yes | Yes | Yes | Yes (Editors & Publishers) | No |
| **Super-admin** | Yes | Yes | Yes | Yes | Yes |

> **Important:** Nothing goes live on the public site when an Editor saves a draft. A **Publisher** (or higher) must review and publish it.

---

## 2. First-time setup (before your first record)

Before creating your first **Official issuance** or **Report**, make sure at least one **Organization** and one **Academic year** exist. If either is missing, the Dashboard shows a **"Set up before your first record"** checklist.

1. **Add who issues papers (`People & Offices → Organizations → Add new`):**
   - Example: `University Student Government`, `Student Senate`, or `Student Tribunal`.
   - Save Draft, then have a Publisher **Publish** it.
2. **Add the academic year (`Records → Academic years → Add new`):**
   - Example: `2026-2027`.
   - Save Draft, then have a Publisher **Publish** it.

---

## 3. How to upload and publish an Official Issuance
*(Executive Orders, Resolutions, Memoranda, Advisories)*

You can upload the signed PDF **directly inside the issuance form** — you do not need to visit Official documents first.

1. Go to **Records → Official issuances** (`/admin/collections/issuances`) and click **Add an issuance**.
   - A centered dialog opens over the list.
2. Fill in **Title** — the full title as printed on the document.
3. Select **Issued by** *(required before uploading the PDF)* — pick the organization that signed the document (for example, `University Student Government`).
   - Why first? The uploaded PDF is bound to that organization's storage record. Until **Issued by** is filled, the **Signed PDF** box stays locked.
4. Fill in the issuance details:
   - **Kind of issuance:** Executive Order, Resolution, Memorandum, Advisory, etc.
   - **Document number** (e.g., `023`) and **Series year** (e.g., `2026`).
   - **Academic year** (e.g., `2026-2027`).
   - Check the live citation line at the top of the form (for example, `Cited as Memorandum No. 023, s. 2026-2027`).
   - Optional: **Issuing office**, **Date issued**, **Takes effect on**, and **Short summary**.
5. Upload the **Signed PDF**:
   - Click the upload area in **Signed PDF** and pick the PDF from your computer.
   - Wait for the status to move through **Uploading → Checking → Checked and attached**.
   - You can click **Open PDF** to verify the file, or **Replace** / **Remove** if you picked the wrong file. *(You can also pick an already-uploaded PDF if it is already in Official documents.)*
6. Click **Save Draft**.
   - The issuance is now **Not live yet: only staff can see it.** Its PDF stays private and cannot be downloaded by the public while in draft.
7. **Publishing (Publisher or higher):**
   - Open the draft from **Dashboard → Waiting for a publisher** (or **Records → Official issuances**).
   - Click **Review saved revision** / **Publish**.
   - Once published, the issuance appears on the public **Archives** (and **Latest updates** for 30 days) and its signed PDF becomes publicly downloadable.

---

## 4. How to upload and publish a Report
*(Financial Reports and Accomplishment Reports)*

Reports attach a PDF from **Official documents** in two short steps:

### Step A: Upload the PDF
1. Go to **Publish → Official documents** (`/admin/collections/documents`).
2. Use the upload bar at the top:
   - Choose the **Organization** that owns the report.
   - Enter a clear **Title** (for example, `Financial Report, First Semester 2026-2027`).
   - Pick the PDF file and click **Upload and verify PDF**.
3. Wait until the document's **Upload status** shows **Ready**.
   - If it shows **Failed**, check that the file is a valid, uncorrupted PDF and upload it again.

### Step B: Create the Report
1. Go to **Records → Reports** (`/admin/collections/reports`) and click **Add new**.
2. Fill in:
   - **Report title**
   - **Organization** (and optional **Responsible offices**)
   - **Kind of report:** `Financial report` or `Accomplishment report`
   - **Period covered** (for example, `First Semester 2026-2027`), optional start/end dates, and **Academic year**
   - **Short summary** (optional)
3. Under the main document field, select the **Ready** PDF you uploaded in Step A.
4. Click **Save Draft**.
5. A **Publisher** opens the draft and publishes it. It then appears under **Transparency** on the public site.

---

## 5. How to post a News Update (`Latest update`) or Activity

### Latest update (Announcements & News)
1. From the Dashboard, click **Post a notice** (or go to **Publish → Latest update → Add new**).
2. Enter the **Headline**.
3. *(Optional)* Under **Hero Image**, click **Add new** to upload a photo (JPG/PNG/WebP) or **Choose from existing** to reuse one from **Site → Media**.
4. Write the body text in the editor.
5. *(Optional)* In the right sidebar, set **Date shown to readers** and **Authors**.
6. Click **Save Draft**. *(Auto-save is intentionally off so blank forms never clutter the review queue.)*
7. A **Publisher** reviews the draft and clicks **Publish changes** (or schedules a publish date).

### General Plan of Activities
1. Go to **Publish → General plan of activities → Add new**.
2. Enter the activity title, dates, details, and optional links.
3. Click **Save Draft**, then have a **Publisher** publish it.

---

## 6. Updating People, Offices, and Organizations

- **People (`People & Offices → People`):**
  - Enter **Full name**, optional **Official email** *(visible to signed-in staff only, never shown on the public site)*, **Positions held** (Office, Position, Started on, Ended on, Academic year), optional **Links**, and optional **Profile photo**.
- **Offices (`People & Offices → Offices`):**
  - Used for the organizational chart and issuing offices.
- All changes follow the same **Save Draft → Publisher publishes** flow.

---

## 7. Managing Staff Accounts (Admin & Super-admin)

Open **Manage → Site management** (`/admin/site-management`):

- **Approve someone who tried to sign in with Google:** Click **Access requests**, then choose **Approve as Editor** or **Approve as Publisher** (or **Dismiss**).
- **Pre-invite staff by campus email:** Click **Invite by email**, enter their `@psu.palawan.edu.ph` address, name, and role, and click **Create account**. They can then sign in immediately with Google.
- **Check failed PDFs:** The **Needs attention** card lists any uploaded PDFs whose verification failed.
- **Tools:** View configured **Record types**, inspect the **Search index** (Super-admin), or manage **Redirects**.

---

## 8. Fixing mistakes & troubleshooting

- **Mistake in a live record:** Open the record, edit it, and click **Save Draft**. The live public version stays unchanged until a **Publisher** publishes the updated revision.
- **Take down a live record:** A **Publisher** opens the record and uses the **Withdraw** action (published records cannot be hard-deleted so institutional history stays intact).
- **"Signed PDF" says *"First, fill in 'Issued by' above"*:** Select an **Organization** in the **Issued by** field first; the upload box unlocks immediately.
- **PDF upload fails or stays stuck:** Confirm the file is a valid PDF (not a renamed image or password-protected file) and retry.
- **"This account is disabled":** Ask a USG Admin or Super-admin to re-enable your account under **Accounts**.
