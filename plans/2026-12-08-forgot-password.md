# Forgot password checkpoint

**Goal:** Make the admin login's forgot-password flow usable for both Google SSO staff and local email/password accounts.

**Status:** email adapters and reset template implemented; actual delivery not tested. no-git/no-`gh`; no schema; no commit.

## Facts

- Supabase Auth exists only for Google staff SSO (`supabase-sso`, `/auth/google`, `/auth/callback`). No Supabase password or reset calls exist.
- Payload local auth with sessions is enabled. Google-invited staff have random local passwords.
- Payload already provides `/admin/forgot` and `/admin/reset`.
- No email adapter was configured, so reset mail went to the console.

## Decisions

- **Q1 c:** support both Google staff and local accounts.
- **Q2 a:** use Payload local auth for the reset. Supabase does not own these passwords.
- **Q3 a and b:** support SMTP and Resend.

## Change

- Installed `@payloadcms/email-nodemailer` and `@payloadcms/email-resend`.
- Installed `@testing-library/dom` as a dev dependency because it is a peer needed after the npm install.
- `src/payload.config.ts` selects Resend when `RESEND_API_KEY` is set, SMTP when `SMTP_HOST` is set, otherwise the existing console default.
- `src/collections/Users/index.ts` customizes the reset subject and HTML, including a note to use Google sign-in when applicable.
- `tests/int/theme.int.spec.ts` and `tests/int/admin-bar.int.spec.ts` now use the `render` result instead of `screen`/`fireEvent`, avoiding missing type exports.

## Environment needed

Resend: `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`.
SMTP: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME`.

## Verification

- `npx tsc --noEmit`: 0 source errors.
- `theme` + `admin-bar` tests: 3 passed.
- Not verified: real email delivery, because no provider credentials were supplied.
- Not verified: `/admin/forgot` in a browser, because the dev server was not running during the check.

## Dev integration

The merged reset template uses Payload's token route and escapes the link.
Both email adapters use Payload 3.90.2. The shared configuration keeps
Resend precedence, validates SMTP settings and requires TLS for delivery.
An offline recovery test exercises the form's link format and the native
password-reset flow. Real provider delivery still requires configured
credentials and a separate acceptance check.
