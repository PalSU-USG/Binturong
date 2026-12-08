import { describe, expect, it } from 'vitest'

import { emailAdapter } from '@/utilities/emailAdapter'

describe('emailAdapter', () => {
  it('returns undefined when neither RESEND_API_KEY nor EMAIL_FROM_ADDRESS is set', () => {
    expect(emailAdapter({})).toBeUndefined()
    expect(emailAdapter({ RESEND_API_KEY: '  ', EMAIL_FROM_ADDRESS: '' })).toBeUndefined()
  })

  it('throws on partial configuration so production does not silently drop mail', () => {
    expect(() => emailAdapter({ RESEND_API_KEY: 're_test_123' })).toThrow(/EMAIL_FROM_ADDRESS/)
    expect(() => emailAdapter({ EMAIL_FROM_ADDRESS: 'usg@psu.palawan.edu.ph' })).toThrow(
      /RESEND_API_KEY/,
    )
  })

  it('returns a configured Resend email adapter when both variables are set', () => {
    const adapter = emailAdapter({
      RESEND_API_KEY: 're_test_123',
      EMAIL_FROM_ADDRESS: 'usg@psu.palawan.edu.ph',
      EMAIL_FROM_NAME: 'PalSU USG',
    })
    expect(typeof adapter).toBe('function')
  })

  it('requires a sender for SMTP and supports a complete local configuration', async () => {
    expect(() => emailAdapter({ SMTP_HOST: '127.0.0.1' })).toThrow(/EMAIL_FROM_ADDRESS/)
    expect(() =>
      emailAdapter({ SMTP_HOST: '127.0.0.1', SMTP_PORT: 'invalid', EMAIL_FROM_ADDRESS: 'sender@example.invalid' }),
    ).toThrow(/SMTP_PORT/)
    const adapter = await emailAdapter({
      SMTP_HOST: '127.0.0.1',
      EMAIL_FROM_ADDRESS: 'sender@example.invalid',
    })
    expect(typeof adapter).toBe('function')
  })
})
