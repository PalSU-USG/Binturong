# Production Demo Content Removal Plan — Binturong (PalSU USG)

**Target:** Production (`https://binturong-xi.vercel.app`) on Singapore Supabase (`otmnjddcjuczsbrxfzta`, `ap-southeast-1`)
**Preview (untouched):** `https://binturong-preview.vercel.app` (`ntzwpcnsjpijfhrgvvin`)

## Constraints to Respect
- **No hard-deleting published content:** Pages and Posts must be withdrawn to draft before deletion.
- **No bulk deletion:** Delete drafts one record at a time (server enforces single-record draft deletion).
- **Reference guards:** `Organizations` and `Offices` cannot be withdrawn or deleted while `Activities`, `Issuances`, `Reports`, or `People` still reference them. Always delete **leaf → parent**.
- **Static brand assets are safe:** `usg-emblem.png`, `palsu-seal.png`, and `campus-gate.png` live in `binturong-open-usg/public/brand/` in Git, not in CMS `Media`.
- **Automatic cache refresh:** Every publish, withdraw, delete, and Header/Footer save automatically invalidates ISR CDN caches (`/` and `/government/*`).

---

## Phase 1: Backup Snapshot (Rollback Point)
Before removing any record, take a fresh read-only dump of `otmnjddcjuczsbrxfzta`:

```powershell
$SG_DB = "postgresql://postgres.otmnjddcjuczsbrxfzta:<SG_PASSWORD>@<SG_POOLER_HOST>:5432/postgres"
$BACKUP_DIR = "C:\Users\Hawksprey\Desktop\binturong-backup"
New-Item -ItemType Directory -Force -Path $BACKUP_DIR | Out-Null

docker run --rm -v "${BACKUP_DIR}:/backup" public.ecr.aws/supabase/postgres:17.11.0.003 `
  pg_dump "$SG_DB" --schema=public --format=custom --no-owner --no-privileges `
  --file=/backup/binturong-sg-pre-cleanup.dump
```

*(Delete old Seoul dumps from `C:\Users\Hawksprey\Desktop\binturong-backup` once the SG backup is verified non-zero.)*

---

## Phase 2: Inventory & Replacements
In Payload Admin (`https://binturong-xi.vercel.app/admin`), review and separate:

- **Keep:**
  - Real `Users` (especially your `super_admin` account)
  - Real `Academic Years`, `Organizations`, `Offices`, `People` already entered for PalSU USG
  - Real USG announcements, issuances, reports, and activities
- **Remove:**
  - Inherited Payload website-template `Pages`, `Posts`, `Categories`, `Media`, `Redirects`, `Forms`
  - Synthetic/demo `Activities`, `Issuances`, `Reports`, `Documents`, `People`, `Offices`, `Organizations`
  - Test `Access Requests` and non-staff test `Users`

**Before deleting demo pages:**
1. Update **`Header`** and **`Footer`** globals so no navigation link points to a demo page/post you are about to remove.
2. Prepare at least one real USG announcement/update (or real office/org entries) so the homepage isn't bare right after cleanup.

---

## Phase 3: Dependency-Ordered Removal (Leaf → Parent)
For every published demo record: **Withdraw (revert to draft) → then Delete draft**.

1. **Leaf content first:**
   - Demo `Posts`
   - Demo `Pages`
   - Demo `Activities`
   - Demo `Issuances`
   - Demo `Reports`
   - Demo `Documents` (orphaned/demo PDFs)
2. **Directory / parent records next:**
   - Demo `People`
   - Demo `Offices`
   - Demo `Organizations`
   - Synthetic `Academic Years` (if any)
3. **Supporting records last:**
   - Unused demo `Categories`
   - Demo `Redirects` / `Forms`
   - Unused demo `Media` uploads (verify no remaining real post/page references them first)
   - Test `Access Requests` / synthetic `Users`

---

## Phase 4: Verification (Anonymous / Incognito)
Open an incognito window and verify:
- [ ] `/` (Home): no demo titles/posts/activities; live USG branding intact; `X-Vercel-Cache: HIT`.
- [ ] `/posts`, `/archives`, `/transparency`, `/government`, `/government/offices`, `/government/organizational-chart`, `/government/participating-csgs`: no demo records; clean empty states where no real records exist yet.
- [ ] `/search` and `/advanced-search`: searching demo keywords returns 0 hits.
- [ ] `/sitemap.xml` and `/posts-sitemap.xml`: no deleted demo slugs remain.
- [ ] Every Header and Footer link resolves with HTTP `200` (no 404s).
- [ ] `/admin` Google SSO sign-in works cleanly via `otmnjddcjuczsbrxfzta.supabase.co`.

---

## Phase 5: Cleanup
- Once verified, delete `C:\Users\Hawksprey\Desktop\binturong-backup\binturong-sg-pre-cleanup.dump` (contains production DB data) or move it to encrypted private storage.
