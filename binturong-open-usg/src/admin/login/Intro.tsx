import type { ServerProps } from 'payload'

import { adminCopy } from '@/admin/copy'
import { googleSSOConfig } from '@/auth/supabaseRequest'
import './index.scss'

// Set by /auth/google and /auth/callback; any other value shows nothing.
const messages = {
  requested: { text: 'Your request was sent. Ask an administrator about access.', tone: 'info' },
  disabled: { text: 'Your staff account is disabled. Contact an administrator.', tone: 'info' },
  denied: { text: 'Use your verified campus Google account.', tone: 'error' },
  retry: { text: 'Google sign-in could not finish. Try again.', tone: 'error' },
} as const

/** Above Payload's password form: who this sign-in is for, and campus Google as the main way in. */
export default function LoginIntro({ searchParams }: Pick<ServerProps, 'searchParams'>) {
  const sso = googleSSOConfig()
  const status = searchParams?.sso
  const message =
    sso && typeof status === 'string' && Object.hasOwn(messages, status)
      ? messages[status as keyof typeof messages]
      : null
  return (
    <div className="login-intro">
      <p className="login-intro__org">{adminCopy.loginOrg}</p>
      <h1 className="login-intro__title">{adminCopy.loginTitle}</h1>
      {sso && (
        <>
          {message && (
            <p className={`login-intro__notice login-intro__notice--${message.tone}`} role="status">
              {message.text}
            </p>
          )}
          <form action="/auth/google" method="post">
            <button className="login-intro__google" type="submit">
              {adminCopy.loginGoogle}
            </button>
          </form>
          <p className="login-intro__divider">
            <span>{adminCopy.loginDivider}</span>
          </p>
        </>
      )}
    </div>
  )
}
