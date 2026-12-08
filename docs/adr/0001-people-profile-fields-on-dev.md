# 1. `001` people-profile-fields reconciled on `dev`

## Status
Accepted.

## Context
Feature `001-people-create-fields` (`/admin/collections/people/create`) was implemented on a
`001` branch. `dev` (`ad74697…`) had diverged and ships its own **`20261204_092112_people_contact_fields`**
migration + **bare `profilePicture`** + react-switch `Theme`. Uncommitted `001` source was discarded
on checkout. no-git; not hosted-migrated.

## Decision
- **`profilePicture` is REQUIRED + `validateProfilePicture`** (JPEG/PNG/WebP, <=5 MB, referenced
  `media.mimeType`/`filesize`; not shared `Media`; no `requestSizeLimit`). Overrides `dev` bare/optional.
  `001` FR-001 + T012. `dev` `people-fields` test updated to `required: true`.
- **Migration = `dev` `20261204_092112_people_contact_fields`.** My duplicate `20261203…` removed;
  `payload_migrations` record renamed `20261203…` -> `20261204…`. Schema identical. no-git; no hosted.
- **`001` source re-applied non-git on `dev`.** `001` `20261203` docs reference reconciled to `20261204`.
- **no-git**; user `git add`/`git commit`.

## Consequences
- FR-014 vs drafts remains (required in admin + at **publish**).
- `@antislop` Theme rewrite + `PrimaryNavigation` `aria-current` separate.

## Consequences / trade-offs
Hard-to-reverse schema + naming reconciliation; surprising vs `dev` bare; real trade-off vs my `20261203`.
