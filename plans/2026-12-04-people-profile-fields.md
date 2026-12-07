# Task note — People profile fields (specs/001-people-create-fields)

Goal: close handout issue 8. Feature `001`. No-git. Now on `dev`.

## Schema
- `profilePicture` **REQUIRED** + `validateProfilePicture` (JPEG/PNG/WebP <=5 MB on referenced `media.mimeType`/`filesize`; not shared `Media`; no `requestSizeLimit`).
- `001` fields + `AcademicYears` `required` + `enforceAcademicYearUniqueness` + `holders` + `readOffice` + `GovernmentPages`.
- **Migration `dev` `20261204_092112_people_contact_fields`.** My `20261203` removed; `payload_migrations` renamed. 

## Conflicts
FR-014 vs drafts; in-place year draft vs publish; `profilePicture` `001` vs `dev` bare → **required** (owner); no-git; no hosted.

## Verify
`tsc` src clean; `001` targeted + `design-tokens`. full `test:int` `exit=124`+2; `test:e2e` infra.
