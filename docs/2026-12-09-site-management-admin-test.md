# Site management admin test

**Date:** 2026-12-09
**Surface:** Site management (`/admin/site-management`, custom admin view)
**Session:** signed-in shared Playwright browser (super-admin)

| Feature | Status | Evidence |
| --- | --- | --- |
| Page load | Completed | `Site management` rendered with Accounts, Needs attention, and Tools sections; no error alert |
| Accounts table | Completed | 3 account rows listed with name, email, role, and status columns (emails not recorded here) |
| Needs attention | Completed | Showed `Every uploaded PDF passed its check.` (no failed documents) |
| Role help popover | Completed | `What can each role do?` button toggled `aria-expanded` true/false and showed the four role definitions (Editor, Publisher, Admin, Super-admin); second click closed it |
| Access requests modal | Completed | Opened with `No pending access requests...` empty state and closed via Close dialog. No approve/dismiss actions were taken (none pending) |
| Record types modal | Completed | Opened read-only list (Executive order, Memorandum, Act, Resolution, Advisory) and closed |
| Invite by email modal | Completed (open/close only) | Opened with Campus email, Name, and Role fields plus a `Create account` submit; closed without submitting |
| Invite submit / Approve / Dismiss | Not tested | Deliberately not submitted: they create or approve staff accounts. None were pending to approve/dismiss |
| Tools links | Completed | Search index → `/admin/collections/search`; Redirects → `/admin/collections/redirects` (both opened during this batch) |

## Cleanup

No records were created, approved, invited, or dismissed. The accounts table was only read (3 rows before and after).

## Notes

- The view requires the `admin` role or higher server-side (`src/admin/siteManagement/index.tsx` redirects others to unauthorized/login).
- Account emails shown on the page were intentionally not copied into this document.
- No code changes were made.
