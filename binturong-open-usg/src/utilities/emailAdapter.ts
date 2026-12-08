import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { resendAdapter } from '@payloadcms/email-resend'
import type { Config } from 'payload'

const DEFAULT_FROM_NAME = 'PalSU University Student Government'

/**
 * Prefer Resend when configured. With neither transport selected, use Payload's
 * local console adapter. Fail partial configuration before accepting requests.
 */
export const emailAdapter = (
  env: Record<string, string | undefined> = process.env,
): Config['email'] | undefined => {
  const apiKey = env.RESEND_API_KEY?.trim()
  const host = env.SMTP_HOST?.trim()
  const defaultFromAddress = env.EMAIL_FROM_ADDRESS?.trim()
  const defaultFromName = env.EMAIL_FROM_NAME?.trim() || DEFAULT_FROM_NAME

  if (!apiKey && !host && !defaultFromAddress) return undefined
  if (!defaultFromAddress) {
    throw new Error('Email adapter is partly configured; also set EMAIL_FROM_ADDRESS')
  }

  if (apiKey) return resendAdapter({ apiKey, defaultFromAddress, defaultFromName })
  if (!host) throw new Error('Email adapter is partly configured; also set RESEND_API_KEY or SMTP_HOST')

  const port = Number(env.SMTP_PORT?.trim() || 587)
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('SMTP_PORT must be an integer from 1 to 65535')
  }

  const user = env.SMTP_USER?.trim()
  const pass = env.SMTP_PASS
  if (Boolean(user) !== Boolean(pass)) {
    throw new Error('Set both SMTP_USER and SMTP_PASS for authenticated SMTP')
  }
  const secure = (env.SMTP_SECURE?.trim() || (port === 465 ? 'true' : 'false')) === 'true'

  return nodemailerAdapter({
    defaultFromAddress,
    defaultFromName,
    skipVerify: true,
    transportOptions: {
      host,
      port,
      secure,
      requireTLS: !secure,
      auth: user && pass ? { user, pass } : undefined,
    },
  })
}
