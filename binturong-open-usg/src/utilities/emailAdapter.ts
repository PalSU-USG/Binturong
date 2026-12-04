import { resendAdapter } from '@payloadcms/email-resend'
import type { Config } from 'payload'

const DEFAULT_FROM_NAME = 'PalSU University Student Government'

/**
 * Transactional email via Resend. Enabled only when both RESEND_API_KEY and EMAIL_FROM_ADDRESS
 * are set; with neither set, Payload logs emails to the console so local dev and tests run
 * offline. A partial configuration fails startup instead of silently dropping outbound mail.
 */
export const emailAdapter = (
  env: Record<string, string | undefined> = process.env,
): Config['email'] | undefined => {
  const apiKey = env.RESEND_API_KEY?.trim() || undefined
  const defaultFromAddress = env.EMAIL_FROM_ADDRESS?.trim() || undefined
  const defaultFromName = env.EMAIL_FROM_NAME?.trim() || DEFAULT_FROM_NAME

  if (!apiKey && !defaultFromAddress) return undefined

  if (!apiKey || !defaultFromAddress) {
    const missing = !apiKey ? 'RESEND_API_KEY' : 'EMAIL_FROM_ADDRESS'
    throw new Error(`Email adapter is partly configured; also set ${missing}`)
  }

  return resendAdapter({
    apiKey,
    defaultFromAddress,
    defaultFromName,
  })
}
